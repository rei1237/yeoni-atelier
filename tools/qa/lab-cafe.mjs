import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const origin='http://127.0.0.1:5281', dir=process.env.ATELIER_QA_DIR||'tmp/lab';
await mkdir(dir,{recursive:true});
const errors=[];
function watch(p){p.setDefaultTimeout(4000);p.setDefaultNavigationTimeout(30000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,120))});}
const shot=(p,name)=>p.screenshot({path:dir+'/'+name+'.png'});
try{
for(const dev of [false,true]){
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 watch(p);
 const hits=[];
 p.on('request',r=>{if(/\/rpg\/|lab\.html/.test(r.url()))hits.push(r.url())});
 const home=origin+(dev?'/?dev=1':'/');
 const open=async()=>{await p.goto(home);await p.locator('#boot-screen').waitFor({state:'hidden'})};
 const tap=sel=>p.locator(sel).first().tap();
 await open();
 const key=await p.evaluate(async dev=>{
  const {createGame}=await import('/src/game/state.js'),{serialize,SAVE_KEYS}=await import('/src/core/save.js');
  const {GUIDES}=await import('/src/ui/tutorials.js'),{dispatch}=await import('/src/game/engine.js'),{pendingStory}=await import('/src/game/calendar.js');
  const state=createGame({dev,seed:613});state.ledger.story.prologue=true;state.day=12;state.stats.shiftsCompleted=2;
  state.tutorials=Object.fromEntries(Object.keys(GUIDES).map(id=>[id,true]));
  for(let i=0;i<30&&pendingStory(state);i++)dispatch(state,{type:'story.seen',id:pendingStory(state)});
  const key=dev?SAVE_KEYS.dev:SAVE_KEYS.normal;localStorage.setItem(key,serialize(state));return key;
 },dev);
 await open();
 const lab='[href*="lab.html"]';
 if(!dev)assert.equal(await p.locator(lab).count(),0);
 if(dev&&!process.argv.includes('--before')){
  const save=()=>p.evaluate(k=>localStorage.getItem(k),key),initial=await save();
  for(let i=0;i<3;i++){await tap(lab);await p.waitForURL('**/lab.html*');await p.locator('[data-op="map"]').first().waitFor();await tap('[href="/?dev=1"]');await p.waitForURL(home);assert.equal(await save(),initial)}
 }
 await tap('[data-action="game.continue"]');
 try{
 await p.locator('[data-action="activities.defense"]').first().waitFor();
 await shot(p,dev?'dev':'cafe');
 if(!process.argv.includes('--before')){
  await tap('.activity-board [data-sheet=companions]');
  await tap('.crew-guide summary');
  assert.match(await p.locator('.crew-guide').innerText(),/윤달/);
  await p.keyboard.press('Escape');
  await tap('[data-action="activities.defense"]');
  await p.locator('[data-tac="prepare"]').waitFor();
  assert.equal(await p.locator(lab).count(),Number(dev));
  await shot(p,'lobby-'+dev);
  if(dev){
   const [child]=await Promise.all([p.waitForEvent('popup'),tap(lab)]);
   await child.locator('[data-op="map"]').waitFor();await child.close();
  }
  await tap('[data-tac="exit"]');
 }
 const visit=async id=>{
 await tap('[data-sheet="town"]');
 await tap('[data-action="world.select"][data-id="'+id+'"]');
 await tap('[data-action="world.enter"][data-id="'+id+'"]');
 await p.locator('#sheet-wrap').waitFor({state:'visible',timeout:12000});
 };
 await visit('farm');await p.locator('.farm-playfield').waitFor();await shot(p,'farm'+dev);
 await open();await tap('[data-action="game.continue"]');await visit('hunt');
 console.log(dev,(await p.locator('#sheet').innerText()).slice(0,70));await shot(p,'hunt'+dev);
 if(!dev)assert.deepEqual(hits,[]);
 }catch(e){console.log((await p.locator('body').innerText()).slice(-400));await shot(p,'error');throw e}
 await p.close();
}
assert.deepEqual(errors,[]);
}finally{await browser.close()}
