import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {SAVE_KEYS} from '../../src/core/save.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const dir=process.env.ATELIER_QA_DIR,origin=process.env.ATELIER_PREVIEW||'http://127.0.0.1:5281';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const p=await browser.newPage({viewport:{width:1536,height:980}});
p.setDefaultTimeout(12000);
const errors=[];
p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
const click=async action=>p.locator('[data-action="'+action+'"]:visible').first().click();
const sizes=[['pc',1536,980],['laptop',1366,768],['phone',390,844],['landscape',844,390],['small',360,740]];
async function capture(label,list=sizes){
 for(const [tag,width,height] of list){
  await p.setViewportSize({width,height});await p.waitForTimeout(520);
  await p.evaluate(()=>document.fonts.ready);
  await p.screenshot({path:dir+'/'+label+'-'+tag+'.png'});
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  console.log(label,tag,await p.evaluate(()=>['#overlay','#panel','#stage','.tc-panel'].map(q=>{
   const e=document.querySelector(q);
   return e?.offsetWidth?[e.offsetWidth,e.offsetHeight,e.scrollHeight].join('x'):'-'
  }).join(' ')));
 }
 await p.setViewportSize({width:1536,height:980});
}
try{
 const seed=await readFile(dir+'/return.json','utf8');
 assert.equal(JSON.parse(seed).meta.devData,false);
 await p.goto(origin+'/');await p.waitForSelector('[data-action="game.new"]');
 await capture('title');
 const fresh=await browser.newPage({viewport:{width:1920,height:1080}});
 await fresh.goto(origin+'/');await fresh.locator('[data-action="game.new"]').click();
 const skip=fresh.locator('#novel [data-nv=end]:visible,[data-action="guide.close"]:visible').first();
 for(let i=0;i<6;i++){
  await fresh.waitForTimeout(600);
  if(!await skip.count())break;
  await skip.click();
 }
 await fresh.waitForSelector('[data-action="shift.start"]');
 await fresh.waitForTimeout(1200);
 await fresh.screenshot({path:dir+'/opening.png'});await fresh.close();
 await p.evaluate(([key,raw])=>{if(localStorage.getItem(key))throw Error('일반 저장 존재');localStorage.setItem(key,raw)},[SAVE_KEYS.normal,seed]);
 await p.reload();await p.waitForSelector('[data-action="game.continue"]');
 await capture('continue',[sizes[1],sizes[4]]);
 await click('game.continue');await p.waitForTimeout(1500);
 await capture('hall');
 await p.locator('.cafe-actions [data-tab="crew"]').click();
 await p.waitForTimeout(600);
 if(await p.locator('#sheet:visible').count())await p.locator('#sheet h2 button').first().click();
 await capture('crew',[sizes[0],sizes[2]]);
 await click('cafe.drawer.close');
 await click('activities.defense');await p.waitForSelector('[data-tac="prepare"]');
 await p.locator('[data-tac="map"]').selectOption('garden');
 await capture('briefing',[sizes[0],sizes[2],sizes[3]]);
 await p.locator('[data-tac="prepare"]').click();
 await capture('deck',[sizes[1],sizes[2]]);
 await p.locator('[data-tac="exit"]').click();
 if(await p.locator('[data-tac="leave"]').count())await p.locator('[data-tac="leave"]').click();
 await click('delivery.refill');await click('delivery.bulk');await click('delivery.order');
 if(await p.locator('[data-action="delivery.close"]:visible').count())await click('delivery.close');
 await click('shift.start');await p.waitForTimeout(1600);
 if(await p.locator('#sheet:visible').count())await p.locator('#sheet h2 button').first().click();
 await capture('shift',[sizes[1],sizes[2],sizes[3]]);
 const first=p.locator('.cafe-todo button:visible:enabled').first();
 await first.waitFor({timeout:35000});await first.click();
 await capture('service',[sizes[0],sizes[2]]);
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
