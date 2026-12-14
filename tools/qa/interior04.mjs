import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {createGame} from '../../src/game/state.js';
import {dispatch} from '../../src/game/engine.js';
import {pendingStory} from '../../src/game/calendar.js';
import {serialize,SAVE_KEYS} from '../../src/core/save.js';
import {GUIDES} from '../../src/ui/tutorials.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const s=createGame({dev:true,seed:613});
s.ledger.story.prologue=true;s.day=12;s.stats.shiftsCompleted=2;
s.tutorials=Object.fromEntries(Object.keys(GUIDES).map(id=>[id,true]));
for(let i=0;i<30&&pendingStory(s);i++)dispatch(s,{type:'story.seen',id:pendingStory(s)});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const dir=process.env.ATELIER_QA_DIR||'tmp/premium',prefix=process.argv.includes('--before')?'before':'final';
const errors=[];
try{
 const p=await browser.newPage({viewport:{width:1366,height:768},hasTouch:true});
 p.setDefaultTimeout(18000);p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 await p.addInitScript(({raw,keys})=>{
 if(!localStorage.getItem(keys.dev))localStorage.setItem(keys.dev,raw);
 localStorage.setItem(keys.normal,'보존');
 },{raw:serialize(s),keys:SAVE_KEYS});
 const tap=id=>p.locator('[data-action="'+id+'"]:visible').first().tap();
 const shot=async name=>{await p.waitForTimeout(480);await p.screenshot({path:dir+'/'+prefix+'-'+p.viewportSize().width+'-'+name+'.png'})};
 await p.goto('http://127.0.0.1:5281/?dev=1&visit=home');
 await p.locator('#boot-screen').waitFor({state:'hidden'});
 await shot('shop');await tap('decor.open');await shot('design');
 const layout=()=>p.evaluate(()=>window.__yeoni.state.interior);
 const selected=async()=>{const {draft}=await layout();return draft.furniture.find(f=>f.uid===draft.selected)};
 const initial=await layout();
 const normal=()=>p.evaluate(k=>localStorage.getItem(k),SAVE_KEYS.normal);
 const inside=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('.decor-head button,.decor-footer button,.decor-tools button')].every(b=>{const r=b.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1})),JSON.stringify(p.viewportSize()));
 await inside();
 const finish=await p.evaluate(()=>{
  const button=action=>getComputedStyle(document.querySelector('[data-action="decor.'+action+'"]'));
  return {trim:button('apply').borderImageSource,undo:button('undo').borderImageSource,grain:button('apply').backgroundImage};
 });
 assert.match(finish.trim,/porcelain\.svg/);
 assert.equal(finish.undo,'none');
 assert.match(finish.grain,/repeating-linear-gradient/);
 await tap('decor.pick');await shot('picked');
 for(const [width,height] of [[390,844],[844,390],[320,568],[360,740],[430,932],[768,1024],[1920,1080]]){
  await p.setViewportSize({width,height});await shot('picked');await inside();
  await tap('decor.deselect');await shot('design');await inside();await tap('decor.pick');
 }
 await p.setViewportSize({width:1366,height:768});await p.waitForTimeout(450);
 const before=await selected();await p.locator('.rotate-in-place').tap();assert.notEqual((await selected()).rot,before.rot);await p.keyboard.press('r');await p.keyboard.press('r');assert.notEqual((await selected()).rot,before.rot);
 await tap('decor.frame');await p.waitForTimeout(300);await tap('decor.frame');
 await tap('decor.suggest');await tap('decor.place');
 assert.equal((await layout()).draft.itemBefore,null);
 await tap('decor.undo');assert.deepEqual((await layout()).draft.furniture,initial.furniture);
 await tap('decor.pick');await tap('decor.place');await tap('decor.apply');
 await p.waitForFunction(()=>!window.__yeoni.state.interior.draft);await shot('placed');
 const result=await layout();assert.notDeepEqual(result.furniture,initial.furniture);
 await p.reload();await p.locator('#boot-screen').waitFor({state:'hidden'});
 assert.deepEqual((await layout()).furniture,result.furniture);
 await tap('decor.open');await p.locator('[data-action="decor.pick"][data-uid="'+before.uid+'"]').tap();
 await tap('decor.store');await tap('decor.apply');
 await p.waitForFunction(()=>!window.__yeoni.state.interior.draft);
 assert.equal((await layout()).furniture.find(x=>x.uid===before.uid).x,null);
 assert.equal(await normal(),'보존');
 assert.deepEqual(errors,[]);console.log('8 sizes · rotate · zoom · suggest · place · undo · save · reload · store OK');
}finally{await browser.close()}
