// 별도 Chrome 프로필로 타이틀에서 시작한다. 반복 영업·농사·사냥은 실제 게임 명령과 시계로 진행한다.
import {createRequire} from 'node:module';
import {writeFileSync,appendFileSync,mkdirSync,existsSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {SAVE_KEYS} from '../../src/core/save.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const origin=process.env.ATELIER_ORIGIN||'http://127.0.0.1:5281';
assert.ok(['localhost','127.0.0.1'].includes(new URL(origin).hostname));
const dir=resolve(process.env.ATELIER_QA_DIR||'tmp/years',process.argv[2]||'journey');
mkdirSync(dir,{recursive:true});
const log=dir+'/days.jsonl',resume=process.argv.includes('--continue');
if(!resume)assert.ok(!existsSync(log),'이미 진행한 경로입니다.');
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,args:['--disable-background-networking','--mute-audio']});
const p=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce',serviceWorkers:'block'});
const errors=[],note=(...a)=>appendFileSync(dir+'/play.log',a.join(' ')+'\n');
p.setDefaultTimeout(15000);
p.on('console',m=>{if(m.text().startsWith('장면'))note(m.text())});
p.on('response',r=>{if(r.status()>=400&&r.request().resourceType()==='image')errors.push('이미지 '+r.status()+' '+r.url())});
p.on('pageerror',e=>{errors.push(e.message);note('페이지 오류',e.stack)});
await p.route('**/*',r=>{
 const u=new URL(r.request().url());
 if(u.origin!==origin||u.pathname.startsWith('/__atelier-music/'))return r.abort();
 if(['/tools/qa/menu-days.mjs','/tools/sim-hunt.mjs'].includes(u.pathname))return r.fulfill({contentType:'text/javascript',path:resolve('.'+u.pathname)});
 return r.continue();
});
const shot=async name=>{await p.waitForTimeout(170);await p.screenshot({path:dir+'/'+name+'.jpg',quality:89})};
const click=q=>p.locator(q).first().click();
const snapshot=async()=>{const save=await p.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));if(save[SAVE_KEYS.dev])writeFileSync(dir+'/checkpoint.json',JSON.stringify(save))};
const read=async()=>p.evaluate(()=>{const b=window.__yeoni,s=b?.state,u=b?.ui;
 const els=[...document.querySelectorAll('button:not(:disabled)')].filter(e=>e.offsetWidth&&!e.closest('[hidden],[inert]'));
 return {day:s?.day,mode:s?.mode,sh:s?.stats.shiftsCompleted,sheet:u?.sheet?.kind,screen:u?.screen,ending:u?.ending,novel:!!document.querySelector('[data-nv=end]'),buttons:els.map(e=>e.dataset.action||e.dataset.nv||e.textContent.slice(0,9)),msg:document.body.innerText.slice(-430)}});
