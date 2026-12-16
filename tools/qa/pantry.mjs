import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createGame} from '../../src/game/state.js';
import {serialize,SAVE_KEYS} from '../../src/core/save.js';
import {dispatch} from '../../src/game/engine.js';
import {story} from './cafe-career.mjs';
import {MENU_ORDER,menuLevel} from '../../src/data/menus.js';
import {GUIDES} from '../../src/ui/tutorials.js';
import {expeditionKey as key} from '../../src/rpg/bookmark.js';
const {chromium}=createRequire(import.meta.url)('playwright');
const dir=process.env.ATELIER_QA_DIR||'tmp/ready18',origin='http://127.0.0.1:5281';
const before=process.argv.includes('--before'),prefix=before?'before-':'';
await mkdir(dir,{recursive:true});
const s=createGame({dev:true,seed:613});
s.day=9;s.stats.shiftsCompleted=8;s.ledger.story['visit:moka']=true;s.ledger.story.prologue=true;
story(s);dispatch(s,{type:'debt.repay',amount:100,requestId:'prep'});story(s);
assert.ok(s.ledger.story['ev:obstruction']);
s.tutorials=Object.fromEntries(Object.keys(GUIDES).map(k=>[k,true]));
s.bondRank.luna_sis=10;s.yeoniGrowth.xp=1200;story(s);
for(const id of MENU_ORDER)s.learned[id]=true;
const storageState={cookies:[],origins:[{origin,localStorage:[{name:SAVE_KEYS.dev,value:serialize(s)},{name:key+'.mute',value:'1'}]}]};
const b=await chromium.launch({executablePath:process.env.CHROME_PATH}),errors=[];
const p=await b.newPage({viewport:{width:1366,height:768},storageState});
p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(7000);
const shot=async name=>{await p.waitForTimeout(480);await p.screenshot({path:dir+'/'+prefix+name+'.png'})};
const loc=sel=>p.locator(sel).first();
try{
 await p.goto(origin+'/?dev=1&visit=home');
 if(!before){
  await loc('[data-sheet=tea]:visible').click({timeout:18000});
  await loc('.window-cup').waitFor();await shot('tea');
  await p.setViewportSize({width:390,height:844});await shot('tea-mobile');
  await p.setViewportSize({width:1366,height:768});
  await loc('#sheet [data-action="sheet.close"]').click();
 }
 await loc('[data-action="cafe.drawer"][data-tab=kitchen]:visible').click({timeout:18000});
 await loc('[data-sheet=kitchen]:visible').click();
 const items=p.locator('#sheet-wrap .item').filter({hasText:'새벽별 아메리카노'});
 await items.first().scrollIntoViewIfNeeded();
 await shot('recipes');
 if(!before){
  const imgs=p.locator('.recipe-list img');
  assert.equal(await imgs.count(),25);
  assert.deepEqual(await imgs.evaluateAll(nodes=>nodes.map(i=>[i.naturalWidth,i.src.split('/').pop()])),[...MENU_ORDER].sort((a,b)=>menuLevel(a)-menuLevel(b)).map(id=>[128,id+'.webp']));
  await loc('.recipe-list').screenshot({path:dir+'/all.png'});
  await p.setViewportSize({width:390,height:844});await items.first().scrollIntoViewIfNeeded();await shot('recipes-mobile');
  await p.setViewportSize({width:1366,height:768});
  await loc('#sheet [data-action="sheet.close"]').click();
  await p.evaluate(()=>{const {state}=window.__yeoni;state.yeoniGrowth.xp=0;state.bondRank.luna_sis=0;state.learned={};});
  if(!await loc('[data-sheet=kitchen]:visible').isVisible())await loc('[data-action="cafe.drawer"][data-tab=kitchen]:visible').click();
  await loc('[data-sheet=kitchen]:visible').click();
  const progress=loc('.recipe-progress');
  await progress.waitFor();assert.match(await progress.innerText(),/4\/25/);
  assert.equal(await p.locator('.recipe-list .awaiting').count(),21);
  for(const [width,height] of [[1366,768],[390,844]]){
   await p.setViewportSize({width,height});await progress.evaluate(el=>el.scrollIntoView({block:'start'}));await shot('level1-'+width);
  }
  await p.setViewportSize({width:1366,height:768});
 }
 await p.goto(origin+'/?dev=1&visit=farm');
 await loc('[data-action="farm.tab"][data-index="2"]').click({timeout:18000});await shot('workshop');
 if(!before)assert.equal(await p.locator('.life-grid img[src*="/pantry/"]').count(),8);
 assert.deepEqual(errors,[]);
}catch(e){console.log(errors,(await p.locator('body').innerText()).slice(-400));await shot('pantry-failure');throw e}
finally{await b.close()}
