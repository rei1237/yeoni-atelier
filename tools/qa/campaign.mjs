// 한 카페의 새 게임부터 마지막 귀환까지. 전용 프로필과 화면 주소만으로 이어 한다.
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fieldOrder} from '../../src/rpg/episodes.js';
import {expeditionKey} from '../../src/rpg/bookmark.js';
import {request} from '../../src/rpg/requests.js';
import {fight} from './campaign-board.mjs';
import {SAVE_KEYS} from '../../src/core/save.js';
import {replay} from '../../src/rpg/battle.js';
import {growthReceipt} from '../../src/rpg/growth.js';
import {routeSeal,moonClass} from '../../src/game/route-gifts.js';
import {trial} from '../expedition.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const dir=process.argv.includes('--before')?'tmp/run52':'tmp/run52-after',profile=path.resolve(dir,'chrome'),origin='http://127.0.0.1:5281';
fs.mkdirSync(dir,{recursive:true});
const marker=dir+'/url.txt',trace=dir+'/journey.jsonl';
const ctx=await chromium.launchPersistentContext(profile,{executablePath:process.env.CHROME_PATH,
 viewport:{width:1366,height:768},reducedMotion:'reduce',serviceWorkers:'block',args:['--disable-background-networking','--disable-sync']});
const p=ctx.pages()[0],errors=[],cache=new Map();
p.setDefaultTimeout(6500);
p.setDefaultNavigationTimeout(60000);
p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
await ctx.route('**/*',r=>{
 const u=new URL(r.request().url()),f=path.resolve('.','.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
 if(u.origin!==origin||!f.startsWith(process.cwd()+path.sep)||!fs.statSync(f,{throwIfNoEntry:false})?.isFile())return r.fulfill({status:404});
 const contentType={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.webp':'image/webp','.html':'text/html','.json':'application/json'}[path.extname(f)];
 if(!contentType)return r.fulfill({path:f});
 if(!cache.has(f))cache.set(f,fs.readFileSync(f));
 return r.fulfill({contentType,body:cache.get(f)});
});
const log=row=>{fs.appendFileSync(trace,JSON.stringify(row)+'\n');console.log(JSON.stringify(row))};
const loc=sel=>p.locator(sel).first(),act=k=>loc('[data-action="'+k+'"]:visible');
const shot=async name=>{await p.waitForTimeout(260);await p.screenshot({path:dir+'/'+name+'.jpg',quality:89})};
async function pair(name){
 await shot(name);await p.setViewportSize({width:390,height:844});await shot(name+'-phone');await p.setViewportSize({width:1366,height:768});
}
async function proceed(target){
 for(let i=0;i<100;i++){
  await p.waitForTimeout(95);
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
const home=async()=>p.evaluate(async key=>{
 const {state:s,ui}=window.__yeoni;ui.speed=0;
 const {yeoniProgress}=await import('./src/data/yeoni-level.js'),{supplies}=await import('./src/game/route-gifts.js');
 const {fieldLock}=await import('./src/rpg/access.js'),{fieldOrder}=await import('./src/rpg/episodes.js');
 const wins=JSON.parse(localStorage.getItem(key))?.career.wins||{},next=fieldOrder.find(id=>!wins[id]);
 return {owner:s.meta.createdAt,day:s.day,mode:s.mode,shifts:s.stats.shiftsCompleted,host:s.hostbar?.open,paid:s.repaidTotal,obstruction:!!s.ledger.story['ev:obstruction'],
  gold:s.gold,debt:s.debt,level:yeoniProgress(s).level,xp:s.yeoniGrowth.xp,depth:s.hunter.maxStage,
  boxes:supplies(s).boxes,sale:supplies(s).total,receipts:Object.keys(s.ledger.rewards).filter(k=>k.startsWith('defense-request:')).length,
  next,lock:next&&fieldLock(s,wins,next)};
},expeditionKey);
async function shift(day){
 const pre=await p.evaluate(async()=>{
  const {state:s}=window.__yeoni;
  const {hunt,prepare}=await import('./tools/qa/menu-days.mjs');
  const {dispatch}=await import('./src/game/engine.js'),{pendingStory}=await import('./src/game/calendar.js');
  const read=()=>{for(let i=0;i<40&&pendingStory(s);i++)if(!dispatch(s,{type:'story.seen',id:pendingStory(s)}).ok)throw Error(pendingStory(s))};
  read();
  const seconds=s.huntUnlocked&&s.hunter.maxStage<=10&&!s.ledger.rewards['stage:neo:10']?hunt(s):0;
  const {recruitView}=await import('./src/game/economy.js');
  read();
  for(const {id,status,devOnly} of recruitView(s))if(status==='available'&&!devOnly)dispatch(s,{type:'recruit.complete',id});
  prepare(s,'all');read();
  return {seconds,goldStart:s.gold,roster:Object.keys(s.roster)};
 });
 await proceed(act('shift.start'));await act('shift.start').click();
 if(day===1){
  await p.evaluate(()=>{window.__yeoni.ui.speed=2});await proceed(act('order.quick'));
  await p.evaluate(()=>{window.__yeoni.ui.speed=0});
  await act('order.quick').click();await proceed(act('craft.mix'));await act('craft.mix').click();await act('craft.heat').click();
  await p.evaluate(async()=>{const {tick}=await import('./src/game/engine.js');tick(window.__yeoni.state,16000)});
  await proceed(act('craft.serve'));await shot('first');await act('craft.serve').click();
 }
 await p.waitForFunction(()=>window.__yeoni.state.mode==='shift'&&!window.__yeoni.state.paused);
 const end=await p.evaluate(async()=>{
  const {state:s}=window.__yeoni,{service}=await import('./tools/qa/menu-days.mjs');
  const actions=service(s,4,true);
  return {actions,ms:s.shift.elapsedMs,merchants:!!s.shift.merchants,served:s.lastSettlement.servedCount,fees:s.lastSettlement.hostFees};
 });
 log({event:'shift',...pre,...end,...await home()});
 await proceed(act('settlement.close'));if(day===1)await shot('day1');
 await act('settlement.close').click();
}
async function cafe(){
 await p.waitForFunction(()=>!!window.__yeoni?.state,null,{timeout:45000});
 let h=await home();
 if(h.mode==='settlement'){await proceed(act('settlement.close'));await act('settlement.close').click()}
 for(;;){
  await proceed(act('shift.start'));h=await home();log({event:'home',...h});
  if(!h.next)return h;
  if(h.host&&!h.paid){
   await loc('.cafe-balance:visible').click();
   for(let i=0;i<10;i++){
    await p.waitForTimeout(190);
    if(await act('guide.next').isVisible())await act('guide.next').click();
    else if(await loc('.interest-card:visible').isVisible())break;
   }
   await shot('debt');await loc('[data-action="debt.repay"]:visible:enabled').click();
   await p.waitForFunction(()=>window.__yeoni.state.repaidTotal>0);continue;
  }
  if(h.sale||!h.lock)return h;
  assert.ok(h.day<40);await shift(h.day);
 }
}
async function journey(){
 const url=fs.existsSync(marker)?fs.readFileSync(marker,'utf8'):origin+'/lab.html?dev=1&stage=title';
 p.on('framenavigated',f=>{if(f===p.mainFrame()&&f.url().startsWith(origin+'/'))fs.writeFileSync(marker,f.url())});
 await p.goto(url,{waitUntil:'domcontentloaded',timeout:45000});
 if(url.endsWith('stage=title')){
  await loc('[data-op=cafe]').click({timeout:24000});await loc('.postcard .nv-box').waitFor();
  await shot('opening');await loc('[data-nv=end]').click();await loc('dialog[open] button:last-child').click();
  await p.waitForURL('**/*story=arrival');await p.waitForFunction(()=>window.__yeoni?.state?.ledger.story.prologue,null,{timeout:30000});
  await proceed(act('shift.start'));const h=await home();assert.equal(h.day,1);assert.equal(h.xp,0);log({event:'start',...h});await shot('start');
 }
 const rows=fs.readFileSync(trace,'utf8').trim().split('\n').map(line=>JSON.parse(line));
 const owner=rows[0].owner,won=new Set(rows.filter(r=>r.result==='win').map(r=>r.n));
 const op=k=>loc('[data-op="'+k+'"]:visible');
 for(;;){
  const stage=new URL(p.url()).searchParams.get('stage');
  if(!stage){
   const h=await cafe();assert.equal(h.owner,owner);assert.equal(h.receipts,won.size);
   if(!h.next&&!h.sale)return;
   await loc('[data-sheet="visit-door"]:visible').click();
   await loc('#sheet [data-sheet=requests]').click();
   if(h.sale){
    const sell=act('expedition.sell');await sell.scrollIntoViewIfNeeded();await pair('supply'+won.size);await sell.click();
    const after=await home();assert.equal(after.gold,h.gold+h.sale);log({event:'sale',...after,amount:h.sale});
    if(!h.next){
     await p.reload();await p.waitForFunction(()=>!!window.__yeoni?.state,null,{timeout:45000});
     const saved=await home();assert.deepEqual(saved,after);log({event:'finish',...saved});return;
    }
    if(h.lock){await loc('#sheet .close:visible').click();continue}
   }
   await loc('.request-book .commission a').click();await p.waitForURL('**/lab.html?*');
   continue;
  }
  if(stage==='world'){
   const params=new URL(p.url()).searchParams,id=params.get('at');
   if(params.get('open')==='route')await loc('.route-view [data-op="episode:'+id+'"]').click();
   await op('deploy').waitFor({timeout:18000});
   if([0,12,24,38,51].includes(won.size))await pair('prep'+(won.size+1));
   await op('deploy').click();await p.waitForURL(u=>u.searchParams.get('stage')===id);continue;
  }
  const n=fieldOrder.indexOf(stage)+1;
  assert.ok(n>0);let s;
  for(let attempt=1;attempt<=2;attempt++){
   s=await fight(p,attempt===1);
   assert.equal(s.prep.requestOwner,owner);assert.equal(s.prep.front,1);
   if(!won.has(n)){
    const xp=u=>u?(u.level-1)*100+u.xp:0;
    const team=Object.values(s.units).filter(u=>!u.enemy).map(u=>({id:u.id,level:u.level,xp:u.xp,hp:u.hp,activity:u.activity,delta:xp(s.profile?.[u.id])-xp(s.initialProfile?.[u.id])}));
    assert.equal(n,won.size+1);
    const hits=s.history.flatMap(h=>h.events).filter(e=>e.kind==='hit'&&s.units[e.id]?.enemy);
    log({event:'battle',n,id:s.field,result:s.result,attempt,round:s.round,commands:s.commandLog.length,rank:s.prep.moonRank,team,recruits:s.prep.recruits,gold:s.result==='win'?request(stage).gold:0,hits:hits.length,damage:hits.reduce((sum,e)=>sum+e.amount,0)});
    if(s.result==='win'){
    const amounts=await p.locator('#modal .growth b').allTextContents();
     assert.deepEqual(amounts,team.map(u=>u.delta?'EXP +'+u.delta:''));
    }
   }
   if([1,5,12,13,18,24,25,32,38,39,51,52].includes(n)||s.result!=='win')await pair('result'+n+'-'+attempt);
   if(s.result==='win'){won.add(n);break}
   if(attempt<2)await op('retry').click();
  }
  assert.equal(s.result,'win');
  if([12,24,38,52].includes(n)){
   await loc('#modal a.primary').click();await p.waitForURL('**/*visit=home*');
  }else{
   await loc('#modal a[href*="open=route"]').click();await p.waitForURL('**/*open=route');
  }
 }
}
// 로그인이나 사용자 프로필 없이 이 도구가 만든 카페의 발급 내역만 읽는다.
async function audit(){
 assert.ok(fs.existsSync(trace));
 const rows=fs.readFileSync(trace,'utf8').trim().split('\n').map(line=>JSON.parse(line));
 const shifts=rows.filter(r=>r.event==='shift'),sales=rows.filter(r=>r.event==='sale');
 assert.equal(new Set(rows.filter(r=>r.owner).map(r=>r.owner)).size,1);
 shifts.forEach((r,i)=>{assert.equal(r.day,i+1);assert.equal(r.ms,600000)});
 await p.goto(origin+'/lab.html?dev=1&stage=title');
 const [cafe,data]=await p.evaluate(keys=>keys.map(k=>JSON.parse(localStorage.getItem(k))),[SAVE_KEYS.dev,expeditionKey]);
 assert.equal(cafe.meta.createdAt,rows[0].owner);
 assert.equal(cafe.stats.shiftsCompleted,shifts.length);
 assert.equal(cafe.gold,sales.at(-1).gold);
 assert.equal(Object.keys(data.career.wins).length,52);
 let profile=null,paid=0,sold=0,opened=0;
 const results=[],comparisons=[],regression=[];
 let carried=null;
 for(const [i,id] of fieldOrder.entries()){
  const proof=data.requests[id],receipt=cafe.ledger.rewards['defense-request:'+id];
  const attempts=rows.filter(r=>r.n===i+1),win=attempts.at(-1);
  assert.equal(proof.prep.requestOwner,cafe.meta.createdAt);
  assert.equal(proof.prep.front,1);assert.equal(proof.prep.difficulty,0);
  assert.equal(proof.prep.campaign??0,process.argv.includes('--before')?0:1);
  assert.deepEqual(proof.profile,profile);
  const s=replay(proof);
  assert.equal(s.field,id);assert.equal(s.result,'win');assert.equal(win.result,s.result);
  assert.equal(win.round,s.round);assert.equal(win.commands,s.commandLog.length);
  assert.equal(receipt.gold,request(id).gold);assert.ok(receipt.sold);
  paid+=receipt.gold;sold+=routeSeal(receipt.zone).value;if(receipt.used)opened++;
  const events=s.history.flatMap(h=>h.events);
  const hits=events.filter(e=>e.kind==='hit'&&s.units[e.id]?.enemy);
  if(process.argv.includes('--regression')){
   // 두 사냥 재료 모두 첫 원정 전에 얻은 기록에서만 같은 조건으로 이어 본다.
   assert.ok(shifts.slice(0,8).some(r=>r.depth>10));
   const prep={...proof.prep,campaign:1,pincer:1,moonRank:moonClass(cafe,carried?.neo?.level).rank};
   const test=trial(id,proof.seed,false,prep,true,carried);
   assert.equal(test.result,'win',id);
   carried=test.profile;
   regression.push({id,round:test.round,levels:test.prep.team.map(k=>carried[k].level)});
  }
  // 회피 점수를 빼고 같은 출전 조건을 비교한다. 실제 연속 플레이 집계에는 쓰지 않는다.
  if(process.argv.includes('--compare')){
   for(const prep of [proof.prep,{...proof.prep,campaign:1,pincer:1}]){
    const test=trial(id,proof.seed,false,prep,false,proof.profile);
    const blows=test.history.flatMap(h=>h.events).filter(e=>e.kind==='hit'&&test.units[e.id]?.enemy);
    comparisons.push({id,n:i+1,version:prep.campaign??0,round:test.round,result:test.result,hits:blows.length,damage:blows.reduce((v,e)=>v+e.amount,0)});
   }
  }
  const team=win.team.map(u=>{
   const g=growthReceipt(s,u.id);
   assert.equal(g.total,u.delta);return {id:u.id,level:u.level,xp:u.xp,...g};
  });
  profile=s.profile;
  results.push({n:i+1,id,round:s.round,attempts:attempts.length,commands:s.commandLog.length,rank:s.prep.moonRank,
   hits:hits.length,damage:hits.reduce((v,e)=>v+e.amount,0),team,gold:receipt.gold,day:receipt.day,box:receipt.used||null});
 }
 assert.deepEqual(profile,data.profile);
 assert.equal(opened,shifts.filter(r=>r.merchants).length);
 assert.equal(sold,sales.reduce((a,r)=>a+r.amount,0));
 for(const r of sales){
  const last=shifts[r.shifts-1];
  const atHome=rows.find(x=>x.shifts===r.shifts&&x.sale&&x.event==='home');
  const out=rows.filter(x=>x.event==='home'&&x.shifts===r.shifts&&x.receipts<r.receipts).at(-1);
  assert.equal(atHome.gold-(out?.gold??last.gold),results.filter(x=>x.day===r.day).reduce((a,x)=>a+x.gold,0));
 }
 fs.writeFileSync(dir+'/audit.json',JSON.stringify({results,shifts,sales,paid,sold,opened},null,1));
 if(comparisons.length)fs.writeFileSync(dir+'/compare.json',JSON.stringify(comparisons,null,1));
 if(regression.length)fs.writeFileSync(dir+'/regression.json',JSON.stringify(regression,null,1));
 console.log('정산 및 재생 확인',results.length,paid,sold,opened,cafe.gold);
}
async function revisit(){
 await audit();
 const op=k=>loc('[data-op="'+k+'"]:visible');
 for(const id of ['road17','road47']){
  await p.goto(origin+'/lab.html?dev=1&stage=world&at='+id+'&open=prep');
  await op('slot:2').click();await op('chat').click();await op('answer:0').click();
  await p.waitForSelector('.small-talk:has-text("팔랑팔랑")');
  if(id==='road17')await pair('ribbon');
  await op('deploy').click();await p.waitForSelector('#party [data-op]',{timeout:35000});
  const proof=await p.evaluate(async()=>(await import('./src/rpg/save4.js')).data.run);
  assert.equal(proof.prep.pincer,1);
  const s=replay(proof);
  assert.equal(s.intents.find(i=>i.id==='bat').hits.length,3);
  if(id==='road47')await p.setViewportSize({width:390,height:844});
  await shot('flank-'+id);
  const result=await fight(p);
  assert.equal(result.result,'win');
  assert.deepEqual(result.profile,s.initialProfile);
  assert.equal(await p.locator('#modal .request-pay').count(),0);
  await shot('repeat-'+id);
  console.log(id,result.round,'재도전 · 추가 지급 없음');
 }
 await loc('#modal a.primary').click();await p.waitForURL('**/*visit=home*');
 await proceed(act('shift.start'));
 const state=await home();
 assert.equal(state.receipts,52);assert.equal(state.sale,0);
 assert.equal(state.gold,JSON.parse(fs.readFileSync(dir+'/audit.json')).sales.at(-1).gold);
}
try{
 if(process.argv.includes('--book')){
  await audit();
  await p.goto(origin+'/?dev=1&visit=home',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>!!window.__yeoni?.state,null,{timeout:45000});
  await proceed(act('shift.start'));
  await loc('[data-sheet="visit-door"]:visible').click();await loc('#sheet [data-sheet=requests]').click();
  const summary=loc('.request-book .commission');
  assert.match(await summary.innerText(),/52 \/ 52/);
  assert.match(await summary.innerText(),/51,575,000G/);
  await pair('complete');
 }else if(process.argv.includes('--revisit'))await revisit();
 else if(process.argv.includes('--audit'))await audit();
 else await journey();
 assert.deepEqual(errors,[]);
}
catch(e){console.log(p.url(),(await loc('body').innerText()).slice(-700));await shot('failed');throw e}
finally{await ctx.close()}
