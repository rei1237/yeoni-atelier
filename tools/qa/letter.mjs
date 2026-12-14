import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {bookmarkKey,expeditionKey} from '../../src/rpg/bookmark.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const origin='http://127.0.0.1:5281',dir=process.env.ATELIER_QA_DIR||'tmp/premium';
await mkdir(dir,{recursive:true});
const title=origin+'/lab.html?dev=1&stage=title',errors=[];
const sizes=[[390,844],[320,568],[360,740],[430,932],[768,1024],[844,390],[1366,768],[1920,1080]];
async function play([width,height],full){
 const p=await browser.newPage({viewport:{width,height},isMobile:width<1000,hasTouch:true});
 p.setDefaultTimeout(35000);
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)});
 const loc=s=>p.locator(s).first(),tap=async s=>loc(s).tap(),nv=id=>tap('[data-nv='+id+']'),op=id=>tap('[data-op='+id+']'),action=id=>tap('[data-action="'+id+'"]:visible');
 const shot=async id=>{await p.waitForTimeout(420);await p.screenshot({path:dir+'/'+width+'-'+id+'.png',scale:'css'})};
 const mark=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),bookmarkKey);
 const dump=async()=>console.log(p.url(),await mark(),(await p.locator('body').innerText()).slice(-720),await p.evaluate(()=>[...document.querySelectorAll('[data-action]')].filter(b=>b.offsetWidth).map(b=>b.dataset.action).slice(-28)));
 const box='.postcard .nv-box';
 const read=async(part,shots={})=>{
  for(let i=0;i<45;i++){
   const m=await mark();if(m.part!==part)return;
   if(await loc('.nv-transformation').isVisible()){
    if(m.index===26)await shot('neo-change');
    await loc('.nv-transformation').waitFor({state:'detached'});
   }
   if(part==='opening'&&m.index>2)assert.equal(await p.locator('.nv-pt.show[data-character=yeoni_pig]').count(),0);
   if(shots[m.index])await shot(shots[m.index]);
   if(await loc('[data-nv=inspect]').isVisible())await nv('inspect');
   else if(part==='opening'&&m.index===27){await Promise.all([p.waitForURL('**/*story=arrival'),tap(box)]);return}
   else await tap(box);
  }
  throw Error('진행 불가 '+part);
 };
 try{
  await p.goto(title);await loc('[data-op=new]').waitFor();
  await p.evaluate(()=>localStorage.setItem('yeoni-atelier.save.v1','keep-normal'));
  await op('new');await loc(box).waitFor();
  await p.waitForFunction(()=>document.querySelector('.postcard .nv-pt.l')?.classList.contains('show'));
  await p.waitForTimeout(950);await shot('opening');
  const fit=await p.evaluate(()=>[...document.querySelectorAll('.nv-tools button,.nv-box')].every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&r.height>=44}));
  assert.ok(fit);
  await nv('speed');await nv('speed');await tap(box);await tap(box);
  assert.equal((await mark()).index,2);
  const change=loc('.nv-transformation');
  await change.waitFor();
  assert.match(await change.innerText(),/루나/);
  if(full){await shot('lotus');await p.waitForTimeout(580);await shot('petals');await p.waitForTimeout(470);await shot('embrace')}
  await change.waitFor({state:'detached'});
  await p.waitForSelector('.nv-pt.r[data-character=yeoni]');
  await nv('log');await loc('.nv-log-list p').first().waitFor();await tap('.nv-log button');
  if(width===390||width===844){
   await p.reload();await op('continue');await loc(box).waitFor();assert.equal((await mark()).index,2);
   await change.waitFor({state:'detached'});
   await nv('end');await tap('dialog[open] button');assert.equal((await mark()).index,2);
  }
  if(!full){
   await nv('end');await tap('dialog[open] button:last-child');
   await p.waitForURL('**/*story=arrival');await p.waitForFunction(()=>window.__yeoni?.state?.ledger.story.prologue);
   assert.equal((await mark()).part,'cafe');
   assert.equal(await p.evaluate(()=>localStorage.getItem('yeoni-atelier.save.v1')),'keep-normal');
   console.log(width,height,'건너뛰기·도착 OK');return;
  }
  await read('opening',{9:'ledger',14:'contract',25:'moon'});
  await p.waitForURL('**/*story=arrival');await p.locator('#boot-screen').waitFor({state:'hidden'});
  await nv('end');await p.waitForTimeout(550);await shot('first-cafe');
  const guides=async()=>{for(let n=0;n<14;n++){await p.waitForTimeout(180);if(!await loc('[data-action="guide.next"]').isVisible())break;await action('guide.next')}};
  await guides();await action('shift.start');await guides();await shot('first-order');
  await tap('.visit-order [data-action="order.quick"]');await guides();await shot('cooking');await action('craft.mix');await action('craft.heat');await p.waitForTimeout(1300);
  if(await loc('[data-action="craft.cancel"]').isVisible())await action('craft.cancel');
  await p.evaluate(()=>{window.__yeoni.ui.speed=3});
  await p.waitForFunction(()=>window.__yeoni.state.tray.some(Boolean));
  await p.evaluate(()=>{window.__yeoni.ui.speed=1});
  await shot('pickup');await action('serve');await shot('serve');
  await p.evaluate(()=>{window.__yeoni.ui.speed=10});
  await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).paid,bookmarkKey);
  await shot('promise');
  await p.evaluate(()=>{window.__yeoni.ui.speed=60});
  await loc('[data-action="settlement.close"]').waitFor({timeout:65000});await shot('settled');await action('settlement.close');
  await loc(box).waitFor();await read('night',{5:'calendar',6:'anomaly',8:'letter',11:'ink',12:'promise-night'});
  await shot('departure');await tap('.departure button:last-child');await loc('[data-op=prep]').waitFor();
  assert.equal((await mark()).part,'journey');
  await shot('destination');await op('prep');await op('deploy');
  await p.waitForURL('**/*stage=garden');await shot('field-arrival');await nv('end');await loc('#board').waitFor();await shot('first-battle');
  await p.context().storageState({path:dir+'/arrival.json'});
  console.log('첫 주문·결산·편지·출전 OK');
 }catch(e){await shot('letter-error');await dump();throw e}finally{await p.close()}
}
try{
 if(process.argv.includes('--sizes')){while(sizes.length)await Promise.all(sizes.splice(0,2).map(s=>play(s,false)))}
 else await play(sizes[0],true);
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
