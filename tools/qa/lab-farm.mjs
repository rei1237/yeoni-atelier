import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const origin='http://127.0.0.1:5281', dir=process.env.ATELIER_QA_DIR||'tmp/lab';
await mkdir(dir,{recursive:true});
const errors=[],wide=process.argv.includes('--wide'),life=process.argv.includes('--life');
function watch(p){p.setDefaultTimeout(4000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,120))});}
const shot=(p,name)=>p.screenshot({path:dir+'/'+(wide?'wide-':'')+name+'.png',scale:'css'});
try{
 const p=await browser.newPage({viewport:wide?{width:1366,height:768}:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
 watch(p);
 p.on('response',r=>{if(r.status()>=400)console.log('blocked/missing',new URL(r.url()).pathname.slice(-110))});
 const open=async()=>{await p.goto(origin+'/?dev=1&visit=farm');await p.locator('.farm-playfield').waitFor({timeout:14000})};
 const tap=sel=>p.locator(sel).first().tap({timeout:6000});
 const op=k=>tap('[data-op="'+k+'"]');
 try{
 await p.goto(origin+'/?dev=1');
 const key=await p.evaluate(async()=>{
  const {createGame}=await import('/src/game/state.js'),{serialize,SAVE_KEYS}=await import('/src/core/save.js');
  const {GUIDES}=await import('/src/ui/tutorials.js'),{dispatch}=await import('/src/game/engine.js'),{pendingStory}=await import('/src/game/calendar.js');
  const state=createGame({dev:true,seed:613});state.ledger.story.prologue=true;state.day=12;state.stats.shiftsCompleted=2;
  state.tutorials=Object.fromEntries(Object.keys(GUIDES).map(id=>[id,true]));
  for(let i=0;i<30&&pendingStory(state);i++)dispatch(state,{type:'story.seen',id:pendingStory(state)});
  localStorage.setItem(SAVE_KEYS.dev,serialize(state));return SAVE_KEYS.dev;
 });
 await open();
 await tap('[data-action="farm.select"][data-id=tea]');
 await tap('[data-action="farm.plant"]');
 await p.waitForFunction(()=>[...document.querySelectorAll('.selected .soil-bed img')].filter(i=>i.naturalWidth).length>=2);
 await shot(p,'plant');
 await tap('.farm-cell[data-index="1"]');
 await p.locator('.farm-next').waitFor();
 const beforeJump=await p.evaluate(()=>window.__yeoni.state.farm.energy);
 await p.locator('.farm-next').scrollIntoViewIfNeeded();
 await shot(p,'next-plot');
 await tap('.farm-next');
 assert.equal(await p.evaluate(()=>window.__yeoni.state.farm.energy),beforeJump);
 await tap('[data-action="farm.tend"]');
 // 재배 1순 경과만 결산 함수로 진행한다.
 await p.goto(origin+'/lab.html?dev=1&stage=world');
 await p.evaluate(async key=>{
  const {advanceFarm}=await import('/src/game/farm.js'),{dispatch}=await import('/src/game/engine.js'),{pendingStory}=await import('/src/game/calendar.js');
  const s=JSON.parse(localStorage.getItem(key));s.day++;advanceFarm(s);
  for(let i=0;i<30&&pendingStory(s);i++)dispatch(s,{type:'story.seen',id:pendingStory(s)});
  localStorage.setItem(key,JSON.stringify(s));
 },key);
 await open();await tap('[data-action="farm.harvest"]');await tap('[data-action="farm.select"][data-id=tea]');
 await p.locator('.farm-tools aside').scrollIntoViewIfNeeded();
 assert.match(await p.locator('.farm-tools aside').innerText(),/준비 완료/);
 await shot(p,'harvest');
 if(life){
  const tab=i=>tap('[data-action="farm.tab"][data-index="'+i+'"]');
  const state=()=>p.evaluate(()=>window.__yeoni.state);
  await tab(1);await p.waitForTimeout(450);await shot(p,'walk');
  const gesture=await p.evaluate(async()=>{
   const m=await import('/src/game/garden-life.js');
   return m.finds[m.seasonOf(window.__yeoni.state)][0][2];
  });
  await tap('[data-action="farm.walk"][data-gesture="'+gesture+'"]');
  await tab(3);await tap('[data-action="farm.ornament"][data-index="0"]');
  await shot(p,'journal');
  await tab(1);
  for(const i of [1,2]){
   await tap('[data-action="farm.trail"][data-index="'+i+'"]');
   const action=await p.evaluate(async i=>{
    const m=await import('/src/game/garden-life.js');
    return m.finds[m.seasonOf(window.__yeoni.state)][i][2];
   },i);
   await tap('[data-action="farm.walk"][data-gesture="'+action+'"]');
  }
  assert.equal(Object.keys((await state()).farm.journal.found).length,3);
  await tab(2);const stock=(await state()).stock.tea;
  await tap('[data-action="farm.bake"][data-id="tea"]');await p.waitForTimeout(400);await shot(p,'bake');
  await open();const s=await state();
  assert.equal(s.stock.tea,stock-2);assert.equal(s.farm.journal.ornament,0);
  assert.equal(s.ledger.rewards['bake:'+s.day].id,'tea');
  await p.waitForTimeout(300);await shot(p,'garden');
  await tap('[data-action="farm.catalog"]');
  assert.equal(await p.locator('.seed-shelf.expanded .crop-card').count(),8);
  assert.deepEqual(errors,[]);
 }else{
 await p.goto(origin+'/lab.html?dev=1&stage=garden');await tap('[data-nv="end"]');
 const save=()=>p.evaluate(k=>localStorage.getItem(k),key);
 const before=await save();
 const base=await p.evaluate(async()=>(await import('/src/rpg/save4.js')).current('garden').units.neo.move);
 await op('meal');await shot(p,'lunch');await op('pack:tea');await op('bring:tea');
 await op('meal');await op('serve:neo');await op('eat:neo');await p.reload();
 await op('unit:neo');
 assert.match(await p.locator('#hint').innerText(),new RegExp('이동 '+(base+1)+'(?![0-9])'));await shot(p,'move');
 assert.equal(before,await save());
 assert.deepEqual(errors,[]);console.log('농장 심기·돌보기 → 결산 함수 1순 → 수확 → 냉차 → 이동 +1 및 재접속 통과');
 }
 }catch(e){console.log(errors,(await p.locator('body').innerText()).slice(-400));await shot(p,'failed-farm');throw e}
}finally{await browser.close()}
