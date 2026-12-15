import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const dir=process.env.ATELIER_QA_DIR,origin=process.env.ATELIER_PREVIEW||'http://127.0.0.1:5280';
if(!dir||!['127.0.0.1','localhost'].includes(new URL(origin).hostname))throw Error('로컬 QA 출력 경로를 지정하세요.');
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const page=await browser.newPage({viewport:{width:1366,height:850},isMobile:false,hasTouch:true});
const evidence={receipts:[],errors:[],missing:[]};
page.on('pageerror',e=>evidence.errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&r.url().includes(origin))evidence.missing.push(r.status()+' '+r.url());});
const q=op=>page.locator('[data-tac="'+op+'"]').first(),shot=name=>page.screenshot({path:path.join(dir,name+'.png')});

try{
 page.setDefaultTimeout(15000);
 await page.goto(origin+'/lab.html');
 await page.evaluate(async()=>{
   const {createGame}=await import('/src/game/state.js'),{serialize,SAVE_KEYS}=await import('/src/core/save.js');
   const {GUIDES}=await import('/src/ui/tutorials.js'),{dispatch}=await import('/src/game/engine.js'),{pendingStory}=await import('/src/game/calendar.js');
   const s=createGame({dev:true,seed:613});s.ledger.story.prologue=true;s.tutorials=Object.fromEntries(Object.keys(GUIDES).map(id=>[id,true]));
   s.day=12;s.stats.shiftsCompleted=3;s.stats.huntsCompleted=1;
   for(let i=0;i<30&&pendingStory(s);i++)dispatch(s,{type:'story.seen',id:pendingStory(s)});
   if(!s.ledger.story['ev:return'])throw Error('귀환 누락');
   s.defenseProgress={highest:19,training:Object.fromEntries(['neo','seohanbi','yeoni','luna'].map(id=>[id,{rank:4,branch:id==='neo'?1:0}]))};
   localStorage.setItem(SAVE_KEYS.dev,serialize(s));
 });
 await page.goto(origin+'/?dev=1&visit=defense');await q('prepare').waitFor();
 await q('practice').check();await q('map').selectOption('garden');await q('level').selectOption('20');
 await q('prepare').click();
 const tile=(x,y)=>page.locator('[data-tac=tile][data-x="'+x+'"][data-y="'+y+'"]');
 const battle=()=>page.evaluate(()=>window.__yeoni.state.activity.battle);
 const waitDP=cost=>page.waitForFunction(c=>window.__yeoni.state.activity.battle.dp>=c,cost,{timeout:20000});
 async function place(id,x,y,dir='north'){
   await page.locator('[data-tac=piece][data-id="'+id+'"]').click();
   await tile(x,y).click();
   await page.locator('[data-tac=dir][data-dir="'+dir+'"]').click();
   await q('confirm').click();
   if(await q('auto').count())await q('auto').click();
 }
 await place('neo',4,5);await place('seohanbi',5,4);
 await q('launch').click();await q('supply').click();
 await place('yeoni',3,5);
 await waitDP(6);await place('luna',5,3,'south');
 await waitDP(4);await place('lantern',5,5);
 await waitDP(3);await place('barrier',4,4);
 await shot('late-ready');await q('speed').click();
 await page.waitForFunction(()=>window.__yeoni.state.activity.battle.wave===2,null,{timeout:30000});
 await q('freeze').click();
 await page.waitForFunction(()=>window.__yeoni.state.activity.battle.wave===3,null,{timeout:30000});
 await q('speed').click();
 await page.waitForFunction(()=>document.querySelector('.tc-legend')?.textContent.includes('돌진까지'),null,{timeout:35000});
 const before=(await battle()).enemies.find(e=>e.windup);
 await q('freeze').click();
 const after=(await battle()).enemies.find(e=>e.uid===before.uid);
 assert.equal(after.windup,before.windup+10);await shot('charge');
 await q('speed').click();
 await page.waitForFunction(()=>window.__yeoni.state.activity.battle.wave===4,null,{timeout:24000});
 await q('freeze').click();
 await page.waitForFunction(()=>window.__yeoni.state.activity.battle.phase==='result',null,{timeout:35000});
 await shot('late-end');
 const b=await battle();
 console.log(b.level,b.won,b.metrics,b.receipt);
 assert.equal(b.level,20);assert.equal(b.receipt.gold,0);
 assert.deepEqual(evidence.errors,[]);assert.deepEqual(evidence.missing,[]);
}catch(e){await shot('late-error');throw e}finally{await browser.close()}
