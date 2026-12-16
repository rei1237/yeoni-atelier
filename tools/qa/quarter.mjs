// 첫 정산 저장에서 5월 마지막 영업 준비까지 온 뒤 기한 안내로 직접 상환한다.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {work,story} from './cafe-career.mjs';
import {dispatch} from '../../src/game/engine.js';
import {TEMP} from '../../src/config/balance.temp.js';
import {SAVE_KEYS,serialize,deserialize} from '../../src/core/save.js';
const dir=process.env.ATELIER_QA_DIR;
const initial=JSON.parse(readFileSync(dir+'/first-shift.json'));
const dev=initial.origins[0].localStorage.find(x=>x.name===SAVE_KEYS.dev);
const s=deserialize(dev.value).state;
assert.ok(s.meta.devData);story(s);
while(s.day<12){
 if(s.day===8)assert.ok(dispatch(s,{type:'debt.repay',amount:5000,requestId:'first'}).ok);
 work(s);
}
dev.value=serialize(s);
const {chromium}=createRequire(import.meta.url)('playwright');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
try{
 for(const width of [390,1366]){
  const p=await b.newPage({storageState:initial,viewport:{width,height:width===390?844:768}});
  const shot=async name=>{await p.waitForTimeout(380);await p.screenshot({path:dir+'/'+width+'-quarter-'+name+'.png'})};
  p.setDefaultTimeout(6500);
  try{
   await p.goto('http://127.0.0.1:5281/?dev=1&visit=home');
   const alert=p.locator('.creditor-alert:visible').first();
   for(let i=0;i<16;i++){
    await p.waitForTimeout(250);
    const next=p.locator('.skip-letter:not(.departure)[open] button:last-child,.departure[open] button:first-of-type,[data-nv=end]:visible,[data-action="guide.next"]:visible').last();
    if(await next.isVisible())await next.click();
    else if(i>8&&await alert.isVisible())break;
   }
   await alert.waitFor();await shot('due');await alert.click();
   const guide=p.locator('[data-action="guide.next"]:visible').first();
   for(let n=0;n<5&&await guide.isVisible();n++)await guide.click();
   const action=p.locator('button.installment');
   await action.scrollIntoViewIfNeeded();await shot('choose');
   const value=Number(await action.getAttribute('data-amount'));
   assert.ok(value>0&&value<=s.gold-TEMP.KEEP_FOR_INGREDIENTS_HINT);
   await action.click();await shot('paid');
   const next=deserialize(await p.evaluate(k=>localStorage.getItem(k),SAVE_KEYS.dev)).state;
   assert.equal(next.repaidTotal,s.repaidTotal+value);
   assert.equal(next.gold,s.gold-value);
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),SAVE_KEYS.normal),'keep-normal');
   console.log(width,value,next.gold);
  }catch(e){await shot('failure');throw e}
  finally{await p.close()}
 }
}finally{await b.close()}
