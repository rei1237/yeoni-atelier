// 비어 있는 Chrome 저장에서 실제 새 게임으로 시작한다. 시계는 엔진 tick으로만 진행한다.
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const dir=process.env.ATELIER_QA_DIR||'tmp/pace20/browser';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
const p=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
const errors=[],loc=sel=>p.locator(sel).first(),act=k=>loc('[data-action="'+k+'"]:visible');
p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(11000);
const shot=async name=>{await p.waitForTimeout(450);await p.screenshot({path:dir+'/'+name+'.jpg',quality:92})};
async function proceed(target){
 for(let i=0;i<65;i++){
  await p.waitForTimeout(130);
  const stay=loc('dialog.departure[open] button:first-of-type');
  if(await stay.isVisible()){await stay.click();continue}
  const confirm=loc('dialog.skip-letter[open]:not(.departure) button:last-child');
  if(await confirm.isVisible()){await confirm.click({timeout:900}).catch(()=>{});continue}
  const other=loc('[data-nv=end]:visible,[data-action="guide.next"]:visible,[data-action="rankup.close"]:visible');
  if(await other.isVisible()){await other.click({timeout:650}).catch(()=>{});continue}
  if(await target.isVisible()){
   const close=loc('#sheet .close:visible');
   if(await close.isVisible()&&!await act('craft.serve').isVisible()&&!await act('craft.mix').isVisible()){await close.click();continue}
   if(await target.click({trial:true,timeout:350}).then(()=>true,()=>false))return;
  }
 }
 throw Error('화면 전환 확인 '+target);
}
const rows=[];
async function openKitchen(){
 await loc('[data-action="cafe.drawer"][data-tab=kitchen]:visible').click();
 await loc('[data-sheet=kitchen]:visible').click();
 for(let i=0;i<12&&!await act('recipe.jump').isVisible();i++){
  await p.waitForTimeout(180);if(await act('guide.next').isVisible())await act('guide.next').click();
 }
 await act('recipe.jump').waitFor();
}
async function closeKitchen(){
 await loc('#sheet .close:visible').click();
 if(await act('cafe.drawer.close').isVisible())await act('cafe.drawer.close').click();
}
async function workshop(day){
 if(day===2){
  await openKitchen();
  await loc('.combo-clue').scrollIntoViewIfNeeded();await shot('clue');
  for(const id of ['tea','milk','sugar'])await loc('[data-action="combo.add"][data-id="'+id+'"]').click();
  await act('combo.mix').click();await act('discovery.close').waitFor();await shot('discovery');await act('discovery.close').click();
  await closeKitchen();
 }
 if(day===4){
  await openKitchen();await act('recipe.jump').click();
  const make=loc('.recipe-list [data-action="gift.prepare"][data-menu="yeoni_moon_latte"]');
  await make.scrollIntoViewIfNeeded();await shot('signature');await make.click();await proceed(act('craft.mix'));
  await act('craft.mix').click();await act('craft.heat').click();
  await p.evaluate(async()=>{const {tick}=await import('./src/game/engine.js');tick(window.__yeoni.state,5000)});
  const register=loc('.cook-sheet [data-action="yeoni.register"]');
  await register.waitFor();await shot('register');await register.click();assert.ok(await p.evaluate(()=>window.__yeoni.state.learned.yeoni_moon_latte));
 }
}
try{
 await p.goto('http://127.0.0.1:5281/lab.html?dev=1&stage=title');
 await loc('[data-op=cafe]').click({timeout:24000});await loc('.postcard .nv-box').waitFor();
 await shot('opening');await loc('[data-nv=end]').click();await loc('dialog[open] button:last-child').click();
 await p.waitForURL('**/*story=arrival');await p.waitForFunction(()=>window.__yeoni?.state?.ledger.story.prologue,{},{timeout:30000});
 await proceed(act('shift.start'));
 const initial=await p.evaluate(async()=>{
  const {state:s,ui}=window.__yeoni;ui.speed=0;
  const {visible}=await import('./tools/qa/menu-days.mjs');
  return [s.day,s.yeoniGrowth.xp,visible(s).length];
 });
 assert.deepEqual(initial,[1,0,4]);await shot('start');
 for(let day=1;day<=35;day++){
  const manual=process.argv.includes('--kitchen');
  if(manual&&day===2)await workshop(day);
  const pre=await p.evaluate(async manual=>{
   const {state:s}=window.__yeoni;
   const {hunt,prepare,visible}=await import('./tools/qa/menu-days.mjs');
   const {dispatch}=await import('./src/game/engine.js'),{pendingStory}=await import('./src/game/calendar.js');
   const read=()=>{for(let i=0;i<40&&pendingStory(s);i++)if(!dispatch(s,{type:'story.seen',id:pendingStory(s)}).ok)throw Error(pendingStory(s))};
   read();
   if(s.huntUnlocked&&s.hunter.maxStage<=88)hunt(s);read();
   if(s.moonstone&&s.day%4===0)dispatch(s,{type:'moonstone.exchange',qty:s.moonstone});
   prepare(s,'all',manual);read();
   return {day:s.day,depth:s.hunter.maxStage,rank:s.bondRank.luna_sis,pre:s.yeoniGrowth.xp,menus:visible(s)};
  },manual);
  if(manual&&day===4){await workshop(day);break}
  assert.equal(day,pre.day);await proceed(act('shift.start'));
  if(day===12)await shot('quarter');
  for(let attempt=0;attempt<6;attempt++){
   try{await act('shift.start').click({timeout:1000});break}
   catch(e){if(attempt===5)throw e;await proceed(act('shift.start'))}
  }
  if(day===1){
   await p.evaluate(()=>{window.__yeoni.ui.speed=2});
   await proceed(act('order.quick'));
   await p.evaluate(()=>{window.__yeoni.ui.speed=0});
   await act('order.quick').click();await proceed(act('craft.mix'));await act('craft.mix').click();await act('craft.heat').click();
   await p.evaluate(async()=>{const {tick}=await import('./src/game/engine.js');tick(window.__yeoni.state,16000)});
   await proceed(act('craft.serve'));await shot('first');await act('craft.serve').click();
  }
  await p.waitForFunction(()=>window.__yeoni.state.mode==='shift'&&!window.__yeoni.state.paused);
  const end=await p.evaluate(async host=>{
   const {state:s}=window.__yeoni;
   const {service,visible}=await import('./tools/qa/menu-days.mjs');
   const {yeoniProgress}=await import('./src/data/yeoni-level.js');
   const actions=service(s,3,host),{level,xp}=yeoniProgress(s);
   return {xp,level,actions,hostings:s.lastSettlement.hostings.length,served:s.lastSettlement.servedCount,end:visible(s)};
  },process.argv.includes('--host'));
  rows.push({...pre,...end});
  await writeFile(dir+'/run.json',JSON.stringify(rows,null,1));
  console.log(day,end.level,end.xp,end.end.length);
  await proceed(act('settlement.close'));
  if(day===1||end.level!==rows.at(-2)?.level||end.end.length===25){
   await p.waitForTimeout(end.level>=10?4800:680);await shot('day'+day);
   if(day===1||end.level===10){await p.setViewportSize({width:390,height:844});await shot('phone'+day);await p.setViewportSize({width:1366,height:768})}
  }
  if(process.argv.includes('--first'))break;
  await act('settlement.close').click();await proceed(act('shift.start'));
  if(end.level>=10&&end.end.length===25){
   await openKitchen();
   const progress=loc('.recipe-progress');await act('recipe.jump').click();
   assert.match(await progress.innerText(),/25\/25/);await shot('all');break;
  }
 }
 if(!process.argv.includes('--first')&&!process.argv.includes('--kitchen'))assert.equal(rows.at(-1).end.length,25);
 assert.deepEqual(errors,[]);
}catch(e){await shot('failed');console.log(errors,(await loc('body').innerText()).slice(-440));throw e}
finally{await browser.close()}
