// 격리 저장에 레시피 한 가지씩 열어 밀대와 잔 조작으로 실제 주문과 품질을 확인한다.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {createGame} from '../../src/game/state.js';
import {stationJobs} from '../../src/game/station-slots.js';
import {dispatch} from '../../src/game/engine.js';
import {pendingStory} from '../../src/game/calendar.js';
import {serialize,SAVE_KEYS} from '../../src/core/save.js';
import {GUIDES} from '../../src/ui/tutorials.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const dir=process.env.ATELIER_QA_DIR||'tmp/hand-cook';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const errors=[];
function build(menu){
 const s=createGame({dev:true,seed:613});
 s.ledger.story.prologue=true;
 s.tutorials=Object.fromEntries(Object.keys(GUIDES).map(id=>[id,true]));
 s.tutorials.firstdayintro=true;
 s.tutorials.firstday=false;
 for(let i=0;i<30&&pendingStory(s);i++)dispatch(s,{type:'story.seen',id:pendingStory(s)});
 s.learned={americano:false,[menu]:true};
 return serialize(s);
}

async function play(width,height,menu,keys=false){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<1000});
 p.setDefaultTimeout(32000);
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 const click=name=>p.locator('[data-action="'+name+'"]:visible').first().click();
 const shot=name=>p.screenshot({path:dir+'/'+width+'-'+menu+'-'+name+'.png'});
 try{
  await p.addInitScript(({k,v})=>localStorage.setItem(k,v),{k:SAVE_KEYS.dev,v:build(menu)});
  await p.goto('http://127.0.0.1:5281/?dev=1&visit=home');
  await p.waitForSelector('#boot-screen',{state:'hidden',timeout:45000});
  await click('shift.start');
  await p.locator('.visit-order [data-action="order.quick"]').first().click();
  await click('craft.mix');
  const bake=menu==='flower_cookie';
  const tool=p.locator((bake?'.knead':'.pour')+' .hand-tool');
  await tool.waitFor();await tool.scrollIntoViewIfNeeded();await shot('tool');
  const r=await tool.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
  const touch=width<1000?await p.context().newCDPSession(p):null;
  const bench=p.locator('.hand-bench');
  await p.waitForTimeout(180);
  assert.equal(await bench.evaluate(el=>el.style.getPropertyValue('--level')),'0%');
  if(keys){
   await bench.focus();
   await p.keyboard.press(bake?'ArrowRight':'Space');
   if(bake)await p.keyboard.press('Escape');
   assert.equal(await p.locator('.craft-production').count(),0);
   if(bake){
    for(let i=0;i<10;i++)await p.keyboard.press('ArrowRight');
    await p.waitForTimeout(90);await shot('keys');await p.keyboard.press('Enter');
   }else{await p.keyboard.down('Space');await p.waitForTimeout(1150);await p.keyboard.up('Space')}
  }else if(touch){
   const gesture=(type,x)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
   await gesture('touchStart',bake?r.x+6:x);
   if(bake){await gesture('touchMove',x);await p.waitForTimeout(150);await shot('roll')}
   else await p.waitForTimeout(1150);
   await gesture('touchEnd');
  }else if(bake){
   await p.mouse.move(r.x+8,y);await p.mouse.down();await p.mouse.move(x,y,{steps:10});await p.waitForTimeout(150);await shot('roll');
  }else{
   await p.mouse.move(x,y);await p.mouse.down();await p.waitForTimeout(1150);
  }
  if(!touch&&!keys)await p.mouse.up();
  await p.locator('.craft-production').waitFor({timeout:5000});await shot('done');
  const grade=await p.locator('.craft-quality').innerText();console.log(width,menu,grade);
  assert.match(grade,/완벽/);
  const s=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),SAVE_KEYS.dev);
  assert.deepEqual(Object.values(s.stations).flatMap(stationJobs).map(j=>j.menuId),[menu]);
  assert.equal(await p.locator('#sheet').evaluate(e=>e.scrollWidth-e.clientWidth),0);
 }catch(e){await shot('error');throw e}finally{await p.close()}
}
try{
 if(!process.argv.includes('--keys'))for(const [w,h] of [[1536,900],[390,844],[844,390]]){
  for(const menu of ['flower_cookie','fortune_latte'])await play(w,h,menu);
 }
 for(const m of ['flower_cookie','fortune_latte'])await play(1440,900,m,true);
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
