// 카페 첫날과 기존 저장에서 메뉴 가림, 새 원화의 대체 경로, 렌더링 주기를 실제로 검사한다.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createGame} from '../../src/game/state.js';
import {dispatch} from '../../src/game/engine.js';
import {pendingStory} from '../../src/game/calendar.js';
import {serialize,SAVE_KEYS} from '../../src/core/save.js';
import {GUIDES} from '../../src/ui/tutorials.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
const dir=process.env.ATELIER_QA_DIR||'tmp/premium';
await fs.mkdir(dir,{recursive:true});
const root='http://127.0.0.1:5281',title=root+'/lab.html?dev=1&stage=title';
const errors=[],stats=[];
const shot=(p,id)=>p.screenshot({path:dir+'/'+id+'.png',scale:'css'});
async function test([width,height]){
 const p=await b.newPage({viewport:{width,height},isMobile:width<1000,hasTouch:true});
 p.setDefaultTimeout(18000);
 p.on('pageerror',e=>errors.push(e.message));
 const state=createGame({dev:true,seed:613});
 state.ledger.story.prologue=true;
 state.tutorials=Object.fromEntries(Object.keys(GUIDES).map(id=>[id,true]));
 if(width!==320&&width!==844){state.day=12;state.stats.shiftsCompleted=2}
 for(let i=0;i<30&&pendingStory(state);i++)dispatch(state,{type:'story.seen',id:pendingStory(state)});
 try{
  await p.goto(title);
  await p.evaluate(({k,s})=>{localStorage.setItem(k.dev,s);localStorage.setItem(k.normal,'normal')},{k:SAVE_KEYS,s:serialize(state)});
  await p.reload();await p.locator('[data-op=continue]').tap();
  await p.locator('.ledger-menu').waitFor();await p.locator('#boot-screen').waitFor({state:'hidden'});
  await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(500);
  await shot(p,width+'-counter');
  const result=await p.evaluate(async()=>{
   const at=s=>document.querySelector(s).getBoundingClientRect().toJSON();
   const clipped=[...document.querySelectorAll('#topbar button,.house-desk button,.visit-stops a')].filter(x=>x.offsetWidth).filter(x=>{const r=x.getBoundingClientRect();return r.left< -1||r.top< -1||r.right>innerWidth+1||r.bottom>innerHeight+1||r.height<43.9||r.width<43.9}).map(x=>[x.innerText,x.getBoundingClientRect().toJSON()]);
   let t=performance.now(),frames=0;
   await new Promise(resolve=>requestAnimationFrame(function measure(now){frames++;if(now-t>=1200)resolve();else requestAnimationFrame(measure)}));
   const fps=frames*1000/(performance.now()-t);
   return {width:innerWidth,height:innerHeight,clipped,cafe:at('#stage'),fps,canvasBytes:[...document.querySelectorAll('canvas')].reduce((sum,c)=>sum+c.width*c.height*4,0)};
  });
  stats.push(result);console.log(width,result.cafe.height,result.fps.toFixed(1),result.clipped.map(x=>x[0]));
  if(result.clipped.length||result.cafe.height<150)errors.push('가림 '+width);
  await p.locator('.ledger-menu').tap();
  await p.locator('.ledger-tools').waitFor();await shot(p,width+'-ledger-tools');
  await p.keyboard.press('Escape');await p.locator('.ledger-tools').waitFor({state:'hidden'});
  if(width===390){
   await p.setViewportSize({width:844,height:390});await p.waitForTimeout(350);
   await p.setViewportSize({width,height});await p.waitForTimeout(350);
   await p.locator('.ledger-menu').tap();await p.locator('.ledger-tools [data-action="game.title"]').tap();
   await p.locator('[data-op=continue]').waitFor();
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),SAVE_KEYS.normal),'normal');
  }
 }catch(e){errors.push(width+' '+e.message);await shot(p,width+'-counter-error')}finally{await p.close()}
}
async function delayed(){
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true});
 await p.route('**/yeoni_letter.webp',r=>r.abort());
 await p.route('**/window.webp',r=>r.abort());
 await p.route('**/river_night.webp',async r=>{await new Promise(resolve=>setTimeout(resolve,800));await r.continue()});
 await p.goto(title);await p.locator('.old-portrait .lost-window .pig i').waitFor();
 await p.locator('[data-op=new]').focus();await p.keyboard.press('Enter');await p.locator('.postcard').waitFor();
 await p.keyboard.press('Enter');await p.keyboard.press('Enter');
 await p.locator('.nv-name').filter({hasText:'영냥이'}).waitFor();
 assert.equal(await p.locator('.chapter-name').innerText(),'강가의 작은 창');
 await p.locator('.nv-text').filter({hasText:'루나가 울고 있군'}).waitFor();
 await p.waitForTimeout(900);await shot(p,'390-fallback');await p.close();
}
try{
 const sizes=[[390,844],[320,568],[844,390],[1366,768],[360,740],[430,932],[768,1024],[1920,1080]];
 for(const s of sizes)await test(s);
 await delayed();
}finally{
 await fs.writeFile(dir+'/counter.json',JSON.stringify({stats,errors},null,1));
 await b.close();
}
assert.deepEqual(errors,[]);
