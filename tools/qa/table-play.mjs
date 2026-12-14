import {createRequire} from 'node:module';
import {mkdir,readdir} from 'node:fs/promises';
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
const errors=[];
try{
 const p=await browser.newPage({viewport:{width:1366,height:768}});
 p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(16000);
 await p.addInitScript(([key,val])=>localStorage.setItem(key,val),[SAVE_KEYS.dev,serialize(s)]);
 await p.goto('http://127.0.0.1:5281/?dev=1&visit=home');
 await p.waitForSelector('#boot-screen',{state:'hidden',timeout:45000});
 await p.locator('.visit-stops [data-sheet=tea]').click();
 assert.match(await p.locator('#sheet').innerText(),/경비 · 1개 배치/);
 await p.locator('[data-action="watch.open"]').click();
 await p.waitForFunction(()=>window.__yeoni.state.mode==='shift');
 // 실시간 120초 대기만 생략하고 첫 용역이 등장한 후부터는 실제 시계와 버튼을 사용한다.
 await p.evaluate(async()=>{
  const state=window.__yeoni.state,{tick}=await import('/src/game/engine.js');
  state.shift.elapsedMs=state.shift.gardenWatch.startMs-10;tick(state,10);tick(state,1500);
 });
 console.log('shift',await p.evaluate(()=>window.__yeoni.state.shift.defense));
 await p.locator('[data-sheet=defense]:visible').first().click();
 const lane=p.locator('.defense-lanes button:not([aria-disabled])').first();
 await lane.waitFor({timeout:7500});await p.waitForTimeout(420);
 await p.screenshot({path:dir+'/guard.png'});
 await lane.click();
 await p.waitForFunction(()=>window.__yeoni.state.shift.defense.tapAt>0);
 console.log('garden guard',await p.locator('.defense-alert').innerText());
 assert.deepEqual(errors,[]);
 const sheets=await readdir('art/operations/cast');
 const records=await p.evaluate(async files=>{
  const {clips,offset}=await import('/src/rpg/reels.js');
  const c=document.createElement('canvas');c.width=c.height=32;
  const ctx=c.getContext('2d',{willReadFrequently:true}),rows=[];
  for(const file of files){
   const img=new Image();img.src='/art/operations/cast/'+file;await img.decode();
   const d=img.width/8;
   for(const [key,count] of Object.entries(clips)){
    const pixels=new Set();
    for(let i=0;i<count;i++){
     const k=offset[key]+i;
     ctx.clearRect(0,0,32,32);ctx.drawImage(img,k%8*d,Math.floor(k/8)*d,d,d,0,0,32,32);
     const bytes=ctx.getImageData(0,0,32,32).data;
     if(bytes.some(v=>v))pixels.add(bytes.reduce((a,b)=>Math.imul(31,a)+b|0,0));
    }
    if(pixels.size<3)rows.push([file,key,pixels.size]);
   }
   img.src='';
  }
  return rows;
 },sheets);
 assert.deepEqual(records,[]);console.log(sheets.length,'sheets checked');
}finally{await browser.close()}
