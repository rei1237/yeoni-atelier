import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createGame} from '../../src/game/state.js';
import {GUIDES} from '../../src/ui/tutorials.js';
import {dispatch} from '../../src/game/engine.js';
import {pendingStory} from '../../src/game/calendar.js';
import {serialize,SAVE_KEYS} from '../../src/core/save.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
const dir=process.env.ATELIER_QA_DIR||'tmp/table';
await mkdir(dir,{recursive:true});
const s=createGame({dev:true,seed:613});
s.ledger.story.prologue=true;s.gold=10000;s.day=3;s.hostbar.open=true;s.repaidTotal=1;
s.tutorials=Object.fromEntries(Object.keys(GUIDES).map(k=>[k,true]));
for(let i=0;i<30&&pendingStory(s);i++)dispatch(s,{type:'story.seen',id:pendingStory(s)});
for(const cmd of [{type:'grounds.begin'},{type:'grounds.buy',id:'lantern'},{type:'grounds.move',id:'lantern',x:1,y:4},{type:'grounds.apply'}])assert.ok(dispatch(s,cmd).ok);
const errors=[],origin=process.env.ATELIER_PREVIEW||'http://127.0.0.1:5281';
assert.ok(['127.0.0.1','localhost'].includes(new URL(origin).hostname));
try{
 const p=await browser.newPage({viewport:{width:1366,height:768}});
 p.on('dialog',d=>{errors.push(d.message());d.dismiss()});
 p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(origin))errors.push(r.url())});
 p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(16000);
 await p.addInitScript(([key,val])=>{if(!localStorage.getItem(key))localStorage.setItem(key,val)},[SAVE_KEYS.dev,serialize(s)]);
 await p.goto(origin+'/?dev=1&visit=home');
 const shot=async id=>{await p.waitForTimeout(510);await p.screenshot({path:dir+'/'+id+'.png'})};
 await p.waitForSelector('.cafe-commandbar');await shot('home');

 const screen=async(width,height,id)=>{
  await p.setViewportSize({width,height});await shot(id);
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth+1),id);
 };
 for(const v of [[390,844,'phone'],[844,390,'land'],[1920,1080,'wide']]){
  await screen(...v);
  assert.deepEqual(await p.locator('.visit-stops button').evaluateAll(bs=>bs.filter(b=>b.offsetHeight<44||b.scrollWidth>b.clientWidth+2).map(b=>b.textContent)),[]);
 }
 await p.setViewportSize({width:1366,height:768});
 const click=sel=>p.locator(sel).first().click();
 await click('.day-crew');await click('#sheet .crew-guide summary');await shot('friends');
 assert.doesNotMatch(await p.locator('#sheet .crew-guide').innerText(),/서한비/);
 await p.reload();await click('.visit-stops [data-action="activities.defense"]');await click('[data-tac=prepare]');
 assert.equal(await p.locator('[data-tac=piece][data-id=seohanbi]').count(),0);
 await shot('guard-locked');
 // 전투실 모드를 쓰지 않고 이미 영입한 저장의 편성·실전 조작을 확인한다.
 for(const id of ['yun','museong','moka','seohanbi']){
  s.roster[id]={usableFrom:s.day};s.recruitment[id]={status:'recruited',at:s.day};
  s.people[id]={activity:'idle',form:'human',visitId:null,tableNo:null,endAt:null};
 }
 await p.goto(origin+'/lab.html');
 await p.evaluate(([key,val])=>localStorage.setItem(key,val),[SAVE_KEYS.dev,serialize(s)]);
 await p.goto(origin+'/?dev=1&visit=home');await click('.visit-stops [data-action="activities.defense"]');await click('[data-tac=prepare]');
 const piece=id=>'[data-tac=piece][data-id='+id+']';
 for(const id of ['yun','museong','moka','seohanbi'])assert.equal(await p.locator(piece(id)).count(),1,id);
 async function place(id,x,y,dir){
  await click(piece(id));await click('[data-tac=tile][data-x="'+x+'"][data-y="'+y+'"]');
  await click('[data-tac=dir][data-dir='+dir+']');await click('[data-tac=confirm]');
 }
 await place('yun',2,1,'west');await place('museong',3,1,'west');await shot('guard');
 await click('[data-tac=launch]');await click('[data-tac=supply]');
 await place('moka',3,2,'north');
 await click(piece('yun'));await click('[data-tac=skill]:enabled');
 await click(piece('moka'));await click('[data-tac=skill]:enabled');
 await click('[data-tac=pause]');await shot('trio');
 await screen(390,844,'guard-phone');await screen(844,390,'guard-land');
 await p.setViewportSize({width:1366,height:768});
 const world=origin+'/lab.html?dev=1&stage=world&at=garden',op=k=>click('[data-op="'+k+'"]');
 await p.goto(world);await op('prep');await shot('prep');await op('contacts');await shot('contacts');
 assert.equal(await p.locator('[data-op="invite:seohanbi"]').count(),0);
 await op('close');await op('swap:yun');await shot('yun');
 // 3개 전장의 승리 직후인 별도 테스트 기록에서 초대와 교대를 직접 누른다.
 await p.evaluate(async()=>{
  const {key,data}=await import('/src/rpg/save4.js');
  Object.assign(data.career.wins,{road06:1,mine:1,hunt:1});
  localStorage.setItem(key,JSON.stringify(data));
 });
 await p.goto(world);await op('prep');
 for(const [i,id] of ['moka','museong','seohanbi'].entries()){
  await op('slot:'+i);await op('contacts');await op('invite:'+id);await click('dialog[open] [data-op="swap:'+id+'"]');
  assert.ok(await p.locator('[data-op="swap:'+id+'"]').isDisabled());
 }
 await shot('squad');await screen(390,844,'squad-phone');await screen(844,390,'squad-land');
 await op('deploy');await click('[data-nv=end]');await p.waitForSelector('#turn');
 await p.waitForTimeout(1100);await shot('field');
 await screen(1366,768,'deployed');
 for(const id of ['moka','museong','seohanbi'])assert.ok(await p.locator('[data-op="unit:'+id+'"]').count(),id);
 console.log('errors',errors);assert.deepEqual(errors,[]);
}finally{await browser.close()}
