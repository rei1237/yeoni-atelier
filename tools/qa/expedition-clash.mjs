// 조작은 격리된 실제 개발 저장에서, 자세 정지는 같은 엔진 이벤트를 화면 모듈에 다시 전달한다.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {trial} from '../expedition.mjs';
import {pos} from '../../src/rpg/board.js';
import {expedition,record,replay,step,preview} from '../../src/rpg/battle.js';
import {newCareer} from '../../src/rpg/career.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
const key='yeoni-atelier.dev-expedition.v4';
const output=process.env.ATELIER_QA_DIR||'tmp/duel04';await mkdir(output,{recursive:true});
const sizes=[[1366,768],[390,844],[320,568],[844,390],[360,740],[430,932],[768,1024],[1920,1080]];
const errors=[];
try{
 const page=await browser.newPage({viewport:{width:1366,height:768},hasTouch:true,isMobile:true});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 page.setDefaultTimeout(26000);
 const tap=id=>page.locator('[data-op="'+id+'"]:visible').first().tap();
 const shot=name=>page.screenshot({path:output+'/clash-'+name+'.png',scale:'css'});
 const wait=()=>page.locator('[data-op=skip]').waitFor({state:'hidden'});
 const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 async function restore(s){
  await page.evaluate(([k,data])=>localStorage.setItem(k,data),[key,JSON.stringify({run:record(s),profile:s.profile,career:newCareer()})]);
  await page.reload();await page.locator('#turn').filter({hasText:'턴'}).waitFor();
  await page.evaluate(()=>document.fonts.ready);
 }
 async function watch(){
  await page.evaluate(()=>{
   window.scenes=[];
   const f=document.getElementById('flash');
   new MutationObserver(()=>{
    if(f.dataset.contact)window.scenes.push(f.dataset.attacker+' '+f.innerText);
    if(f.dataset.scene==='ascend')window.scenes.push('성장 '+f.innerText);
   }).observe(f,{childList:true,attributes:true,subtree:true});
  });
 }
 async function play(s,c){
  await watch();
  await tap('unit:'+c.id);
  if(c.path.length){
   const [x,y]=await page.evaluate(async p=>{
    const {cam,center}=await import('/src/rpg/paint.js');
    const [a,b]=center(p),r=document.querySelector('#board').getBoundingClientRect();
    return [r.x+cam.left+a/100*cam.size,r.y+cam.top+b/100*cam.size];
   },c.path.at(-1));
   await page.touchscreen.tap(x,y);
  }else await tap('stay');
  await tap('act:'+c.action);
  if(!await page.locator('[data-op=confirm]').count()){
   const choices=preview(s,c.id,c.path.at(-1)||pos(s.units[c.id])).actions;
   const index=choices.findIndex(a=>a.action===c.action&&a.target===c.target);
   assert.ok(index>=0);
   await tap('choice:'+index);
  }
  await page.locator('.forecast-medallion').waitFor();
  if(!c.revision){
   await page.waitForTimeout(330);await shot('forecast');
   assert.match(await page.locator('.forecast-medallion').textContent(),/피해7/);
  }
  // 실제 진행 중 다음 프레임 예약만 멈춰 하단 건너뛰기와 함께 캡처한다.
  await page.evaluate(first=>{
   const original=window.requestAnimationFrame,flash=document.getElementById('flash');
   window.requestAnimationFrame=callback=>{
    const ready=first?flash.dataset.contact:flash.dataset.scene==='ascend';
    if(ready&&callback.name==='draw'){
     window.requestAnimationFrame=original;
     window.resumeShot=()=>{delete window.resumeShot;original.call(window,callback)};
     return 0;
    }
    return original.call(window,callback);
   };
  },!c.revision);
  await tap('confirm');
  await page.waitForFunction(()=>!!window.resumeShot,null,{polling:50});
  await page.waitForTimeout(c.revision?780:320);
  await shot(c.revision?'level-live':'contact-live');
  await page.evaluate(()=>window.resumeShot());await wait();
  assert.equal(await page.locator('#flash canvas').count(),0);
  assert.equal(replay((await read()).run).revision,c.revision+1);
  return page.evaluate(()=>window.scenes);
 }
 await page.goto('http://127.0.0.1:5281/lab.html?dev=1&stage=garden');
 await page.locator('[data-nv=end]').tap();await page.locator('#turn').waitFor();
 const won=trial('garden'),first=expedition('garden');
 let s=first;await restore(first);
 const start=await play(first,won.commandLog[0]);
 assert.ok(start.some(t=>t.startsWith('neo ')&&t.includes('2/9')));
 for(const c of won.commandLog.slice(0,-1))s=step(s,c).state;
 await restore(s);
 const last=await play(s,won.commandLog.at(-1));
 for(const e of won.levels)assert.ok(last.some(t=>t.includes(s.units[e.id].name+'　Lv. 1 → 2')));
 assert.equal(replay((await read()).run).result,'win');
 await shot('victory');
 const hit=step(first,won.commandLog[0]).events.find(e=>e.kind==='hit');
 let idle=expedition('garden'),enemy;
 while(!idle.result&&!enemy){
  const result=step(idle,{type:'end',revision:idle.revision});
  enemy=result.events.find(e=>e.kind==='hit'&&idle.units[e.id].enemy&&e.amount);
  if(!enemy)idle=result.state;
 }
 assert.ok(enemy);
 await restore(idle);await watch();
 await tap('end');await tap('do:end');await wait();
 assert.ok((await page.evaluate(()=>window.scenes)).some(x=>x.startsWith(enemy.id+' ')));
 await restore(first);
 const saved=await read();
 for(const [width,height] of sizes){
  await page.setViewportSize({width,height});
  for(const mode of ['duel','ascend','enemy']){
   await page.evaluate(async({mode,units,event})=>{
    const {stageClash,growthCard}=await import('/src/rpg/duel.js');
    const f=document.getElementById('flash');window.clash?.close();
    if(mode==='ascend'){
     f.dataset.scene='ascend';f.innerHTML=growthCard(units[event.id],event);
     await f.querySelector('img').decode();return;
    }
    const scene=window.clash=stageClash(f,units[event.id],units[event.target],event,{skill:'attack'});
    scene.frame(.15,true);
   },{mode,units:mode==='enemy'?idle.units:first.units,event:mode==='duel'?hit:mode==='enemy'?enemy:won.levels[0]});
   await page.waitForTimeout(mode==='ascend'?730:300);
   const clipped=await page.locator('#flash').evaluate(f=>{
    const r=f.getBoundingClientRect();
    return [...f.querySelectorAll('h2,dt,dd,b,small,.ascend-line')].filter(el=>{
     const x=el.getBoundingClientRect();
     return x.x<r.x-1||x.y<r.y-1||x.right>r.right+1||x.bottom>r.bottom+1;
    }).map(el=>el.textContent);
   });
   await shot(width+'-'+mode);
   assert.deepEqual(clipped,[],width+' '+mode+' 잘림 '+clipped);
  }
  console.log(width,'아군 타격 · 적 타격 · 성장 표시 확인');
 }
 // 실전에서 발생한 새 동료와 두 수문장의 접촉을 같은 방향 프레임으로 복원한다.
 await page.setViewportSize({width:844,height:390});
 const team=['moka','museong','raven'],prep={team,recruits:team},attacks=new Set();
 for(const id of ['river','hunt']){
  let state=expedition(id,prep);
  for(const c of trial(id,613,false,prep).commandLog){
   const {state:after,events}=step(state,c);
   for(const e of events.filter(e=>e.kind==='hit'&&[e.id,e.target].includes('bell'))){
    const ok=await page.evaluate(async({units,e})=>{
     const {stageClash}=await import('/src/rpg/duel.js');
     const {loadAssetImages}=await import('/src/render/assets.js');
     const a=units[e.id],d=units[e.target],f=document.getElementById('flash');
     window.clash?.close();
     await loadAssetImages(undefined,{keys:['actors/'+a.form,'actors/'+d.form]});
     const scene=window.clash=stageClash(f,a,d,e,{skill:'attack'});
     scene.frame(.1,true);
     return f.dataset.contact==='true'&&f.innerText.includes((d.hp-e.amount)+'/'+d.maxHp);
    },{units:state.units,e});
    assert.ok(ok,id+' '+e.id+' → '+e.target);
    attacks.add(e.id);
    await page.waitForTimeout(320);await shot(id+'-'+e.id);
   }
   state=after;
  }
 }
 assert.deepEqual(attacks,new Set([...team,'bell']));
 await page.evaluate(()=>window.clash.close());
 assert.deepEqual(await read(),saved);
 assert.deepEqual(errors,[]);
 console.log('실제 첫 공격·적 차례·성장·승리·화면 회전·저장 불변 확인');
}finally{await browser.close()}
