import {dispatch} from '../../src/game/engine.js';
import {pendingStory} from '../../src/game/calendar.js';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createGame} from '../../src/game/state.js';
import {serialize,SAVE_KEYS} from '../../src/core/save.js';
import {fieldOrder} from '../../src/rpg/episodes.js';
import {newCareer} from '../../src/rpg/career.js';
import {expeditionKey} from '../../src/rpg/bookmark.js';
const {chromium}=createRequire(import.meta.url)('playwright');
const dir=process.env.ATELIER_QA_DIR;
const origin='http://127.0.0.1:5281/',stage=origin+'lab.html?dev=1&stage=';
await mkdir(dir,{recursive:true});
const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
try{
 const p=await b.newPage({viewport:{width:1903,height:906},reducedMotion:'reduce'});
 p.setDefaultTimeout(12000);
 const errors=[];p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 const shot=async name=>{await p.waitForTimeout(620);await p.screenshot({path:dir+'/'+name+'.jpg',quality:93})};
 const op=k=>p.locator('[data-op="'+k+'"]:visible').first().click();
 const s=createGame({dev:true}),career=newCareer();s.ledger.story['ev:obstruction']=true;s.stats.shiftsCompleted=6;s.yeoniGrowth.xp=240;
 for(let i=0;i<40&&pendingStory(s);i++)assert.ok(dispatch(s,{type:'story.seen',id:pendingStory(s)}).ok);
 await p.goto(stage+'title');
 const seed=async(extra={})=>p.evaluate(kv=>{for(const [k,v] of Object.entries(kv))localStorage.setItem(k,v)},{[SAVE_KEYS.dev]:serialize(s),[expeditionKey]:JSON.stringify({career,profile:null,run:null,...extra}),[expeditionKey+'.intro.garden']:'1'});
 await p.goto(origin+'?dev=1&visit=home');
 await p.waitForSelector('.threshold');await p.waitForSelector('#boot-screen',{state:'hidden',timeout:60000});await shot('entrance');
 await p.goto(stage+'title');
 await seed();
 await p.goto(stage+'world&at=garden');
 await p.waitForSelector('#place');await shot('map');
 await op('layout');await shot('enemy');await p.click('[data-do="switch"]');await p.click('[data-do="aim"]');await shot('quiz');await p.click('[data-do="close"]');
 await op('region:1');await shot('locked');await op('close');
 await p.setViewportSize({width:390,height:844});await shot('mobile');await op('layout');await shot('scout-phone');await p.click('[data-do="close"]');
 await p.setViewportSize({width:1366,height:768});await op('prep');await op('slot:0');await shot('prep');
 await op('deploy');await p.waitForSelector('#board');await shot('play');
 const run=()=>p.evaluate(async()=>{const {data}=await import('./src/rpg/save4.js');return data.run.commandLog});
 const tap=async(cell,right=false)=>{
  await p.waitForTimeout(120);
  const [x,y]=await p.evaluate(async cell=>{
   const {cam,center}=await import('./src/rpg/paint.js');
   const [x,y]=center(cell),r=document.querySelector('#board').getBoundingClientRect();
   return [r.left+cam.left+x*cam.size/100,r.top+cam.top+y*cam.size/100];
  },cell);
  await p.mouse.click(x,y,{button:right?'right':'left'});
 };
 const find=async()=>p.evaluate(async()=>{
  const {data}=await import('./src/rpg/save4.js'),{replay,preview}=await import('./src/rpg/battle.js'),{reachable,pos}=await import('./src/rpg/board.js');
  const s=replay(data.run);
  for(const row of Object.values(reachable(s,s.units.neo).stops)){
   const action=preview(s,'neo',row.p).actions.find(a=>a.action==='attack');
   if(action)return [row.p,pos(s.units[action.target])];
  }
 });
 await op('recon');await p.click('[data-do=close]');
 await op('unit:neo');
 const [destination,enemy]=await find();console.log(destination,enemy);
 await tap(destination);await shot('actions');
 const colors=await p.locator('#opts .move-order').evaluateAll(rows=>rows.map(el=>getComputedStyle(el).backgroundImage));
 assert.equal(new Set(colors).size,3);
 await op('act:attack');await shot('target');
 await tap(destination,true);await tap(destination,true);
 assert.equal((await run()).length,0);
 await tap(destination);await tap(enemy);await shot('inspect');await op('compare');await shot('compare');
 await op('cancel');await op('style:smash');
 await tap(enemy);await shot('strike');
 assert.equal((await run()).at(-1).action,'smash');
 await op('unit:yeoni');await op('stay');await op('act:wait');await shot('wait');
 assert.equal((await run()).at(-1).action,'wait');
 assert.equal((await run()).length,2);
 await p.reload();await p.waitForSelector('#board');assert.equal((await run()).length,2);

 const {trial}=await import('../expedition.mjs'),{record}=await import('../../src/rpg/battle.js');
 const proof=record(trial('garden',613,false,{operation:1,traits:1,raid:1,pace:1,growth:1,moonRank:0,requestOwner:s.meta.createdAt}));
 career.wins.garden=1;
 await seed({requests:{garden:proof}});
 await p.goto(origin+'?dev=1&visit=home');
 await p.waitForSelector('#boot-screen',{state:'hidden',timeout:60000});
 await p.waitForTimeout(950);await shot('arrival');
 for(let j=0;j<10;j++){
  const next=p.locator('[data-action="guide.next"]:visible,#sheet .close:visible').last();
  if(!await next.count())break;
  await next.click();await p.waitForTimeout(180);
 }
 await p.locator('[data-sheet="visit-door"]:visible').first().click();await shot('entry');
 await p.locator('#sheet [data-sheet=requests]').first().click();
 const sell=p.locator('[data-action="expedition.sell"]');
 await sell.scrollIntoViewIfNeeded();await shot('supply');await sell.click();
 await p.waitForTimeout(400);
 const snapshot=()=>p.evaluate(async()=>{const s=window.__yeoni.state;return {gold:s.gold,exp:s.ledger.rewards['defense-request:garden']}});
 const paid=await snapshot();assert.ok(paid.exp.sold);assert.equal(paid.gold,s.gold+120000);
 await p.reload();await p.waitForSelector('#boot-screen',{state:'hidden',timeout:60000});
 await p.waitForTimeout(600);assert.deepEqual(await snapshot(),paid);
 console.log('sold',paid);

 await p.goto(stage+'title');
 for(const [i,n] of [12,24,38].entries()){
  s.stats.shiftsCompleted=23;s.yeoniGrowth.xp=1150;
  career.wins=Object.fromEntries(fieldOrder.slice(0,n).map(id=>[id,1]));
  await seed();
  await p.goto(stage+'world&at='+fieldOrder[n]);await p.waitForSelector('#place');await shot('region'+(i+1));
  assert.equal(await p.locator('[data-op="region:'+(i+1)+'"].on').count(),1);
  assert.ok(!(await p.locator('#place').innerText()).includes('undefined'));
 }
 s.stats.shiftsCompleted=0;s.yeoniGrowth.xp=0;career.wins={};await seed();
 await p.goto(stage+'garden',{waitUntil:'commit'});await p.waitForSelector('.title');
 await op('map');await shot('closed');
 assert.ok(await p.locator('dialog[open]').count());assert.deepEqual(errors,[]);
}finally{await b.close()}
