// 실제 첫 전장 진입·다시 읽기와 52개 대화의 화자/모바일 표시를 분리해서 검사한다.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {fieldOrder,episode} from '../../src/rpg/episodes.js';
import {openingLines} from '../../src/rpg/field-story.js';
import {expeditionKey,bookmarkKey} from '../../src/rpg/bookmark.js';
import {SPEAKERS} from '../../src/story/prologue.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const dir=process.env.ATELIER_QA_DIR||'tmp/story04',url='http://127.0.0.1:5281/lab.html?dev=1&stage=garden';
await mkdir(dir,{recursive:true});
const errors=[];
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
 page.setDefaultTimeout(15000);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400&&r.request().resourceType()==='image')errors.push(r.url())});
 await page.goto(url);
 const button=page.locator('[data-nv=end]'),chapter=page.locator('.chapter-name');
 assert.equal(await chapter.innerText(),'꽃등 마을');
 const box=page.locator('.nv-box');
 await box.tap();assert.equal(await page.locator('.nv-name').innerText(),'연이');
 await page.locator('[data-nv=back]').tap();assert.equal(await page.locator('.nv-name').innerText(),'루나');
 await page.locator('[data-nv=log]').first().tap();assert.match(await page.locator('.nv-log-list').innerText(),/꿀악/);
 await page.keyboard.press('Escape');await button.tap();
 await page.reload();await page.locator('#turn').filter({hasText:'턴'}).waitFor();
 assert.equal(await page.locator('#novel').isVisible(),false);
 const save=()=>page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),[expeditionKey,bookmarkKey]);
 const before=await save(),career={wins:{hunt:1}};
 const shots={garden:[390,844],road10:[320,568],river:[844,390],hunt:[1366,768],road33:[390,844],eclipse:[768,1024]};
 let count=0;
 for(const mode of fieldOrder){
  const size=shots[mode];
  if(size)await page.setViewportSize({width:size[0],height:size[1]});
  await page.evaluate(async({mode,career})=>(await import('/src/rpg/intro.js')).encounterIntro(mode,undefined,career),{mode,career});
  assert.equal(await chapter.innerText(),episode(mode).title);
  for(const [i,beat] of openingLines(mode,career).entries()){
   if(i)await box.evaluate(el=>el.click());
   const data=await page.evaluate(()=>{
    const q=s=>document.querySelector('#novel '+s);
    const fits=s=>{const e=q(s),r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&r.top>=-1&&e.scrollWidth<=e.clientWidth+1};
    return {speaker:q('.nv-name').textContent,text:q('.nv-text').textContent,fits:fits('.nv-text')&&fits('[data-nv=end]')&&document.querySelector('#lab').inert};
   });
   assert.deepEqual(data,{speaker:SPEAKERS[beat.s].name,text:beat.t,fits:true},mode+' '+i);
   if(size&&i===(mode==='road33'?1:0)){
    await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(550);
    assert.equal(await page.locator('.nv-pt.show').count(),2);
    await page.screenshot({path:dir+'/story-'+mode+'.png',scale:'css'});
   }
   count++;
  }
  if(mode==='garden')await box.tap();else await button.evaluate(el=>el.click());
  assert.ok(await page.evaluate(()=>!document.getElementById('lab').inert));
 }
 assert.deepEqual(await save(),before);assert.deepEqual(errors,[]);
 console.log(fieldOrder.length+'개 전장 '+count+'마디 · 화자/다시 읽기/건너뛰기/조작 복귀 · v4/편지 책갈피 보존 확인');
}finally{await browser.close()}
