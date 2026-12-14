import {mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {episode,fieldOrder} from '../../src/rpg/episodes.js';
import {pos,xy} from '../../src/rpg/board.js';
import {step,expedition,record} from '../../src/rpg/battle.js';
import {trial} from '../expedition.mjs';
import {expeditionKey as key} from '../../src/rpg/bookmark.js';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const dir=process.env.ATELIER_QA_DIR||'tmp/road';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const origin='http://127.0.0.1:5281/lab.html?dev=1&stage=world',errors=[];
try{
 const p=await browser.newPage({reducedMotion:'reduce'});
 p.setDefaultTimeout(10000);
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 p.on('dialog',async d=>{errors.push(d.message());await d.dismiss()});
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 const btn=op=>p.locator('[data-op="'+op+'"]').first();
 const click=op=>btn(op).click();
 const shot=async name=>{await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(340);await p.screenshot({path:dir+'/'+p.viewportSize().width+'-road-'+name+'.png',scale:'css'})};
 await p.goto(origin);
 await p.evaluate(async({key,run})=>{
  const {newCareer,progress}=await import('/src/rpg/career.js');
  const {replay}=await import('/src/rpg/battle.js');
  const state=replay(run),career=progress(newCareer(),{type:'win',state});
  localStorage.setItem(key,JSON.stringify({career,run,profile:state.profile}));
 },{key,run:record(trial('garden'))});
 for(const [width,height] of [[320,568],[390,844],[844,390],[360,740],[430,932],[768,1024],[1920,1080],[1366,768]]){
  await p.setViewportSize({width,height});await p.reload();await btn('route').waitFor();await click('region:0');
  await shot('map');
  for(let zone=0;zone<4;zone++){
   await click('region:'+zone);
   const blocked=await p.locator('.point button').evaluateAll(list=>list.filter(b=>{
    const r=b.getBoundingClientRect(),under=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
    return !b.contains(under);
   }).map(b=>b.dataset.op));
   assert.deepEqual(blocked,[],'지도 위치 '+width+' · '+zone);
  }
  await click('region:0');await click('route');
  await p.locator('.route-entries').waitFor();await shot('list');
  const rows=[];
  assert.equal(await p.locator('dialog').evaluate(el=>el.scrollHeight<=el.clientHeight+1),true,'목록 버튼 위치 '+width);
  for(let i=0;i<4;i++){
   if(i)await click('chapter:'+i);
   assert.equal(await p.locator('dialog').evaluate(el=>el.scrollHeight<=el.clientHeight+1),true,'권역 '+i+' 닫기 버튼 고정');
   const entries=await p.locator('.route-entries button').evaluateAll(list=>list.map(b=>[b.dataset.op,b.disabled]));
   rows.push(...entries);
   assert.equal(await p.locator('dialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true,'목록 너비 '+width);
  }
  assert.deepEqual(rows,fieldOrder.map((id,i)=>['episode:'+id,i>1]));
  await click('chapter:0');
  console.log(width+'×'+height,'52전 순서·잠금');
 }
 await click('episode:road02');await click('deploy');
 assert.equal(await p.locator('.chapter-name').innerText(),episode('road02').title);
 await shot('intro');
 while(await p.locator('.nv-box').isVisible())await p.locator('.nv-box').click();
 await p.locator('#turn').filter({hasText:'턴'}).waitFor();await shot('board');
 const view=await p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
 let s=expedition('road02',view.run.prep,view.run.seed,view.run.profile);
 assert.equal(view.run.mapId,'EXP/road02');
 const log=trial('road02',view.run.seed,false,view.run.prep).commandLog;
 // 첫 전장의 레벨업 때문에 같은 순서로 더 일찍 끝날 수 있다.
 for(const c of log){
  if(s.result)break;
  if(c.type==='link'){await click('link');s=step(s,c).state;continue}
  await click('unit:'+c.id);
  const dest=c.path.at(-1)||pos(s.units[c.id]);
  const {x,y}=await p.evaluate(async point=>{
   const {cam,center}=await import('./src/rpg/paint.js');
   const [a,b]=center(point),r=document.querySelector('#board').getBoundingClientRect();
   return {x:r.x+cam.left+a/100*cam.size,y:r.y+cam.top+b/100*cam.size};
  },dest);
  const board=p.locator('#board'),r=await board.boundingBox();
  if(x>r.x&&x<r.x+r.width&&y>r.y&&y<r.y+r.height)await p.mouse.click(x,y);
  if(!await btn('act:attack').count()){
   await click('unit:'+c.id);await board.focus();
   const cursor=await board.getAttribute('aria-label');
   const a=cursor==='전장'?xy(pos(s.units.neo)):xy(cursor.split(' ')[0]),b=xy(dest);
   for(let i=0;i<Math.abs(a.x-b.x);i++)await p.keyboard.press(a.x>b.x?'ArrowLeft':'ArrowRight');
   for(let i=0;i<Math.abs(a.y-b.y);i++)await p.keyboard.press(a.y>b.y?'ArrowUp':'ArrowDown');
   await p.keyboard.press('Enter');
  }
  if(!['attack','wait'].includes(c.action))await click('skills');
  await click('act:'+c.action);
  if(!await btn('confirm').count())await p.locator('[data-op^="choice:"]').filter({hasText:pos(s.units[c.target])}).first().click();
  await click('confirm');await p.waitForFunction(()=>!document.querySelector('[data-op=skip]'));
  s=step(s,c).state;
 }
 await p.locator('dialog .victory').waitFor();await shot('win');
 await p.locator('a[href*="open=route"]').click();await btn('episode:road03').waitFor();
 await shot('next');assert.equal(await btn('episode:road03').isEnabled(),true);
 await click('episode:road03');await click('deploy');
 assert.equal(await p.locator('.chapter-name').innerText(),episode('road03').title);
 assert.equal(await p.evaluate(key=>JSON.parse(localStorage.getItem(key)).career.wins.road02,key),1);
 assert.deepEqual(errors,[]);
 console.log('02전 대화·출전·승리 → 이야기 → 03전 대화와 기록 확인');
}finally{await browser.close()}
