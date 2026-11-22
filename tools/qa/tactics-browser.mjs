// 정상 진입·터치 배치·두 번의 승리·재접속한 지갑을 일회용 로컬 브라우저 저장에서 검사한다.
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const dir=process.env.ATELIER_QA_DIR,origin=process.env.ATELIER_PREVIEW||'http://127.0.0.1:5280';
if(!dir||!['127.0.0.1','localhost'].includes(new URL(origin).hostname))throw Error('로컬 QA 출력 경로를 지정하세요.');
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
const evidence={receipts:[],errors:[],missing:[]};
page.on('pageerror',e=>evidence.errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&r.url().includes(origin))evidence.missing.push(r.status()+' '+r.url());});
const q=op=>page.locator('[data-tac="'+op+'"]').first(),shot=name=>page.screenshot({path:path.join(dir,name+'.png')});
try{
 await page.goto(origin+'/?dev=1');await page.locator('#boot-screen').waitFor({state:'hidden'});
 await page.evaluate(async()=>{
   const {createGame}=await import('/src/game/state.js'),{serialize,SAVE_KEYS}=await import('/src/core/save.js');
   const {GUIDES}=await import('/src/ui/tutorials.js'),{dispatch}=await import('/src/game/engine.js'),{pendingStory}=await import('/src/game/calendar.js');
   const state=createGame({dev:true,seed:613});state.ledger.story.prologue=true;state.tutorials=Object.fromEntries(Object.keys(GUIDES).map(id=>[id,true]));
   for(let i=0;i<30&&pendingStory(state);i++)dispatch(state,{type:'story.seen',id:pendingStory(state)});
   localStorage.setItem(SAVE_KEYS.dev,serialize(state));
 });
 await page.reload();await page.locator('[data-action="game.continue"]').click();
 const board=page.locator('[data-action="activities.defense"]').first();await board.waitFor();await shot('01-cafe');await board.click();
 await q('prepare').waitFor();
 for(const map of ['forest','garden','cafe']){
   await q('map').selectOption(map);await page.waitForFunction(id=>document.querySelector('.tc-grid')?.dataset.map===id,map);
   await page.waitForTimeout(320);await shot('02-map-'+map);
 }
 await q('prepare').click();
 async function place(id,x,y,dir){
   await page.locator('[data-tac="piece"][data-id="'+id+'"]').click();
   await page.locator('[data-tac="tile"][data-x="'+x+'"][data-y="'+y+'"]').click();
   await page.locator('[data-tac="dir"][data-dir="'+dir+'"]').click();await q('confirm').click();
 }
 for(let run=0;run<2;run++){
   if(run)await q('retry').click();
   await place('neo',3,2,'west');await place('lantern',1,2,'north');
   await q('launch').click();await q('speed').click();
   if(!run){
     await page.waitForFunction(()=>window.__yeoni.state.activity.battle.enemies.some(e=>e.index>=1));
     await shot('03-mobile-battle');await page.setViewportSize({width:1100,height:760});await shot('04-desktop-battle');
   }
   await page.waitForFunction(()=>window.__yeoni.state.activity.battle.phase==='result',null,{timeout:75000});
   const result=await page.evaluate(()=>({receipt:window.__yeoni.state.activity.battle.receipt,gold:window.__yeoni.state.gold}));
   assert.ok(result.receipt.won);assert.ok(result.receipt.gold>=185);evidence.receipts.push(result);await shot('05-result-'+(run+1));
 }
 assert.equal(evidence.receipts[1].receipt.first,0);assert.equal(evidence.receipts[1].gold-evidence.receipts[0].gold,evidence.receipts[1].receipt.gold);
 await q('exit').click();await board.waitFor();await page.reload();await page.locator('[data-action="game.continue"]').click();
 assert.equal(await page.evaluate(()=>window.__yeoni.state.gold),evidence.receipts[1].gold);assert.deepEqual(evidence.errors,[]);assert.deepEqual(evidence.missing,[]);
 await board.click();await q('practice').check();await q('level').selectOption('6');await q('map').selectOption('forest');await q('prepare').click();
 await place('neo',2,4,'north');await place('seohanbi',3,4,'north');await q('launch').click();await q('speed').click();
 await page.waitForFunction(()=>window.__yeoni.state.activity.battle.dp>=6,null,{timeout:30000});
 await place('luna',4,4,'north');
 await page.waitForFunction(()=>window.__yeoni.state.activity.battle.enemies.some(e=>e.id==='boss1'&&e.windup>window.__yeoni.state.activity.battle.turn),null,{timeout:75000});
 await q('pause').click();await shot('06-boss-forecast-dev');
 const seen=await page.evaluate(()=>{const b=window.__yeoni.state.activity.battle;return {level:b.level,map:b.map,practice:b.practice,turn:b.turn,enemies:b.enemies.map(e=>e.id),gold:window.__yeoni.state.gold};});
 evidence.boss=seen;assert.ok(seen.practice&&seen.enemies.includes('boss1'));assert.equal(seen.gold,evidence.receipts[1].gold);
} catch(e){evidence.failure=e.message;await shot('failure').catch(()=>{});process.exitCode=1;}
finally{await writeFile(path.join(dir,'playthrough.json'),JSON.stringify(evidence,null,2));console.log(JSON.stringify(evidence));await browser.close();}
