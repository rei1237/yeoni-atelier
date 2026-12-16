import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const dir=process.env.ATELIER_QA_DIR||'tmp/battle04',origin=process.env.ATELIER_ORIGIN||'http://127.0.0.1:5281';
await mkdir(dir,{recursive:true});


try {
 const p=await browser.newPage({viewport:{width:1536,height:900}});
 const errors=[];p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});p.setDefaultTimeout(35000);
 await p.goto(origin+'/lab.html?dev=1&stage=title');
 await p.waitForSelector('[data-op=cafe]');await p.waitForTimeout(950);
 await p.screenshot({path:dir+'/title.png'});await p.click('[data-op=cafe]');await p.click('[data-nv=end]');await p.click('.skip-letter[open] button:last-child');await p.waitForURL('**/*story=arrival');await p.waitForSelector('#boot-screen',{state:'hidden',timeout:45000});await p.waitForTimeout(650);
 for(let i=0;i<6;i++){
 const b=p.locator('[data-nv=end]:visible,[data-action="guide.next"]:visible').first();
 if(!await b.count())break; await b.click();await p.waitForTimeout(500);
 }
 await p.waitForTimeout(3100);await p.screenshot({path:dir+'/pc.png'});

 const shot=async name=>{await p.waitForTimeout(350);await p.screenshot({path:dir+'/'+name+'.png'});};
 await p.mouse.click(201,773);
 await p.locator('.actor-reply').waitFor({timeout:1800});await shot('reaction');
 const greeting=await p.locator('.actor-reply').innerText();
 await p.mouse.click(201,753);assert.notEqual(await p.locator('.actor-reply').innerText(),greeting);
 const saved=await p.context().storageState();
 await p.waitForTimeout(1750);
 for(const [width,height] of [[1920,1080],[1366,768],[390,844],[844,390]]){
  await p.setViewportSize({width,height});await shot('shop-'+width);
  const open=p.locator('[data-action="shift.start"]:visible').first();
  assert.ok(await open.isVisible());
  assert.ok(await p.locator('[data-sheet=requests]:visible').count());
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth+1));
 }
 await p.setViewportSize({width:1536,height:900});
 await p.locator('.visit-stops [data-sheet=tea]').click();
 const scene=p.locator('.tea-scene');
 await scene.waitFor();await p.waitForTimeout(700);await shot('tea');
 for(const i of [1,2]){
  await scene.locator('[data-no="'+i+'"]').click();await scene.locator('.tea-end').waitFor();await shot('answer'+i);
  await scene.locator('[data-no="0"]').click();
 }
 await p.setViewportSize({width:390,height:844});await shot('tea-phone');
 assert.ok(await p.evaluate(()=>document.querySelector('#sheet').scrollWidth<=document.querySelector('#sheet').clientWidth+1));
 await p.setViewportSize({width:1536,height:900});
 await p.locator('#sheet [data-action="sheet.close"]').first().click();
 await p.waitForTimeout(500);await p.locator('.visit-stops [data-sheet=visit-neo]').click();await shot('hunt');
 await p.locator('#sheet [data-id=hunt]').first().waitFor({timeout:4000});
 await p.locator('#sheet [data-action="sheet.close"]').first().click();
 await p.locator('[data-sheet=requests]:visible').first().click();
 await p.locator('.bounty summary').click();
 assert.match(await p.locator('.bounty').innerText(),/10,000,000G/);await shot('request');
 await p.locator('#sheet .commission a').click();
 await p.waitForSelector('#lab.preparation');await shot('prep');
 assert.match(await p.locator('.request-pay').innerText(),/100,000G/);
 await p.locator('[data-op=deploy]').click();await p.locator('[data-nv=end]').first().click();await p.waitForSelector('#turn');await shot('deploy');
 await p.close();
 const cafe=await browser.newPage({viewport:{width:1536,height:900},storageState:saved});
 cafe.on('pageerror',e=>errors.push(e.message));await cafe.goto(origin+'/?dev=1&visit=home');await cafe.waitForSelector('#boot-screen',{state:'hidden',timeout:45000});
 await cafe.locator('[data-action="shift.start"]:visible').first().click();
 for(let i=0;i<12;i++){await cafe.waitForTimeout(350);const btn=cafe.locator('[data-action="guide.next"]:visible').first();if(!await btn.count())break;await btn.click()}
 await cafe.locator('.visit-order [data-action="order.quick"]').first().waitFor({timeout:36000});
 await cafe.screenshot({path:dir+'/shift.png'});
 assert.equal(await cafe.evaluate(()=>localStorage.getItem('yeoni-atelier.save.v1')),null);
 assert.deepEqual(errors,[]);
 console.log('인간형 계산대 반응 · 4개 크기 · 첫 의뢰 준비와 출전 · 별도 영업 확인');
}finally{await browser.close()}