async function setup(){
 await p.evaluate(async()=>{
 const [{dispatch,tick},{prepare,service,hunt},{recruitView},{bondQuestion},{pendingStory},{BONDS}]=await Promise.all(['/src/game/engine.js','/tools/qa/menu-days.mjs','/src/game/economy.js','/src/data/bond-dialogues.js','/src/game/calendar.js','/src/data/bonds.js'].map(f=>import(f)));
 const {riverProjects}=await import('/src/game/riverside.js');
 const s=window.__yeoni.state,cmd=(type,args={})=>dispatch(s,{type,...args});
 window.trip={pending:()=>pendingStory(s),available:()=>recruitView(s).find(v=>v.status==='available'&&!v.devOnly)?.id,
 prep(){
  if(s.mode!=='prep'||s.calendar.ended||s.auto)throw Error('영업 준비 상태 확인');
  const n=s.day;
  if(n>=2&&n%3===2&&s.hunter.maxStage<=100&&s.ap.left>0){
    cmd('yun.quest');hunt(s);cmd('yun.quest');
  }
  prepare(s,'all',true);
  if(!globalThis.skipRiver)for(const {id} of riverProjects(s)){
   const {level,canBuy}=riverProjects(s).find(p=>p.id===id);
   if(canBuy&&!cmd('river.restore',{id,level,confirmed:true}).ok)throw Error('복원 확인 '+id);
  }
  const ids=Object.keys(BONDS).filter(id=>!BONDS[id].requiresRecruit||s.roster[id]);
  for(let i=0;i<ids.length&&s.ap.left>0;i++){
    const id=i===0&&(s.affinity.neo||0)<120?'neo':ids[(n+i)%ids.length],q=bondQuestion(s,id);
    const a=q.answers.reduce((a,b)=>a.gain>b.gain?a:b);
    cmd('bond.talk',{id,token:q.token,choiceId:a.id});
  }
  return [s.day,s.gold,s.hunter.maxStage,s.farm.harvests,Object.keys(s.roster).join('/')];
 },
 work(){
   if(s.mode!=='shift'||s.auto||s.paused)throw Error('영업 상태 확인');
   service(s,s.day<10?8:6,s.day%3===0);
   if(s.shift.elapsedMs!==600000)throw Error('영업 시간');
   const r=s.lastSettlement;
   return {river:riverProjects(s).map(p=>p.rank),day:s.day,elapsed:s.shift.elapsedMs,gold:s.gold,debt:s.debt,served:r.servedCount,sales:r.sales,paid:r.creditor?.paid||0,fees:r.hostFees,interest:r.interest?.due||0,stage:s.hunter.maxStage,farm:s.farm.harvests,crew:Object.keys(s.roster),stories:Object.keys(s.ledger.story).length,stamps:Object.keys(s.calendar.postmarks||{}).length};
 }};
 });
}
async function advance(stopOnShift=false){
 let last='',stuck=0;
 for(let i=0;i<190;i++){
  const a=await p.evaluate(stop=>{
   const u=window.__yeoni?.ui,s=window.__yeoni?.state;
   const shown=e=>e.offsetWidth&&!e.closest('[hidden],[inert]');
   const buttons=[...document.querySelectorAll('button:not(:disabled)')].filter(shown);
   const click=e=>{if(!e)return;const key=e.dataset.action||e.dataset.nv||e.textContent.slice(0,9);e.click();return key};
   const pick=(...keys)=>keys.map(k=>buttons.find(e=>e.dataset.action===k)).find(Boolean);
   if(document.querySelector('dialog[open]'))return click(document.querySelector('dialog[open].departure button,dialog[open].skip-letter button:last-child'));
   const skip=buttons.find(b=>b.dataset.nv==='end');
   if(skip){
    const title=document.querySelector('.nv-chapter')?.textContent?.trim();
    if(s?.calendar.edition==='five'&&s.day>=73&&(/^m\d+$/.test(window.trip?.pending())||s.calendar.ended)){
     const box=document.querySelector('.nv-box'),chapter=document.querySelector('.nv-chapter');
     if(chapter&&!chapter.hidden)return 'chapter';
     if(box&&!s.calendar.freePlay){
      box.click();
      const line=document.querySelector('.nv-text')?.textContent;
      if(line&&line!==window.previousLine){window.previousLine=line;console.info('장면',s.day,line)}
      return 'dialogue';
     }
    }
    if(title)console.info('장면',title);
    return click(skip);
   }
   if(!s)return;
   if(u.ending)return 'ending';
   if(s.mode==='settlement'&&!u.sheet&&pick('settlement.close'))return 'bill';
   if(u.sheet||u.confirm||u.discovery||u.recruitEvent)return click(pick('delivery.close','guide.next','guide.close','discovery.close','rankup.close','recruit.close','confirm.yes','sheet.close','overlay.close'));
   if(s.paused)return click(pick('resume'));
   if(u.screen)return click(pick('world.back','screen.close','world.enter'));
   if(s.mode==='shift')return 'live';
   if(!s.calendar.ended&&!window.trip?.pending()&&pick('shift.start'))return stop?click(pick('shift.start')):'ready';
  },stopOnShift);
  if(['ready','live','ending','bill'].includes(a))return a;
  if(last===a)stuck++;else stuck=0;
  if(stuck>85)throw Error('진행 정지 '+a);
  last=a;if(a==='dialogue'&&[73,77,109,145,179,181].includes(await p.evaluate(()=>window.__yeoni.state.day))&&stuck===3)await shot('scene-'+await p.evaluate(()=>window.__yeoni.state.day));
  await p.waitForTimeout(a==='chapter'?135:a==='dialogue'?50:a?40:135);
 }
 throw Error('이벤트 반복');
}
try{
 if(resume){
  await p.goto(origin+'/release.json');
  await p.evaluate(o=>{for(const [k,v] of Object.entries(o))localStorage.setItem(k,v)},JSON.parse(readFileSync(dir+'/checkpoint.json','utf8')));
  await p.goto(origin+'/?dev=1&visit=home');
 }else{
  await p.goto(origin+'/lab.html?dev=1&stage=title');
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),SAVE_KEYS.dev),null);
  await p.getByText('카페 이야기 시작하기',{exact:false}).last().click();
  await p.locator('[data-nv=end]').waitFor();
  await shot('opening');await click('[data-nv=end]');await click('dialog[open] button:last-child');
  await p.waitForURL('**/*story=arrival');
 }
 await p.waitForFunction(()=>window.__yeoni?.state&&!document.querySelector('#boot-screen'),null,{timeout:60000});
 await setup();
 if(process.argv.includes('--skip-river'))await p.evaluate(()=>{globalThis.skipRiver=true});
 const first=await p.evaluate(()=>window.__yeoni.state.calendar);
 assert.equal(first.edition,'five');assert.equal(first.totalTurns,180);
 let prepared=0;
 for(let i=0;i<190;i++){
  let step=await advance(),d=await p.evaluate(()=>window.__yeoni.state.day);
  if(step==='ending'){
   assert.equal(d,181);await shot('ending');await snapshot();
   const result=await p.evaluate(()=>{const s=window.__yeoni.state;return {calendar:s.calendar,joins:s.recruitment,stats:s.stats,seen:Object.keys(s.ledger.story),shifts:Object.keys(s.ledger.settlements).length,affinity:s.affinity,stage:s.hunter.maxStage,harvests:s.farm.harvests}});
   assert.equal(result.shifts,180);assert.equal(Object.keys(result.calendar.postmarks).length,20);
   const history=readFileSync(log,'utf8').trim().split('\n').map(row=>JSON.parse(row));
   assert.equal(history.length,180);assert.ok(history.every((row,i)=>row.day===i+1&&row.elapsed===600000));assert.ok(result.seen.includes('ending:'+result.calendar.endingId));assert.deepEqual(errors,[]);
   writeFileSync(dir+'/result.json',JSON.stringify(result,null,2));console.log('결말',result.calendar,result.stats.shiftsCompleted);
   await click('[data-action="story.replay"]');await p.waitForSelector('[data-nv=end]');await p.waitForTimeout(350);await shot('epilogue');await advance();
   await p.setViewportSize({width:390,height:844});await shot('ending-small');await click('[data-action="ending.close"]');
   await p.waitForFunction(()=>window.__yeoni.state.calendar.freePlay);await shot('freeplay');break;
  }
  if(step==='ready'){
   if([1,4,7,10,37,73,109,145,178].includes(d))await shot('prep-'+d);
   if([4,73,145,178].includes(d)){
    const stamp=p.locator('.day-book .postmark-link:visible');
    if(await stamp.count()){
     await stamp.click();await p.locator('.postmark-book').waitFor();await shot('post-'+d);await advance();
    }
   }
   if(d===4&&step==='ready'){
    await click('[data-action="cafe.drawer"][data-tab="menu"]:visible');
    await click('[data-sheet="fortune"]:visible');await click('[data-action="fortune.flip"]:visible');
    await click('[data-action="fortune.charm"]:visible');await shot('fortune');
    assert.ok(await p.evaluate(()=>!!window.__yeoni.state.fortuneCharm));await advance();
   }
   if(prepared!==d){note('준비',...await p.evaluate(()=>window.trip.prep()));prepared=d}
   step=await advance();
   for(let i=0;i<10;i++){
    const id=await p.evaluate(()=>window.trip.available());
    if(!id)break;
    note('초대',d,id);
    if(!await p.locator('[data-sheet="invitations"]:visible').count())await click('[data-action="cafe.drawer"][data-tab="crew"]:visible');
    await advance();
    await click('[data-action="sheet.open"][data-sheet="invitations"]:visible');
    await click('[data-action="recruit.event"][data-id="'+id+'"]:visible');
    await shot('join-'+id);await advance();
    assert.ok(await p.evaluate(id=>!!window.__yeoni.state.roster[id],id));
   }
   if(d===1)await snapshot();
   step=await advance(true);
  }
  if(step==='live'){
   if([1,7,36,72,108,144,180].includes(d)){
    await p.waitForTimeout(440);await shot('service-'+d);
   }
   if(d===1){
    // 첫 주문은 화면에 나타난 조리, 전달 버튼을 눌러 완료한다.
    for(let a=0;a<65;a++){
     const out=await p.evaluate(async()=>{
      const {state:s}=window.__yeoni;
      if(s.stats.served>0&&window.__yeoni.ui.sheet?.kind!=='craft')return 'served';
      const options=[...document.querySelectorAll('button:not(:disabled)')].filter(b=>b.offsetWidth&&!b.closest('[hidden],[inert]'));
      const pick=id=>options.find(b=>b.dataset.action===id);
      const b=pick('guide.next')||pick('craft.serve')||pick('craft.single')||pick('craft.mix')||pick('craft.heat')||pick('counter.respond')||pick('tray.tap')||pick('serve')||pick('order.quick')||options.find(e=>e.matches('.cafe-todo button:not(.todo-more)')&&e.dataset.action!=='craft.cancel');
      if(b){const action=b.dataset.action;b.click();return action}
      if(!window.__yeoni.ui.sheet||window.__yeoni.ui.sheet.kind==='craft')(await import('/src/game/engine.js')).tick(s,1500);
      return '대기';
     });
     if(out!=='대기')note('첫 주문',out);if(out==='craft.serve'){await shot('serve-action');await p.waitForFunction(()=>window.__yeoni.ui.sheet?.kind!=='craft');}
     if(out==='served'){await shot('first-order');break}
     await p.waitForTimeout(110);
    }
    await advance();
   }
   const row=await p.evaluate(()=>window.trip.work());
   appendFileSync(log,JSON.stringify(row)+'\n');if(d%9===0)console.log(d,row.gold,row.debt,row.crew.length,row.stage,row.farm);
   step=await advance();
  }
  assert.equal(step,'bill');
  if([1,9,36,72,108,144,180].includes(d))await shot('bill-'+d);
  await click('[data-action="settlement.close"]:visible');await snapshot();
  if(d%36===0)writeFileSync(dir+'/year'+d/36+'.json',readFileSync(dir+'/checkpoint.json'));
  if(d===Number(process.env.STOP_AT))break;
 }
}catch(e){note('중단',e.stack);console.log(JSON.stringify(await read()));await shot('stopped');throw e}
finally{await browser.close()}
