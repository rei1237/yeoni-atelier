import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {trial} from '../expedition.mjs';
import {record} from '../../src/rpg/battle.js';
import {extraHeroes,badgeId} from '../../src/rpg/crew.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const dir=process.env.ATELIER_QA_DIR||'tmp/lab',origin='http://127.0.0.1:5281/lab.html?dev=1&stage=world&at=garden';
const key='yeoni-atelier.dev-expedition.v4';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
try{
 for(const [width,height] of [[390,844],[844,390],[1366,768],[320,568]]){
  const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  p.setDefaultTimeout(6500);
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,400))});
  p.on('dialog',async d=>{errors.push(d.message());console.log(d.message());await d.dismiss()});
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  const button=op=>p.locator('[data-op="'+op+'"]').first();
  const click=op=>button(op).click();
  const shot=async name=>{await p.waitForTimeout(230);await p.screenshot({path:dir+'/'+width+'-'+name+'.png',scale:'css'})};
  await p.goto(origin);
  await button('members').waitFor();await click('members');
  assert.equal(await p.locator('[data-member]').count(),4);
  await p.evaluate(async key=>{
   const {newCareer}=await import('/src/rpg/career.js');
   const {fields}=await import('/src/rpg/fields.js');
   const career=newCareer();
   career.wins=Object.fromEntries(Object.keys(fields).map(id=>[id,1]));
   localStorage.setItem(key,JSON.stringify({career,profile:null,run:null}));
   localStorage.setItem(key+'.intro.garden','1');
  },key);
  await p.goto(origin+'&open=members');
  await button('invite:seohanbi').waitFor();
  await shot('crew-invite');
  for(const id of extraHeroes){
   await click('invite:'+id);
   if(id!==extraHeroes.at(-1))await p.locator('dialog [data-op="members"]').click();
  }
  await click('book:seohanbi');await shot('crew-book');
  assert.equal(await p.locator('[data-member]').count(),4+extraHeroes.length);
  assert.equal(await p.locator('.unit-page').getAttribute('data-id'),'seohanbi');
  await p.keyboard.press('ArrowDown');assert.equal(await p.locator('.unit-page').getAttribute('data-id'),'neo');
  await p.goto(origin);await p.reload();
  await button('prep').waitFor();
  assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).career.recruits,key),extraHeroes);
  await click('prep');const team=['museong','bambi','seohanbi'];
  for(const [i,id] of team.entries()){await click('slot:'+i);await click('swap:'+id)}
  await shot('crew-prep');
  assert.equal(await p.locator('.roster').evaluate(el=>el.scrollWidth<=el.clientWidth+1),true,'편성 가로 넘침');
  await click('tab:survey');await click('scout');await shot('crew-scout');
  assert.ok(await p.locator('dialog article').count()>=4);
  await click('close');await click('deploy');
  await button('unit:seohanbi').waitFor();
  for(const id of team)assert.ok((await button('unit:'+id).locator('img').getAttribute('src')).endsWith('/'+badgeId(id)+'.webp'));
  await click('unit:seohanbi');await shot('crew-field');
  assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).run.prep.team,key),team);
  assert.deepEqual(errors,[]);await p.close();console.log('동료 12명 · 정찰 · 재개 · 출전',width,height);
 }
 // 엔진 명령을 전부 재생한 직후의 v4를 열어 승리 화면에서 실제 초대장으로 간다.
 const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 p.setDefaultTimeout(7500);
 const won=trial('hunt');
 assert.equal(won.result,'win');
 await p.goto(origin);
 await p.evaluate(async({key,run,profile})=>{
  const {newCareer,progress}=await import('/src/rpg/career.js');
  const {replay}=await import('/src/rpg/battle.js');
  const career=progress(newCareer(),{type:'win',state:replay(run)});
  localStorage.setItem(key,JSON.stringify({career,run,profile}));
 },{key,run:record(won),profile:won.profile});
 await p.goto(origin.replace('world&at=garden','hunt'));
 await p.getByRole('link',{name:'동료 초대'}).click();
 await p.locator('[data-op="invite:seohanbi"]').click();
 assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).career.recruits,key),['seohanbi']);
 await p.goto(origin);
 await p.locator('[data-op="prep"]').click();
 assert.equal(await p.locator('[data-op="swap:seohanbi"]').count(),1);
 assert.equal(await p.locator('[data-op="swap:bambi"]').count(),0);
 assert.equal(await p.locator('[data-op=scout]').count(),0);
 console.log('32전 승리 기록 → 초대장 → 단독 영입·나머지 미개방');
}finally{await browser.close()}
