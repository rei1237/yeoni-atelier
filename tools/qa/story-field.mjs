import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {trial} from '../expedition.mjs';
import {replay,step} from '../../src/rpg/battle.js';
import {pos} from '../../src/rpg/board.js';
import {expeditionKey as key} from '../../src/rpg/bookmark.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const dir=process.env.ATELIER_QA_DIR||'tmp/story-field',url='http://127.0.0.1:5281';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const errors=[],letter=process.argv.includes('--letter');
async function play(width,height){
 const p=await browser.newPage({viewport:{width,height},isMobile:width<1000,hasTouch:width<1000});
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});
 p.setDefaultTimeout(9000);
 const loc=s=>p.locator(s).first(),op=k=>loc('[data-op="'+k+'"]'),click=k=>op(k).click();
 const shot=async name=>{await p.screenshot({path:dir+'/'+width+'-'+name+'.png'})};
 const run=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).run,key);
 const point=cell=>p.evaluate(async cell=>{
  await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
  const {cam,center}=await import('./src/rpg/paint.js');
  const [x,y]=center(cell),b=document.querySelector('#board').getBoundingClientRect();
  return [b.left+cam.left+x*cam.size/100,b.top+cam.top+y*cam.size/100];
 },cell);
 const tap=async cell=>{const [x,y]=await point(cell);if(width<1000)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y)};
 const cancel=async()=>{const r=await loc('#board').boundingBox();await p.mouse.click(r.x+r.width/2,r.y+r.height/2,{button:'right'})};
 const skip=async()=>{await loc('[data-nv=end]').click();if(await loc('.skip-letter[open]').isVisible())await loc('.skip-letter[open] button:last-child').click()};
 try{
await p.goto(url+'/lab.html?dev=1&stage=title');await op('cafe').waitFor();
 await p.waitForTimeout(650);await shot('title');
 await click('map');assert.match(await loc('dialog[open]').innerText(),/인수 빚/);await p.keyboard.press('Escape');
 await p.evaluate(async ({key,letter})=>{
  const {createGame}=await import('./src/game/state.js'),{serialize,SAVE_KEYS}=await import('./src/core/save.js');
  const {dispatch}=await import('./src/game/engine.js'),{pendingStory}=await import('./src/game/calendar.js');
  const a=createGame({dev:true,seed:613});a.day=9;a.stats.shiftsCompleted=8;
  a.ledger.story.prologue=true;a.ledger.story['visit:moka']=true;
  const {GUIDES}=await import('./src/ui/tutorials.js');
  a.tutorials=Object.fromEntries(Object.keys(GUIDES).map(k=>[k,true]));
  while(pendingStory(a))if(!dispatch(a,{type:'story.seen',id:pendingStory(a)}).ok)throw Error('story');
  dispatch(a,{type:'debt.repay',amount:100,requestId:'qa'});
  if(pendingStory(a)!=='ev:obstruction')throw Error('상환');
  localStorage.setItem(SAVE_KEYS.dev,serialize(a));
  localStorage.setItem(key+'.mute','1');
  if(letter){
   const {bookmarkKey}=await import('./src/rpg/bookmark.js');
   localStorage.setItem(bookmarkKey,JSON.stringify({owner:a.meta.createdAt,part:'cafe',index:0,paid:true}));
  }
 },{key,letter});
 await p.reload();await click('cafe');
 await loc('#novel:not([hidden])').waitFor({timeout:30000});await loc('.nv-chapter').waitFor({state:'hidden'});
 for(let i=0;i<15;i++){
  if((await loc('.nv-text').innerText()).includes('빚이 둘'))break;
  await loc('.nv-box').click();
 }
 assert.match(await loc('.nv-text').innerText(),/빚이 둘/);
 await p.waitForTimeout(390);await shot('obstruction');
 await skip();
 if(letter){
  await loc('#novel.postcard .nv-box').waitFor();
  await skip();await loc('dialog.departure[open] button').click();
 }
 await loc('[data-action="shift.start"]:visible').waitFor({timeout:20000});
 await p.waitForTimeout(450);await shot('cafe');
 assert.equal(await p.locator('.cafe-wall-notices, #panel [data-action^="activities."]').count(),0);
 assert.ok(await p.evaluate(()=>window.__yeoni.state.ledger.story['ev:obstruction']));
 const leisure=process.argv.includes('--leisure');
 if(leisure){
  await loc('[data-action="cafe.drawer"][data-tab=prepare]:visible').click();
  await loc('[data-action="cafe.promise"][data-id=friends]').click();await shot('promise');
  assert.equal(await p.evaluate(()=>window.__yeoni.state.cafePromise.id),'friends');
  await loc('[data-action="cafe.drawer.close"]').click();
 }
 if(width>1000||leisure){
  const sheet=()=>loc('[data-action="sheet.open"][data-sheet=visit-door]:visible').click();
  await sheet();await shot('book');
  if(leisure){
   await loc('.outing-book summary').click();await shot('stamps');
   await loc('.outing-book summary').click();
  }
  await loc('#sheet-wrap [data-action="activities.defense"]:visible').click();
  if(leisure)await shot('contracts');
  await loc('[data-tac=prepare]').click();await loc('[data-tac=launch]').waitFor();await shot('defense');
  await loc('[data-tac=exit]').click();if(await loc('[data-tac=leave]').isVisible())await loc('[data-tac=leave]').click();
  if(!await loc('#sheet-wrap [data-action="activities.performance"]:visible').isVisible())await sheet();
  await loc('#sheet-wrap [data-action="activities.performance"]:visible').click();
  await loc('[data-rhythm=exit]').waitFor();await shot('performance');
  if(leisure){
   await loc('[data-rhythm=echo]').click();await loc('dialog.rh-echo[open]').waitFor();
   for(let round=0;round<3;round++){
    const lanes=await p.evaluate(async round=>{
     const {phrase}=await import('./src/game/encore.js');
     const {chartFor}=await import('./src/data/rhythm-charts.js');
     return phrase(chartFor(document.querySelector('[data-song][aria-pressed=true]').dataset.song,document.querySelector('[data-level][aria-pressed=true]').dataset.level),round);
    },round);
    await p.locator('.rh-echo output').filter({hasText:'네 차례'}).waitFor();
    for(const i of lanes)if(width>1000)await p.keyboard.press('dfjk'[i]);else await loc('[data-pad="'+i+'"]').tap();
    if(round<2)await loc('[data-echo=next]').click();
   }
   assert.match(await loc('.rh-echo output').innerText(),/완주/);await shot('echo');
   await loc('[data-echo=close]').click();
   assert.equal(await p.evaluate(()=>!!window.__yeoni.state.activity.run),false);
  }
  await loc('[data-rhythm=exit]').click();
  await loc('[data-action="shift.start"]:visible').waitFor();
 }
 if(leisure){
  // 정산 화면 검수용 사본에서만 자동 영업 시계를 진행한다.
  const report=await p.evaluate(async()=>{
   const {dispatch,tick}=await import('./src/game/engine.js');
   const {settlementScreen}=await import('./src/ui/settlement.js');
   const s=structuredClone(window.__yeoni.state);
   s.auto=true;
   if(!dispatch(s,{type:'shift.start'}).ok)throw Error('약속 영업 시작 불가');
   tick(s,600000);
   if(!s.cafePromise.done)throw Error('약속 달성 실패');
   return settlementScreen(s,{expeditionVisit:true});
  });
  assert.match(report,/단골 모임/);return;
 }
 await p.goto(url+'/lab.html?dev=1&stage=title');await click('map');await op('prep').waitFor();await p.waitForTimeout(450);await shot('world');
 await click('prep');await click('diff:2');await p.waitForTimeout(350);await shot('elite');await click('diff:0');await click('front');await p.waitForTimeout(450);await shot('prep');
 await click('members');await shot('contacts');assert.doesNotMatch(await loc('dialog[open]').innerText(),/서한비/);await p.keyboard.press('Escape');
 await click('deploy');await loc('[data-nv=end]').waitFor();await p.waitForTimeout(1850);await shot('intro');await skip();
 await loc('#novel').waitFor({state:'hidden'});const recon=loc('dialog.recon[open]');
 await recon.waitFor();await p.waitForTimeout(450);await shot('recon');
 assert.doesNotMatch(await recon.innerText(),/\b[A-Z]\d+\b/);assert.match(await recon.innerText(),/약점/);
 for(let n=1;n<=5;n++){
  if(n>1)await loc('[data-way=next]').click();
  assert.doesNotMatch(await recon.innerText(),/\b[A-Z]\d+\b/);
  const clear=await recon.evaluate(el=>{
   const box=el.querySelector('section'),text=box.getBoundingClientRect(),ring=el.querySelector('.reticle').getBoundingClientRect();
   return box.scrollWidth<=box.clientWidth+1&&(text.left>=ring.right||text.right<=ring.left||text.top>=ring.bottom||text.bottom<=ring.top);
  });
  assert.ok(clear,'정찰 '+n+' 표적과 대화 겹침');
 }
 await loc('[data-way=prev]').click();
 await loc('[data-way=skip]').click();assert.equal((await run()).commandLog.length,0);
 await click('menu');await click('recon');await recon.waitFor();await p.keyboard.press('Escape');
 await p.waitForTimeout(800);await shot('field');
 if(await op('dismiss').isVisible())await click('dismiss');
 if(width<1000){if(!await op('out').isVisible())await click('lens');await click('out');if(await op('lens').isVisible())await click('lens')}
 if(width>1000){
  await tap('H5');await op('forecast').waitFor();
  assert.match(await loc('.enemy-brief').innerText(),/방패 청토끼[\s\S]*강타/);
  assert.equal(await loc('#board').getAttribute('aria-label'),'방패 청토끼');
  await p.waitForTimeout(420);await shot('shield');await cancel();
 }
 await tap('D9');await op('forecast').waitFor();await p.waitForTimeout(1400);await shot('danger');
 assert.match(await loc('#hint').innerText(),/날쌘발 청토끼[\s\S]*조준.*2/);
 assert.doesNotMatch(await loc('#hint').innerText(),/\b[A-Z]\d+\b/);
 await click('forecast');assert.doesNotMatch(await loc('#lab').innerText(),/\b[A-Z]\d+\b/);await p.keyboard.press('Escape');await op('tale').waitFor();
 await click('tale');assert.match(await recon.innerText(),/날쌘발/);
 await loc('[data-way=next]').click();await op('forecast').waitFor();await cancel();
 await click('unit:neo');
 if(width>1000){
  await tap('D10');await cancel();await op('stay').waitFor();
  assert.equal((await run()).commandLog.length,0);
 }
 await p.mouse.move(...await point('D10'));await shot('route');
 await tap('D10');await op('act:attack').waitFor();await shot('moved');await click('act:attack');await tap('D9');await op('confirm').waitFor();await shot('aim');
 for(const [style,damage] of [['smash',6],['aim',9],['attack',7]]){
  await click('strike:'+style);
  assert.equal(await loc('.forecast-medallion b').innerText(),String(damage));
  if(style==='aim')await shot('aim-selected');
 }
 await cancel();assert.equal(await op('confirm').count(),0);await cancel();await op('act:attack').waitFor();await cancel();
 await op('stay').waitFor();assert.equal((await run()).commandLog.length,0);
 await click('unit:yeoni');await click('stay');await click('skills');await click('act:bind');await shot('magic');await cancel();await cancel();await cancel();
 if(width<1000||process.argv.includes('--survey'))return;
 if(process.argv.includes('--skills')){
  // 별도 브라우저 문맥에만 훈련된 대원을 넣는다. 전투 중에는 명령 기록만 재생한다.
  await p.evaluate(async key=>{
   const {expedition,record}=await import('./src/rpg/battle.js');
   const {gain,settle}=await import('./src/rpg/growth.js');
   const data=JSON.parse(localStorage.getItem(key)),prep=data.run.prep;
   const lesson=expedition('road02',prep);gain(lesson,lesson.units.neo,400,[]);
   lesson.result='win';settle(lesson,[]);
   data.run=record(expedition('garden',prep,613,lesson.profile));
   localStorage.setItem(key,JSON.stringify(data));
   localStorage.setItem(key+'.reduce','1');
  },key);
  await p.reload();await op('unit:neo').waitFor();
  await click('unit:neo');await tap('D10');await click('skills');await shot('skills');
  await click('act:neo5');await p.mouse.move(...await point('D9'));await shot('area');
  await tap('D9');await op('confirm').waitFor();
  await cancel();await cancel();await click('act:neo2');await tap('D9');await click('confirm');
  await op('end').waitFor();assert.equal((await run()).commandLog[0].action,'neo2');
  assert.equal(replay(await run()).units.neo.skillRest,2);
  assert.equal(await loc('#flash canvas').count(),0);
  // 인접한 마지막 두 적을 격파하는 전용 장면에서 주 타격, 파급, 승리 순서를 확인한다.
  const sequence=await p.evaluate(async key=>{
   const {replay,command,step}=await import('./src/rpg/battle.js');
   const {xy}=await import('./src/rpg/board.js'),{animate}=await import('./src/rpg/theater.js');
   const {draw}=await import('./src/rpg/paint.js');
   const s=replay({...JSON.parse(localStorage.getItem(key)).run,commandLog:[]});
   for(const v of Object.values(s.units))if(v.enemy)v.hp=['left','right'].includes(v.id)?1:0;
   Object.assign(s.units.right,xy('C9'));
   const {events}=step(s,command(s,'neo','D10','neo5','left'));
   const flash=document.querySelector('#flash'),seen=new Set();
   await animate(s,events,{
    paint:fx=>{
     if(fx.victory)seen.add('victory');
     if(fx.down&&fx.t===1)seen.add('splash');
     draw(document.querySelector('#board'),s,{},fx);
    },
    skip:()=>{if(flash.dataset.contact)seen.add('clash');return false},
    hint:()=>{},face:()=>'',report:()=>'',flash,pref:{quiet:true}
   });
   return [...seen];
  },key);
  assert.deepEqual(sequence,['clash','splash','victory']);
  return;
 }
 const data=await run();let state=replay(data);
 const solution=trial('garden',data.seed,false,data.prep);
 for(const c of solution.commandLog){
  if(c.type==='link'){await click('link');state=step(state,c).state;continue}
  await click('unit:'+c.id);
  if(c.path.length)await tap(c.path.at(-1));else await click('stay');
  await op('act:attack').waitFor();
  if(!['wait','attack'].includes(c.action))await click('skills');
  await click('act:'+c.action);
  if(c.target)await tap(pos(state.units[c.target]));
  const result=step(state,c);assert.ok(result.ok);
  if([1,2].includes(c.revision)){
   // 캡처할 때만 프레임 사이의 벽시계 간격을 늘린다. 전투 명령과 프레임 순서는 그대로다.
   await p.evaluate(()=>{
    const raf=window.requestAnimationFrame.bind(window);
    window.restoreFrame=()=>window.requestAnimationFrame=raf;
    let at;
    window.requestAnimationFrame=fn=>raf(t=>{
     if(document.querySelector('#flash[data-contact]'))at??=t;
     fn(at?at+(t-at)*.32:t);
    });
   });
  }
  await click('confirm');await cancel();
  const saved=await run();assert.equal(saved.commandLog.length,c.revision+1);
  if(c.revision===1||c.revision===2){
   await loc('#flash[data-contact=true]').waitFor();await p.waitForTimeout(c.revision===1?300:1650);
   await shot(c.revision===1?'impact':'fall');await p.evaluate(()=>window.restoreFrame());
  }else if(await op('skip').isVisible())await click('skip');
  await op('skip').waitFor({state:'detached',timeout:25000});state=result.state;
 }
 await loc('.victory').waitFor();await shot('win');assert.equal(replay(await run()).result,'win');
 await loc('a[href*="story=return"]').click();
 if(letter){await loc('#novel.postcard .nv-box').waitFor({timeout:25000});await skip()}
 await loc('[data-action="shift.start"]:visible').waitFor({timeout:25000});await shot('return');
 assert.ok(await p.evaluate(()=>window.__yeoni.state.ledger.rewards['defense-request:garden']));
 await p.reload();await loc('[data-action="shift.start"]:visible').waitFor({timeout:25000});
 assert.equal(await p.evaluate(()=>window.__yeoni.state.gold),100500);
 }catch(e){await shot('failure');console.log(p.url(),(await p.locator('body').innerText()).slice(-400));throw e}
 finally{await p.close()}
}
try{for(const size of process.argv.includes('--mobile')?[[390,844],[844,390]]:process.argv.includes('--hd')?[[1920,1080]]:[[1366,768]])await play(...size);assert.deepEqual(errors,[])}finally{await browser.close()}
