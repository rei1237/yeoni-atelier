import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {SAVE_KEYS} from '../../src/core/save.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const dir=process.env.ATELIER_QA_DIR,origin=process.env.ATELIER_PREVIEW||'http://127.0.0.1:5281';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
try{
 for(const file of ['return','day2']){
  const p=await browser.newPage({viewport:{width:1536,height:980},hasTouch:true});
  const seed=await readFile(dir+'/'+file+'.json','utf8');
  assert.equal(JSON.parse(seed).meta.devData,false);
  await p.goto(origin+'/');await p.waitForSelector('[data-action="game.new"]');
  await p.evaluate(([key,raw])=>{if(localStorage.getItem(key))throw Error('일반 저장 존재');localStorage.setItem(key,raw)},[SAVE_KEYS.normal,seed]);
  await p.reload();await p.locator('[data-action="game.continue"]').click();
  await p.waitForTimeout(2700);
  const name=file==='return'?'stock':'settlement';
  if(file==='day2')await p.locator('.settle-amount').waitFor();
  for(const [tag,width,height] of [['pc',1536,980],['phone',390,844],['landscape',844,390]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(500);
   const shot=s=>p.screenshot({path:dir+'/'+name+'-'+tag+s+'.png'});
   await shot('');
   if(file==='return'){
    await p.locator('[data-action="delivery.refill"]').click();
    await p.locator('[data-action="delivery.bulk"]').click();
    await p.waitForTimeout(400);
    await shot('-cart');await p.locator('[data-action="delivery.close"]').click();
   }else{
    await p.locator('.settle-ledger summary').click();
    const cash=p.getByText('개점 후 잔액 변화');
    await cash.scrollIntoViewIfNeeded();await shot('-wallet');
    await p.locator('.settle-ledger summary').click();
    await p.locator('.settle-hero').scrollIntoViewIfNeeded();
   }
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).gold,SAVE_KEYS.normal),JSON.parse(seed).gold);
   console.log(name,tag,'잔액 유지');
  }
  await p.close();
 }
}finally{await browser.close()}
