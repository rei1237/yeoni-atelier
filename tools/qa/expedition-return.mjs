// letter.mjs에서 영업과 결산을 끝낸 Chrome 저장본을 그대로 이어서 조작한다.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {request,receiptKey} from '../../src/rpg/requests.js';
import {trial} from '../expedition.mjs';
import {bookmarkKey,expeditionKey} from '../../src/rpg/bookmark.js';
import {pos} from '../../src/rpg/board.js';
import {preview,replay} from '../../src/rpg/battle.js';
import {SAVE_KEYS} from '../../src/core/save.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const dir=process.env.ATELIER_QA_DIR||'tmp/premium',errors=[];
try{
 const page=await browser.newPage({storageState:dir+'/arrival.json',viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 page.setDefaultTimeout(25000);
 page.on('pageerror',e=>errors.push(e.message));
 const op=id=>page.locator('[data-op="'+id+'"]:visible').first().tap();
 const read=k=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
 const shot=async name=>{
  await page.waitForTimeout(420);
  await page.screenshot({path:dir+'/390-'+name+'.png',scale:'css'});
 };
 const ready=()=>page.locator('#turn').filter({hasText:'턴'}).waitFor({state:'attached'});
 const idle=()=>page.locator('[data-op=skip]').waitFor({state:'hidden'});
 const destination=async point=>{
  for(let attempt=0;attempt<7;attempt++){
   const spot=await page.evaluate(async p=>{
    const {cam,center}=await import('/src/rpg/paint.js'),[x,y]=center(p);
    const el=document.getElementById('board'),r=el.getBoundingClientRect();
    const a=r.x+cam.left+x*cam.size/100,b=r.y+cam.top+y*cam.size/100;
    return document.elementFromPoint(a,b)===el?[a,b]:null;
   },point);
   if(spot)return page.touchscreen.tap(...spot);
   await op('lens');await op('out');await op('lens');
  }
  throw Error('도착 칸을 찾지 못했어요. '+point);
 };
 try{
  await page.goto('http://127.0.0.1:5281/lab.html?dev=1&stage=garden');await ready();
  if(await page.locator('#novel').isVisible())await page.locator('[data-nv=end]').tap();
  await page.locator('#turn').waitFor();
  const start=await read(SAVE_KEYS.dev),mark=await read(bookmarkKey);
  assert.equal(mark.part,'journey');assert.equal(start.stats.shiftsCompleted,1);
  assert.equal(mark.owner,start.meta.createdAt);
  const {run}=await read(expeditionKey);
  const expected=trial('garden',run.seed,false,run.prep);
  assert.equal(expected.result,'win');
  assert.equal(run.commandLog.length,0);
  for(const c of expected.commandLog){
   const before=replay((await read(expeditionKey)).run);
   assert.equal(before.revision,c.revision);
   if(c.type==='link'){await op('link');await idle();continue}
   assert.equal(c.type,'turn');
   await op('unit:'+c.id);
   if(c.revision===0)await shot('battle-move');
   if(c.path.length)await destination(c.path.at(-1));
   else await op('stay');
   if(!['attack','wait'].includes(c.action))await op('skills');
   await op('act:'+c.action);
   if(!await page.locator('[data-op=confirm]').count()){
    const pv=preview(before,c.id,c.path.at(-1)||pos(before.units[c.id]));
    const i=pv.actions.findIndex(a=>a.action===c.action&&a.target===c.target&&(!c.to||c.to===a.to));
    assert.ok(i>=0);await op('choice:'+i);
   }
   if(c.revision===0)await shot('battle-preview');
   await op('confirm');
   if(c.revision>2&&await page.locator('[data-op=skip]').isVisible())await op('skip').catch(()=>{});
   await idle();
   console.log(c.revision,c.id,c.action);
  }
  await page.locator('#modal .victory').waitFor();await shot('battle-win');
  const final=await read(expeditionKey);
  assert.equal(replay(final.run).result,'win');
  assert.ok(final.career.wins.garden);
  assert.deepEqual(await read(SAVE_KEYS.dev),start);
  await page.getByRole('link',{name:'카페로 귀환하기'}).tap();
  await page.waitForURL('**/*story=return');const box=page.locator('.postcard .nv-box');
  await box.waitFor();
  let reply=false;
  for(let i=0;i<22;i++){
   const m=await read(bookmarkKey);
   if(m.part==='done')break;
   assert.equal(m.part,'return');
   if(m.index===0)await shot('homecoming');
   if(await page.locator('[data-nv=inspect]').isVisible()){
    await shot('reply');await page.locator('[data-nv=inspect]').tap();reply=true;
   }else{
    if(m.index===4)await shot('letter-sent');
    if(m.index===5)await shot('hinge');
    await box.tap();
   }
  }
  assert.ok(reply);
  assert.equal((await read(bookmarkKey)).part,'done');
  // 첫 영업 후 사냥터가 열려도 원정 복귀 시에는 출발을 강제하지 않는다.
  const huntStory=page.locator('#novel:not(.postcard):visible [data-nv=end]');
  if(!start.huntUnlocked){
   await huntStory.waitFor();await shot('hunt-invitation');
   await huntStory.tap();
   await page.waitForFunction(()=>window.__yeoni.state.huntUnlocked);
  }
  // 첫해의 계절 이야기 등 카페 달력에서 이어지는 장면을 순서대로 닫는다.
  for(let i=0;i<8;i++){
   await page.waitForTimeout(280);
   if(!await huntStory.isVisible())break;
   await huntStory.tap();
  }
  await page.locator('.cafe-commandbar').waitFor();await shot('home-again');
  await page.reload();await page.locator('.cafe-commandbar').waitFor();
  assert.equal(await box.isVisible(),false);
  const finish=await read(SAVE_KEYS.dev);
  assert.equal(finish.mode,'prep');assert.equal(finish.huntUnlocked,true);
  assert.deepEqual(finish.ap,start.ap);
  assert.ok(finish.ledger.rewards['supply:first_lunch']);
  assert.equal(finish.gold,start.gold+request('garden').gold);
  assert.equal(finish.ledger.rewards[receiptKey('garden')].gold,request('garden').gold);
  for(const k of ['day','debt'])assert.equal(finish[k],start[k]);
  assert.equal(start.meta.createdAt,finish.meta.createdAt);
  assert.deepEqual(finish.stats,start.stats);
  assert.deepEqual((await read(expeditionKey)).profile,final.profile);
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEYS.normal),'keep-normal');
  // 동일한 귀환 기록에서 곧장 두 번째 출전, 이어서 다른 격리 탭에서 다음 영업을 확인한다.
  const home=await page.context().storageState();
  await page.locator('[data-sheet="visit-door"]:visible').first().tap();
  await page.locator('.visit-book a[href*="at=road02"]').first().waitFor();
  assert.match(await page.locator('.visit-book').innerText(),/딸깍/);
  await shot('home-note');await page.locator('.visit-book a[href*="at=road02"]').first().tap();
  await page.waitForSelector('#place');assert.match(await page.locator('#place').innerText(),/휘어진 경첩/);
  await shot('second-map');
  for(const id of ['camp','forge']){
   await op(id);assert.match(await page.locator('dialog[open]').innerText(),/딸깍/);
   await shot('memory-'+id);await op('close');
  }
  await op('prep');await op('deploy');
  await page.waitForURL('**/*stage=road02');await page.locator('.nv-box').waitFor();await shot('second-start');
  await page.locator('[data-nv=end]').tap();await page.locator('#turn').waitFor();
  await op('meal');assert.match(await page.locator('#modal').innerText(),/딸깍/);
  await shot('memory-meal');await op('close');
  const morning=await browser.newPage({storageState:home,viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  await morning.goto('http://127.0.0.1:5281/?dev=1&visit=home');
  await morning.locator('[data-action="shift.start"]:visible').first().tap();
  await morning.waitForSelector('.window-note');
  assert.match(await morning.locator('.window-note').innerText(),/연꽃 잔/);
  await morning.screenshot({path:dir+'/390-morning.png'});
  assert.deepEqual(errors,[]);
  console.log('첫 영업 저장본 → '+expected.round+'턴 승리 → 창가의 답장 → 카페 복귀·새로고침·일반 저장 보존 통과');
 }catch(e){
  console.log(page.url(),(await page.locator('body').innerText()).slice(-750));await shot('return-error');throw e;
 }
}finally{await browser.close()}
