import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {createGame} from '../../src/game/state.js';
import {serialize,deserialize,SAVE_KEYS} from '../../src/core/save.js';
import {GUIDES} from '../../src/ui/tutorials.js';
import {dispatch} from '../../src/game/engine.js';
import {pendingStory} from '../../src/game/calendar.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const origin=process.env.ATELIER_ORIGIN||'http://127.0.0.1:5281', dir='tmp/expedition-visits';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const errors=[];
function fixture(unlocked){
 const state=createGame({dev:true,seed:613});
 state.ledger.story.prologue=true;
 state.tutorials=Object.fromEntries(Object.keys(GUIDES).map(id=>[id,true]));
 if(unlocked){state.day=12;state.stats.shiftsCompleted=2}
 for(let i=0;i<30&&pendingStory(state);i++)dispatch(state,{type:'story.seen',id:pendingStory(state)});
 return serialize(deserialize(serialize(state)).state);
}
const expected={home:'.cafe-commandbar',farm:'.farm-playfield',hunt:'.moon-lodge[data-screen="title"]',fortune:'.fortune-cover',host:'.staffing-list',performance:'[data-rhythm="start"]',defense:'[data-tac="prepare"]'};
async function check(id,ready){
 const p=await browser.newPage({viewport:ready?{width:844,height:390}:{width:360,height:740},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 p.on('pageerror',e=>errors.push([id,e.message]));
 p.setDefaultTimeout(10000);
 p.setDefaultNavigationTimeout(30000);
 const name=id+'-'+(ready?'open':'locked');
 const before=fixture(ready);
 try{
  // 저장 키를 심을 때는 같은 출처의 HTML만 필요하다. 실제 방문에서는 부팅과 시트를 모두 기다린다.
  await p.goto(origin+'/',{waitUntil:'domcontentloaded'});
  await p.evaluate(({keys,before})=>{localStorage.setItem(keys.normal,'unchanged');localStorage.setItem(keys.dev,before)},{keys:SAVE_KEYS,before});
  await p.goto(origin+'/?dev=1&visit='+id);
  await p.locator('#boot-screen').waitFor({state:'hidden'});
  await p.locator(ready?expected[id]:'.locked-room').first().waitFor();
  if(id==='home'&&ready)await p.locator('[data-sheet=requests]:visible').first().tap();
  const back=p.locator('.expedition-link:visible[href*="stage=world"]');
  assert.equal(await back.count(),1);
  if(ready)assert.equal(await p.locator('.locked-room').count(),0);
  await back.scrollIntoViewIfNeeded();
  await p.screenshot({path:dir+'/'+name+'.png'});
  await back.tap();
  await p.waitForURL('**/lab.html?dev=1&stage=world');
  const saved=await p.evaluate(keys=>[localStorage.getItem(keys.normal),JSON.parse(localStorage.getItem(keys.dev))],SAVE_KEYS);
  assert.equal(saved[0],'unchanged');assert.ok(!saved[1].activity);
  const initial=JSON.parse(before);
  for(const k of ['gold','moonstone','stock','ledger'])assert.deepEqual(saved[1][k],initial[k]);
  console.log(name,'OK');
 }catch(err){console.error(name,err.message.slice(0,240),(await p.locator('body').innerText()).slice(-220));await p.screenshot({path:dir+'/'+name+'-error.png'});process.exitCode=1}
 finally{await p.close()}
}
try{
 const fresh=await browser.newPage({viewport:{width:360,height:740},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
 fresh.setDefaultTimeout(10000);fresh.on('pageerror',e=>errors.push(e.message));
 await fresh.goto(origin+'/?visit=defense');
 await fresh.locator('#boot-screen').waitFor({state:'hidden'});
 assert.equal(await fresh.locator('.expedition-link').count(),0);
 await fresh.goto(origin+'/?dev=1');
 await fresh.locator('.expedition-link[href*="stage=title"]').waitFor();
 await fresh.goto(origin+'/?dev=1&visit=farm');
 await fresh.locator('#boot-screen').waitFor({state:'hidden'});
 await fresh.locator('[data-action="game.new"]').tap();
 await fresh.locator('[data-nv="end"]').tap();
 for(let i=0;i<5&&await fresh.locator('[data-nv="end"]').isVisible();i++)await fresh.locator('[data-nv="end"]').tap();
 await fresh.locator('.locked-room').waitFor();
 await fresh.screenshot({path:dir+'/fresh.png'});await fresh.close();
 console.log('일반 차단 · 개발 타이틀 · 새 카페 진입 OK');
 const cases=[...Object.keys(expected).map(id=>[id,true]),...['farm','hunt','host','fortune'].map(id=>[id,false])].filter(([id])=>process.argv.length===2||process.argv.includes(id));
 while(cases.length)await Promise.all(cases.splice(0,3).map(([id,ready])=>check(id,ready)));
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
