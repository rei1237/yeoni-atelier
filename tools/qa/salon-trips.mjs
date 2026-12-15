import {chartFor} from '../../src/data/rhythm-charts.js';
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {SAVE_KEYS} from '../../src/core/save.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const dir=process.env.ATELIER_QA_DIR,origin=process.env.ATELIER_PREVIEW||'http://127.0.0.1:5281';
if(!dir||!['127.0.0.1','localhost'].includes(new URL(origin).hostname))throw Error('로컬 검수 전용');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const seed=await readFile(dir+'/return.json','utf8');
assert.equal(JSON.parse(seed).meta.devData,false);
const errors=[];
try{
for(const name of process.argv.slice(2)){
 const p=await browser.newPage({viewport:{width:1440,height:900}});p.setDefaultTimeout(5500);
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 const tap=async q=>{await p.locator(q+':visible').first().click();await p.waitForTimeout(550)};
 const act=(id)=>tap('[data-action="'+id+'"]');
 const shot=async s=>p.screenshot({path:dir+'/normal-'+s+'.png'});
 async function skip(){
  for(let i=0;i<6;i++){
   const dismiss=p.locator('[data-action="guide.close"]:visible,#novel [data-nv=end]:visible').first();
   if(!await dismiss.count())break;
   await dismiss.click();await p.waitForTimeout(550);
  }
 }
 try{
  await p.goto(origin+'/');await p.waitForSelector('[data-action="game.new"]');
  await p.evaluate(([key,raw])=>{if(localStorage.getItem(key))throw Error('저장 존재');localStorage.setItem(key,raw)},[SAVE_KEYS.normal,seed]);
  await p.reload();await act('game.continue');await p.waitForTimeout(1500);await skip();
  if(await p.locator('[data-action="settlement.close"]:visible').count()){await act('settlement.close');await skip();await p.waitForTimeout(800)}
  for(let i=0;i<4;i++){
   await skip();
   const close=p.locator('#sheet button.close:visible,[data-action="sheet.close"].ghost:visible').first();
   if(!await close.count())break;await close.click();await p.waitForTimeout(500);
  }
  if(name==='next'){
   await p.locator('[data-action="shift.start"]').waitFor();
   const raw=await p.evaluate(k=>localStorage.getItem(k),SAVE_KEYS.normal);
   assert.equal(JSON.parse(raw).mode,'prep');
   await writeFile(dir+'/open.json',raw);
  }else if(name==='farm'){
   await tap('[data-sheet=town]');await skip();await shot('town');
   await tap('.world-node[data-id=farm]');await tap('.world-card-action[data-id=farm]');
   await p.locator('.farm-playfield:visible,[data-action="guide.close"]:visible').first().waitFor({timeout:15000});await skip();await p.locator('.farm-playfield').waitFor();await p.waitForTimeout(700);await shot('farm');
   if(await p.locator('[data-action="farm.plant"]:is(:disabled,[aria-disabled=true])').count()){
    await act('farm.order');await shot('delivery');
    assert.match(await p.locator('.farm-preview').innerText(),/납품 완료/);
   }
   await act('farm.plant');await p.waitForTimeout(1350);await shot('plant');
   const water=p.locator('[data-action="farm.water"]:visible:enabled:not([aria-disabled=true])');
   const care=await water.count()?'farm.water':'farm.tend';
   await act(care);await p.waitForTimeout(1050);await shot('water');
   console.log(care,await p.locator('.farm-preview').first().innerText());
  }else if(name==='hunt'){
   await tap('[data-sheet=hunt]');await skip();await shot('hunt-home');
   await tap('.hh-menu .primary');await shot('depart');await act('hunt.depart');await skip();
   await p.keyboard.down('ArrowRight');await p.waitForTimeout(2450);await p.keyboard.up('ArrowRight');await shot('hunt');
   await p.keyboard.down('ArrowUp');await p.waitForTimeout(1350);await p.keyboard.up('ArrowUp');
   await act('pause');await shot('pause');
  }else{
   await act('activities.performance');await skip();await shot('select');
   await tap('[data-song="yeoni-01"]');await tap('[data-level=easy]');
   await tap('[data-rhythm=start]');await p.waitForSelector('.rh-board');
   for(const note of chartFor('yeoni-01','easy').notes.slice(0,6)){
    await p.waitForFunction(t=>document.querySelector('.rh-progress').value>=t,note.at-70,{timeout:16000});
    const key='dfjk'[note.lane];await p.keyboard.down(key);
    if(note.end!==null)await p.waitForFunction(t=>document.querySelector('.rh-progress').value>=t,note.end-65);
    await p.keyboard.up(key);
   }
   await shot('concert');console.log('combo',await p.locator('[data-combo]').innerText());
  }
 }catch(e){await shot(name+'-error');console.log(name,e.message.slice(0,240),(await p.locator('body').innerText()).slice(-215));errors.push(name)}
 await p.close();
}
assert.deepEqual(errors,[]);
}finally{await browser.close()}
