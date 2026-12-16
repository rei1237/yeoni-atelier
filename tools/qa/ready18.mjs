// 이미 합류한 12인 개발 저장에서 교대, 대화와 출전 직전의 화면을 확인한다.
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createGame} from '../../src/game/state.js';
import {serialize,SAVE_KEYS} from '../../src/core/save.js';
import {dispatch} from '../../src/game/engine.js';
import {story} from './cafe-career.mjs';
import {extraHeroes} from '../../src/rpg/crew.js';
import {expeditionKey as key} from '../../src/rpg/bookmark.js';
const {chromium}=createRequire(import.meta.url)('playwright');
const dir=process.env.ATELIER_QA_DIR||'tmp/ready18',origin='http://127.0.0.1:5281';
const before=process.argv.includes('--before'),prefix=before?'before-':'';
await mkdir(dir,{recursive:true});
const s=createGame({dev:true,seed:613});
s.day=9;s.stats.shiftsCompleted=8;s.ledger.story['visit:moka']=true;s.ledger.story.prologue=true;
story(s);dispatch(s,{type:'debt.repay',amount:100,requestId:'prep'});story(s);
assert.ok(s.ledger.story['ev:obstruction']);
for(const id of ['yun',...extraHeroes])s.roster[id]={usableFrom:s.day};
const storageState={cookies:[],origins:[{origin,localStorage:[{name:SAVE_KEYS.dev,value:serialize(s)},{name:key+'.mute',value:'1'}]}]};
const b=await chromium.launch({executablePath:process.env.CHROME_PATH}),errors=[];
const p=await b.newPage({viewport:{width:1366,height:768},storageState});
p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(7000);
const shot=async name=>{await p.waitForTimeout(480);await p.screenshot({path:dir+'/'+prefix+name+'.png'})};
const op=k=>p.locator('[data-op="'+k+'"]').first(),click=k=>op(k).click();
try{
 await p.goto(origin+'/lab.html?dev=1&stage=title');await click('map');await click('prep');await click('front');
 await op('deploy').waitFor();
 if(!before){
  await p.waitForFunction(()=>document.querySelectorAll('.formation canvas:not([hidden])').length===3);
  const frame=()=>p.evaluate(()=>document.querySelector('.formation canvas').toDataURL());
  const first=await frame();
  await p.waitForFunction(first=>document.querySelector('.formation canvas').toDataURL()!==first,first);
 }
 await shot('party');
 assert.equal(await p.locator('.swaps button').count(),12);
 for(const [width,height] of [[390,844],[844,390],[1920,1080]]){
  await p.setViewportSize({width,height});await shot('party-'+width);
  if(!before&&width===844){
   assert.ok((await p.locator('.formation canvas').first().boundingBox()).height>75);
   await click('mission');assert.match(await p.locator('dialog[open]').innerText(),/입구/);await click('close');
  }
  if(!before&&width===390){
   await click('chat');await click('answer:0');await shot('mobile-chat');await click('listen');
  }
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth+1));
 }
 await p.setViewportSize({width:1366,height:768});
 if(!before){
  for(const id of ['yun',...extraHeroes]){
   await click('swap:'+id);
   await click('chat');
   assert.equal(await p.locator('.small-talk button').count(),2);
   await click('answer:0');
   await click('listen');
   await click('swap:neo');
  }
  await click('slot:1');await click('chat');await shot('chat');
  await click('answer:1');await shot('answer');
  await click('swap:moka');await click('slot:2');await click('swap:yun');
  await shot('mixed');
  await click('slot:0');await click('swap:solv');await click('slot:1');await click('swap:bambi');await click('slot:2');await click('swap:lune');
  await shot('band');
  await click('slot:2');await click('swap:luna');await click('slot:1');await click('swap:yeoni');await click('slot:0');await click('swap:neo');
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.goto(origin+'/lab.html?dev=1&stage=title');
  await click('map');await click('prep');await click('front');
  await click('nextLine');await click('chat');await click('answer:1');
  assert.equal(await p.locator('.formation canvas:not([hidden])').count(),0);
  await click('listen');await click('slot:1');await click('swap:moka');await click('deploy');
  await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).run,key);
  assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).run.prep.team,key),['neo','moka','luna']);
 }
 assert.deepEqual(errors,[]);
}catch(e){console.log(errors,(await p.locator('body').innerText()).slice(-400));await shot('failure');throw e}
finally{await b.close()}
