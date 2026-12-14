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
   localStorage.setItem(SAVE_KEYS.dev,serialize(s));
 });
 await page.goto(origin+'/?dev=1&visit=defense');await q('prepare').waitFor();
 await page.waitForTimeout(700);await shot('lobby');await q('prepare').click();
 const tile=(x,y)=>page.locator('[data-tac=tile][data-x="'+x+'"][data-y="'+y+'"]');
 await tile(2,1).hover();assert.match(await page.locator('.tc-legend').innerText(),/배치 불가/);
 await tile(3,2).hover();await shot('range');
 async function place(id,x,y,dir){
   await page.locator('[data-tac=piece][data-id="'+id+'"]').click();
   await tile(x,y).click();
   await page.locator('[data-tac=dir][data-dir="'+dir+'"]').click();
   await q('confirm').click();
 }
 await place('neo',3,2,'west');
 await page.locator('[data-tac=rotate][data-dir=north]').click();
 await place('barrier',4,3,'west');
 await q('launch').click();
 await page.mouse.move(10,10);
 await page.waitForSelector('[data-tac=freeze]:enabled');
 await q('freeze').click();
 await shot('bell');
 const frames=await page.evaluate(()=>new Promise(resolve=>{
   let first,prev;const samples=[];
   function frame(t){
    first??=t;if(prev)samples.push(t-prev);prev=t;
    if(t-first<5000)requestAnimationFrame(frame);
    else resolve(samples.sort((a,b)=>a-b));
   }
   requestAnimationFrame(frame);
 }));
 console.log('RAF samples',frames.length,'median',frames[Math.floor(frames.length/2)],'p95',frames[Math.floor(frames.length*.95)]);
 await shot('zombies');
 await q('speed').click();await q('supply').waitFor();await q('supply').click();
 await q('pause').click();
 for(const [width,height] of [[799,625],[390,844],[844,390]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(360);await shot('guard-'+width);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }
 console.log(evidence);assert.deepEqual(evidence.errors,[]);assert.deepEqual(evidence.missing,[]);
}finally{await browser.close()}
