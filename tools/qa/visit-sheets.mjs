// 방문 카페의 새 브라우저 컨텍스트에서만 첫 주문과 마감, 수첩 이동을 검사한다.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {createGame} from '../../src/game/state.js';
import {dispatch,tick} from '../../src/game/engine.js';
import {pendingStory} from '../../src/game/calendar.js';
import {serialize,SAVE_KEYS} from '../../src/core/save.js';
import {GUIDES} from '../../src/ui/tutorials.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const dir=process.env.ATELIER_QA_DIR||'tmp/visit-sheets', before=process.argv.includes('--before');
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const errors=[];
function build(end){
 const s=createGame({dev:true,seed:613});
 s.ledger.story.prologue=true;
 s.tutorials=Object.fromEntries(Object.keys(GUIDES).map(id=>[id,true]));
 s.tutorials.firstdayintro=true;
 s.tutorials.firstday=false;
 for(let i=0;i<30&&pendingStory(s);i++)dispatch(s,{type:'story.seen',id:pendingStory(s)});
 if(end){
  assert.ok(dispatch(s,{type:'shift.start'}).ok);
  tick(s,600000);
  assert.equal(s.mode,'settlement');
 }
 return serialize(s);
}
async function check(width,height,end){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<1000,reducedMotion:'reduce'});
 p.on('pageerror',e=>{console.error(e.stack);errors.push([width,e.message])});
 p.setDefaultTimeout(7500);
 const act=name=>'[data-action="'+name+'"]';
 const tap=sel=>p.locator(sel).first().tap();
 const menu='[data-sheet="manage"]:visible';
 const shot=async name=>{
  // 개발 서버가 바쁠 때 글꼴과 얼굴 시트가 오기 전에 빈 무대를 찍지 않는다.
  await p.evaluate(async()=>{
   await document.fonts.ready;
   const art=[...document.querySelectorAll('.notebook-menu img,.rota-core img')];
   for(const el of document.querySelectorAll('.shift-portrait,.rota-core,.closing-art,.cook-stage')){
    const url=getComputedStyle(el).backgroundImage.match(/url\("([^"]+)"\)/)?.[1];
    if(!url)throw Error('일러스트 경로 누락 '+el.className);
    const img=new Image();img.src=url;art.push(img);
   }
   if(art.length)await Promise.race([
    Promise.all(art.map(img=>img.decode())),
    new Promise((_,reject)=>setTimeout(()=>reject(Error('시안 검사용 그림 디코딩 지연')),12000))
   ]);
  });
  await p.screenshot({path:dir+'/'+width+'-'+name+'.png'});
  const metrics=await p.locator('#sheet-wrap:not([hidden]) #sheet,#overlay:not([hidden]) .settle-screen').first().evaluate(e=>[e.scrollWidth-e.clientWidth,e.scrollTop,e.scrollHeight-e.clientHeight,document.activeElement?.dataset.action]);
  console.log(width,name,...metrics);
  if(!before)assert.ok(metrics[0]<=1,'가로 넘침 '+name);
 };
 try{
  await p.addInitScript(({fixture,keys})=>{
   localStorage.setItem(keys.dev,fixture);localStorage.setItem(keys.normal,'보존');
  },{fixture:build(end),keys:SAVE_KEYS});
  await p.goto('http://127.0.0.1:5281/?dev=1&visit=home');
  await p.locator('#boot-screen').waitFor({state:'hidden'});
  if(end){
   await p.locator('.settle-screen').waitFor();
   await shot('end');
   if(!before)assert.equal(await p.locator('.closing-slip').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);await tap('.settle-ledger summary');
   await p.locator('.settle-ledger[open] .kv').waitFor();
   await tap(act('settlement.close'));
   await p.locator('.settle-screen').waitFor({state:'hidden'});
  }else{
   for(const id of ['staffing','companions']){
    if(!await p.locator(menu).count())await tap('button.ledger-menu');
    await tap(menu);await p.locator('.notebook-menu').first().waitFor();
    if(id==='staffing')await shot('menu');
    await tap('#sheet [data-sheet="'+id+'"]');
    await p.locator(id==='staffing'?'.staffing-list':'.companion-picker').waitFor();
    await shot(id);
    if(!before){
     assert.equal(await p.locator('#sheet').evaluate(el=>el.scrollTop),0);
     assert.equal(await p.evaluate(()=>document.activeElement.dataset.action),'sheet.close');
     if(id==='staffing'){
      const swap=p.locator('.staffing-list [data-id="neo"]');
      await swap.tap();assert.equal(await swap.innerText(),'함께 일하기');
      await swap.tap();assert.equal(await swap.innerText(),'대기로 전환');
     }else{
      await tap('.companion-picker [data-id="luna"]');
      await tap('.friend-gift summary');
      await p.locator('.friend-gift [data-action="bond.gift"]').first().waitFor();
      await shot('gifts');
     }
    }
    await p.keyboard.press('Escape');
    await p.locator('#sheet-wrap').waitFor({state:'hidden'});
   }
   if(await p.locator('.cafe-drawer:visible').count())await p.keyboard.press('Escape');
   await tap('.cafe-opening '+act('shift.start'));
   await p.locator('.visit-order '+act('order.quick')).first().waitFor({timeout:30000});
   await tap('.visit-order '+act('order.quick'));
   await p.locator('.cook-sheet').waitFor();
   await shot('mix');
   if(before)await tap(act('craft.mix'));
   else{
    assert.equal(await p.evaluate(()=>document.activeElement.dataset.action),'craft.mix');
    await p.keyboard.press('Enter');
    assert.equal(await p.evaluate(()=>document.activeElement.dataset.action),'craft.heat');
   }
   await shot('heat');
   await tap(act('craft.assist'));await tap(act('craft.heat'));
   await p.locator('.craft-production').waitFor();await shot('production');
   await p.keyboard.press('Escape');
   await p.locator('#sheet-wrap').waitFor({state:'hidden'});
  }
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),SAVE_KEYS.normal),'보존');
 }catch(e){
  console.error(width,end,e.message,await p.locator('body').innerText().then(s=>s.slice(-260)));
  await p.screenshot({path:dir+'/'+width+'-error-'+end+'.png'});
  errors.push([width,e.message]);
 }finally{await p.close();}
}
try{
 const sizes=[[320,568],[844,390],[390,844],[1366,768]];
 for(const [w,h] of sizes.slice(0,before?2:sizes.length))await Promise.all([check(w,h,false),check(w,h,true)]);
}finally{await browser.close();}
assert.deepEqual(errors,[]);
