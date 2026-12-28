import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {expedition,record} from '../../src/rpg/battle.js';
import {newCareer} from '../../src/rpg/career.js';
import {expeditionKey as key} from '../../src/rpg/bookmark.js';
import {pos} from '../../src/rpg/board.js';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const origin=process.env.ATELIER_ORIGIN||'http://127.0.0.1:5281';
if(!['localhost','127.0.0.1'].includes(new URL(origin).hostname))throw Error('로컬 전용');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'});
 const exceptions=[];
 page.on('pageerror',e=>exceptions.push(e.message));
 await page.route('**/*',r=>r.request().url().startsWith(origin+'/')&&!r.request().url().includes('/__atelier-music/')?r.continue():r.abort());
 const battle=expedition('garden',{front:1,operation:1,raid:1,traits:1,storyCrew:true,retarget:1});
 const enemies=battle.intents.slice(0,2).map(i=>pos(battle.units[i.id]));
 assert.equal(enemies.length,2);
 await page.addInitScript(({key,game})=>{
  localStorage.setItem(key,JSON.stringify(game));
  for(const flag of ['reduce','intro.garden','mute'])localStorage.setItem(key+'.'+flag,'1');
  localStorage.setItem(key+'.garden-guide','off');
 },{key,game:{career:newCareer(),profile:null,run:record(battle)}});
 await page.goto(origin+'/lab.html?dev=1&stage=garden');
 const btn=op=>page.locator('[data-op="'+op+'"]');
 await btn('forecast').waitFor();
 const save=()=>page.evaluate(k=>localStorage.getItem(k),key);
 const before=await save();
 async function inspect(cell){
  const [x,y]=await page.evaluate(async p=>{
   const {cam,focus,center}=await import('/src/rpg/paint.js');
   focus(p);window.dispatchEvent(new Event('resize'));
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const r=document.getElementById('board').getBoundingClientRect(),[x,y]=center(p);
   return [r.left+cam.left+x*cam.size/100,r.top+cam.top+y*cam.size/100];
  },cell);
  await page.touchscreen.tap(x,y);
  await btn('pinRange').waitFor({timeout:5000});
 }
 const shot=async name=>{
  if(process.env.ATELIER_QA_DIR)await page.screenshot({path:process.env.ATELIER_QA_DIR+'/'+name+'.png'});
 };
 for(const [width,height] of [[390,844],[320,625],[1280,800]]){
  await page.setViewportSize({width,height});
  for(const cell of enemies){
   await inspect(cell);
   await btn('pinRange').click();
   assert.equal(await btn('pinRange').getAttribute('aria-pressed'),'true');
   await shot('range-inspect-'+width);
   const fit=await page.locator('#opts').evaluate(el=>[...el.querySelectorAll('button')].every(b=>{
    const r=b.getBoundingClientRect();return r.x>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;
   }));
   assert.ok(fit,'버튼 영역 '+width);
   await btn('cancel').click();
  }
  assert.equal(await btn('forecast').innerText(),'범위 2');
  await shot('range-overlay-'+width);
  await btn('forecast').click();
  await btn('clearRanges').click();
  assert.match(await btn('forecast').innerText(),/위험 보기/);
  assert.equal(await save(),before);
  console.log(width+'px · 적 둘 고정, 범위 확인, 전체 해제, 전투 기록 불변');
 }
 assert.deepEqual(exceptions,[]);
}finally{await browser.close()}
