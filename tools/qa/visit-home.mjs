// 실제 브라우저의 새 컨텍스트로만 검수한다. 기존 일반 저장에 쓰지 않는다.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {createGame} from '../../src/game/state.js';
import {dispatch} from '../../src/game/engine.js';
import {pendingStory} from '../../src/game/calendar.js';
import {advanceFarm} from '../../src/game/farm.js';
import {serialize,SAVE_KEYS} from '../../src/core/save.js';
import {GUIDES} from '../../src/ui/tutorials.js';
import {chartFor} from '../../src/data/rhythm-charts.js';
const full=process.argv.includes('--full');
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const origin='http://127.0.0.1:5281', dir=process.env.ATELIER_QA_DIR||'tmp/visit-home';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const errors=[];
function build(first){
 const s=createGame({dev:true,seed:613});
 s.ledger.story.prologue=true;
 if(!first){
  s.tutorials=Object.fromEntries(Object.keys(GUIDES).map(id=>[id,true]));
  s.day=12;s.stats.shiftsCompleted=2;
 }
 for(let i=0;i<30&&pendingStory(s);i++)dispatch(s,{type:'story.seen',id:pendingStory(s)});
 if(!first){
  for(const type of ['farm.plant','farm.water','farm.tend'])assert.ok(dispatch(s,{type,index:1,cropId:'wheat'}).ok);
  advanceFarm(s);
 }
 return serialize(s);
}
async function check(id,width,height){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<1000,reducedMotion:'reduce'});
 p.on('pageerror',e=>errors.push([id,e.message]));
 p.setDefaultTimeout(12000);
 const act=name=>'[data-action="'+name+'"]';
 const tap=sel=>p.locator(sel).first().tap();
 const shot=name=>p.screenshot({path:dir+'/'+width+'-'+name+'.png'});
 try{
  await p.addInitScript(({fixture,keys})=>{
   localStorage.setItem(keys.dev,fixture);
   localStorage.setItem(keys.normal,'보존');
  },{fixture:build(id==='guide'),keys:SAVE_KEYS});
  await p.goto(origin+'/?dev=1&visit='+(id==='guide'?'home':id));
  await p.locator('#boot-screen').waitFor({state:'hidden'});
  if(id==='guide'){
   await p.locator('.visit-guide').waitFor();await shot('guide');
   // 페이지를 넘길 때 이전 버튼이 생겨도 Enter의 대상이 달라지면 안 된다.
   await p.keyboard.press('Enter');
   assert.equal(await p.evaluate(()=>document.activeElement.dataset.action),'guide.next');
   assert.ok((await p.locator('.visit-instruction small').innerText()).includes('2 / 2'));
   await p.keyboard.press('Enter');
   const progress=()=>p.evaluate(()=>window.__yeoni.state.tutorials);
   const before=await progress();
   const menu='[data-sheet="manage"]:visible';
   if(!await p.locator(menu).count())await tap('button.ledger-menu');
   await tap(menu);
   for(const id of ['performance','tactics','opening']){
    await tap('.notebook-menu [data-sheet="tutorial"]');
    const selector=p.locator('#guide-selector');
    assert.equal(await selector.inputValue(),'firstday');
    await selector.selectOption(id);
    const instruction=p.locator('.visit-instruction');
    assert.match(await instruction.innerText(),/1 \/ 3/);
    await tap(act('guide.next'));
    await p.locator('.visit-guide img').evaluateAll(els=>Promise.all(els.map(el=>el.decode())));
    await shot('guide-'+id);
    assert.equal(await p.locator('#sheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
    await tap(act('guide.back'));await tap(act('guide.next'));
    if(id==='performance')await p.keyboard.press('Escape');
    else{
     await tap(act('guide.next'));
     assert.equal(await p.locator('.visit-guide '+act('guide.next')).innerText(),'다 읽었어요');
     await tap(act('guide.next'));
    }
    await p.locator('.notebook-menu').first().waitFor();
    assert.deepEqual(await progress(),before);
   }
   await p.keyboard.press('Escape');
   if(await p.locator('.cafe-drawer:visible').count())await tap(act('cafe.drawer.close'));
   await tap('.cafe-opening '+act('shift.start'));await shot('opening');
   assert.equal(await p.locator('#guide-selector').count(),0);
   assert.match(await p.locator('.visit-instruction').innerText(),/1 \/ 3/);
   for(let i=0;i<3;i++)await tap(act('guide.next'));
   await p.locator('.visit-order '+act('order.quick')).waitFor({timeout:30000});
   await shot('order');await tap('.visit-order '+act('order.quick'));
   await p.locator('.visit-guide,.craft-stage').first().waitFor();
  }
  if(id==='home'){
   await p.locator('.visit-entrance').waitFor();await shot('home');
   await tap('.visit-pin[data-id="luna"]');
   assert.equal(await p.locator('.companion-picker .selected').getAttribute('data-id'),'luna');
   await tap('.sheet .close');
   await tap('.visit-pin[data-sheet="visit-neo"]');
   await p.locator('.visit-book').waitFor();await shot('neo');
   await tap('.sheet .close');
   await tap('.visit-entrance');await shot('door');
   await tap('[data-action="visit.walk"][data-id="farm"]');
   await p.locator('.farm-playfield').waitFor();
   await tap('.farm-cell[data-index="1"]');
   await p.locator('.harvest-sample').waitFor();await shot('ripe');
   await tap(act('farm.harvest'));
   await p.waitForFunction(()=>window.__yeoni.state.farm.harvests===1);
   await tap('.farm-cell[data-index="2"]');await tap(act('farm.plant'));
   await tap(act('farm.water'));await tap(act('farm.tend'));
   assert.ok(await p.evaluate(()=>window.__yeoni.state.farm.plots[2].caredDay===window.__yeoni.state.day));
   await shot('crops');
  }
  if(id==='hunt'){
   await tap('.hh-menu .primary');
   assert.equal(await p.locator('.hunter-locked canvas').count(),0);
   await tap(act('hunt.depart'));
   await p.locator(act('hunt.retreat')).first().waitFor();
   await p.waitForFunction(()=>window.__yeoni.state.hunt?.status==='running');
   await p.keyboard.down('ArrowRight');await p.waitForTimeout(1600);await p.keyboard.up('ArrowRight');
   await shot('hunter');
   await tap(act('hunt.retreat'));await tap(act('hunt.finish'));
   await p.waitForFunction(()=>window.__yeoni.state.stats.huntsCompleted===1);
  }
  if(id==='defense'){
   const t=op=>'[data-tac="'+op+'"]';
   await tap(t('lesson'));await shot('defense-guide');await p.keyboard.press('Escape');
   await tap(t('prepare'));await shot('deploy');
   await tap('.tc-legal');await tap('[data-dir="east"]');await shot('aim');await tap(t('confirm'));
   await p.waitForFunction(()=>window.__yeoni.state.activity.battle.units[0]?.dir==='east');
   await tap('[data-tac="piece"][data-id="luna"]');
   await tap('.tc-legal');await tap('[data-dir="south"]');await tap(t('confirm'));
   await p.waitForFunction(()=>window.__yeoni.state.activity.battle.units[1]?.id==='luna');
   await tap(t('launch'));await p.waitForFunction(()=>window.__yeoni.state.activity.battle.turn>=10);
   await tap(t('pause'));await shot('defense-live');
   if(full){
    await tap(t('speed'));await tap(t('pause'));
    await p.locator(t('retry')).waitFor({timeout:90000});
    await shot('defense-result');
    console.log('방어 결과',await p.locator('.tc-panel').innerText());
    await tap(t('retry'));
    await p.locator(t('launch')).waitFor();
   }
  }
  if(id==='performance'){
   const rhythm=op=>'[data-rhythm="'+op+'"]';
   await p.locator(rhythm('start')).waitFor();await shot('select');
   const box=await p.locator(rhythm('start')).boundingBox();
   assert.ok(box.height>=44&&box.y+box.height<=height,JSON.stringify(box));
   await tap('.rh-cover '+rhythm('guide'));await shot('rh-guide');await p.keyboard.press('Escape');
   await tap(rhythm('preview'));
   await p.waitForFunction(()=>/듣기 멈춤|미리 듣기$/.test(document.querySelector('[data-rhythm=preview]').textContent));
   assert.equal(await p.locator(rhythm('preview')).textContent(),'듣기 멈춤');
   await tap('[data-level=easy]');
   assert.equal(await p.locator(rhythm('preview')).getAttribute('aria-pressed'),'false');
   await tap(rhythm('start'));
   await p.locator('.rh-curtain').waitFor({state:'hidden',timeout:25000});
   if(full){
    const notes=chartFor('dest1nova-20','easy').notes;
    for(const note of notes){
     await p.waitForFunction(at=>Number(document.querySelector('.rh-progress')?.value)>=at-90,note.at);
     await p.keyboard.press(['KeyD','KeyF','KeyJ','KeyK'][note.lane]);
     if(note.id===3){
      assert.ok(Number((await p.locator('[data-score]').innerText()).replaceAll(',',''))>0);
      await shot('rh-live');
     }
    }
    await p.locator('.rh-result').waitFor();await shot('rh-result');
    const receipt=await p.evaluate(()=>window.__yeoni.state.activity.receipt);
    console.log('공연 결과',receipt.maxCombo,receipt.counts,receipt.accuracy);
    assert.ok(receipt.maxCombo>0&&receipt.accuracy>0);
    await tap(rhythm('select'));
   }else{
    await p.keyboard.press('KeyD');await p.waitForTimeout(1300);await tap('[data-lane="2"]');
    await shot('rh-live');await tap(rhythm('pause'));await tap(rhythm('abandon'));
   }
   await p.locator(rhythm('start')).waitFor();
  }
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),SAVE_KEYS.normal),'보존');
  console.log(width,id,'OK');
 }catch(err){
  await shot('failed-'+id);errors.push([width,id,err.message.slice(0,300),(await p.locator('body').innerText()).slice(-160)]);
  console.error(errors.at(-1));
 }finally{await p.close()}
}
try{
 const cases=[['home',390,844],['guide',320,568],['guide',844,390],['performance',320,568],['defense',360,740],['hunt',430,932],['home',844,390],['performance',768,1024]];
 const queue=full?[['performance',320,568],['defense',360,740]]:cases.filter(([id])=>process.argv.length===2||process.argv.includes(id));
 while(queue.length)await Promise.all(queue.splice(0,2).map(args=>check(...args)));
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
