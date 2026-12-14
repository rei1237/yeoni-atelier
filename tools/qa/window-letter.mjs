import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {bookmarkKey,expeditionKey} from '../../src/rpg/bookmark.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const origin='http://127.0.0.1:5281',dir=process.env.ATELIER_QA_DIR||'tmp/premium';
await mkdir(dir,{recursive:true});
const title=origin+'/lab.html?dev=1&stage=title',errors=[];

try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
 p.setDefaultTimeout(18000);
 p.on('pageerror',e=>errors.push(e.message));
 const tap=s=>p.locator(s).first().tap(),action=id=>tap('[data-action="'+id+'"]:visible');
 const shot=id=>p.screenshot({path:dir+'/'+id+'.png',scale:'css'});
 const mark=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),bookmarkKey);
 await p.goto(title);
 // 기존 위치별 복원. 원정 기록 재열람과 달리 책갈피를 넣어 시작한다.
 await p.evaluate(async key=>{
  const {readChapter}=await import('/src/rpg/letter.js');
  const counts=[];
  for(const [part,len] of [['opening',28],['night',15],['return',7]]){
   for(let index=0;index<len;index++){
    readChapter(part,()=>{},{part,index});
    if(JSON.parse(localStorage.getItem(key)).index!==index)throw Error(part+index);
    document.querySelector('[data-nv=end]').click();
    document.querySelector('.skip-letter button:last-child').click();
   }
   counts.push(len);
  }
 },bookmarkKey);
 console.log('읽기 위치 28+15+7');
 await tap('[data-op=new]');await tap('[data-nv=end]');await tap('.skip-letter button:last-child');
 await p.waitForURL('**/*story=arrival');await p.locator('#boot-screen').waitFor({state:'hidden'});
 await tap('[data-nv=end]');
 const guides=async()=>{for(let i=0;i<15;i++){await p.waitForTimeout(220);if(!await p.locator('[data-action="guide.next"]').isVisible())break;await action('guide.next')}};
 await guides();await action('shift.start');await guides();await p.evaluate(()=>window.__yeoni.ui.speed=60);
 await p.locator('[data-action="settlement.close"]').waitFor({timeout:80000});await action('settlement.close');
 await p.waitForSelector('.postcard .nv-box');
 for(let n=0;n<20;n++){
  const m=await mark();if(m.part!=='night')break;
  assert.ok(!m.paid);
  const text=await p.locator('.nv-text').innerText();
  assert.doesNotMatch(text,/계산할 때|오시랬|또 오라고|오늘 창가|내일도/);
  if(m.index===10){assert.match(text,/문틈/);await shot('unpaid')}
  if(await p.locator('[data-nv=inspect]').isVisible())await tap('[data-nv=inspect]');else await tap('.nv-box');
 }
 await tap('.departure button:first-of-type');
 for(let i=0;i<9;i++){
  await p.waitForTimeout(450);
  if(!await p.locator('#novel:visible').count())break;
  await tap('[data-nv=end]');
 }
 await tap('[data-sheet="visit-door"]:visible');await shot('door');await tap('.visit-book a[href*="at=garden"]');
 await p.waitForSelector('#place');assert.match(await p.locator('#place').innerText(),/빵 그림/);
 assert.deepEqual(errors,[]);console.log('계산 없는 마감·문틈 편지·잔류·문에서 지도 복귀 OK');
}finally{await browser.close()}
