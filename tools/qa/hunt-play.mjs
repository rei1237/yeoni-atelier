import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {ENEMIES} from '../../src/data/hunt-kit.js';
import {clipsFor,stride,columns} from '../../src/render/moon-layout.js';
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
 const mobile=name==='portrait'||name==='landscape';
 const viewport=mobile?(name==='portrait'?{width:390,height:844}:{width:844,height:390}):{width:1440,height:900};
 const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile});p.setDefaultTimeout(15000);
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 const tap=async q=>{await p.locator(q+':visible').first().click();await p.waitForTimeout(550)};
 const act=(id)=>tap('[data-action="'+id+'"]');
 const shot=async s=>p.screenshot({path:dir+'/'+(mobile?name:'normal')+'-'+s+'.png'});
 async function skip(){
  for(let i=0;i<6;i++){
   const dismiss=p.locator('[data-action="guide.close"]:visible,#novel [data-nv=end]:visible').first();
   if(!await dismiss.count())break;
   await dismiss.click();await p.waitForTimeout(550);
  }
 }
 try{
  // 실제 캔버스에 출력된 셀만 센다. 엔진과 저장은 읽거나 바꾸지 않는다.
  await p.addInitScript(layout=>{
   const draw=CanvasRenderingContext2D.prototype.drawImage;
   window.moonFrames={};
   CanvasRenderingContext2D.prototype.drawImage=function(...args){
    const result=draw.apply(this,args),[img,x,y,w]=args;
    if(img?.src?.includes('/art/moon-motion/')){
     const id=img.src.split('/').pop().split('.')[0],[size,clips,cols]=layout[id];
     const i=cols*y/w+x/w,k=i%size;
     if(id==='neo_cat')window.cell=w;
     const action=Object.keys(clips).find(a=>k>=clips[a][0]&&k<clips[a][0]+clips[a][1]);
     const key=id+' '+action;
     (window.moonFrames[key]??={})[i]=true;
     if(action==='fall'&&(id==='neo_cat'||id.startsWith('boss_')))window.lastFall=id;
    }
    return result;
   };
  },Object.fromEntries(['neo_cat',...Object.keys(ENEMIES)].map(id=>[id,[stride(id),clipsFor(id),columns(id)]])));
  await p.goto(origin+'/');await p.waitForSelector('[data-action="game.new"]');
  await p.evaluate(([key,raw])=>{if(localStorage.getItem(key))throw Error('저장 존재');localStorage.setItem(key,raw)},[SAVE_KEYS.normal,seed]);
  await p.reload();await act('game.continue');await p.waitForTimeout(1500);await skip();
  if(await p.locator('[data-action="settlement.close"]:visible').count()){await act('settlement.close');await skip();await p.waitForTimeout(800)}
  await shot("arrival");
  for(let i=0;i<4&&!await p.locator('[data-action="hunt.depart"]:visible,.hh-menu .primary:visible').count();i++){
   await skip();
   const close=p.locator('#sheet button.close:visible,[data-action="sheet.close"].ghost:visible').first();
   if(!await close.count())break;await close.click();await p.waitForTimeout(500);
  }
  if(!await p.locator('[data-action="hunt.depart"]:visible').count()){
   if(!await p.locator('.hh-menu .primary:visible').count()){
    if(await p.locator('[data-action="world.close"]:visible').count())await act('world.close');
    await skip();await tap('[data-sheet=hunt]');
   }
   await skip();await tap('.hh-menu .primary');await skip();
  }
  await shot('before');
  const train=p.locator('[data-action="hunt.train"]:enabled:not([aria-disabled=true])');
  if(name==='first'||name==='close'){
   for(let i=0;i<4&&await train.count();i++)await act('hunt.train');await shot('trained');
   const soup='[data-action="armory.buy"][data-id="tonic"]:enabled:not([aria-disabled=true])';
   for(let i=0;i<3&&await p.locator(soup).count();i++)await tap(soup);await shot('packed');
  }
  const stage=JSON.parse(seed).hunter.maxStage;
  const max=p.locator('[data-action="hunt.stage"][data-depth="'+stage+'"]');
  if(await max.count())await max.click();
  await p.locator('[data-action="hunt.depart"][data-depth="'+stage+'"]').waitFor();
  await act('hunt.depart');await skip();await shot('live');
  // 모바일은 첫 정산 저장으로 안내 직후 출발해 두 방향과 실제 장면 음악을 본다.
  if(mobile){
   await p.keyboard.down('ArrowRight');await p.waitForTimeout(1900);await p.keyboard.up('ArrowRight');
   await p.waitForFunction(async()=>(await import('/src/audio/score.js?cafe')).scoreStatus().source==='dest1nova-38');
   await shot('walk');
   await p.keyboard.down('ArrowUp');await p.waitForTimeout(2200);await p.keyboard.up('ArrowUp');
   await shot('turn');
   assert.equal(await p.evaluate(()=>window.cell),144);
   await p.waitForFunction(()=>Object.keys(window.moonFrames).some(k=>k.endsWith(' fall')));
   await p.waitForTimeout(480);await shot('battle');
   console.log(name,await p.evaluate(async()=>(await import('/src/audio/score.js?cafe')).scoreStatus().source));
   await act('hunt.retreat');
  }
  let fall=false,moving='',soups=0,last=0,rest=false;
  const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),SAVE_KEYS.normal);
  const start=Date.now();
  while(Date.now()-start<510000){
   if(!fall&&await p.evaluate(()=>window.lastFall)){fall=true;await p.waitForTimeout(215);await shot('fall')}
   const info=await p.evaluate(()=>[...document.querySelectorAll('button[data-action]')].filter(e=>e.offsetWidth&&!e.disabled&&e.getAttribute('aria-disabled')!=='true'&&!e.closest('[inert],[hidden]')).map(e=>e.dataset.action==='hunt.supply'?e.dataset.recover:e.dataset.sheet==='trail'?'fork':e.dataset.action));
   if(info.includes('guide.close')){await skip();continue}
   if(info.includes('hunt.trail')){await shot('choice');await tap('[data-action="hunt.trail"][data-choice="rest"]');rest=true;continue}
   if(info.includes('hunt.finish')){await shot('down');await act('hunt.finish');break}
   if(info.includes('hunt.chest')){await act('hunt.chest');continue}
   if(info.includes('hunt.pick')){
    const cards=p.locator('[data-action="hunt.pick"]:visible');
    const main=cards.filter({hasText:/성광|별자리 궤도/});
    await (await main.count()?main:cards).first().click();
    await p.waitForTimeout(350);continue
   }
   if(info.includes('hunt.next')||await p.locator('#overlay [data-action="hunt.retreat"]:visible').count()){
    await shot('win');await tap('#overlay [data-action="hunt.retreat"]');await shot('result');await act('hunt.finish');break
   }
   if(info.includes('fork')&&!rest){
    const box=await p.locator('button[data-sheet="trail"]:visible').first().boundingBox({timeout:600}).catch(()=>null);
    if(box){
     await p.mouse.click(box.x+box.width/2,box.y+box.height/2);await p.waitForTimeout(260);await skip();
     if(await p.locator('[data-action="hunt.trail"]:visible').count()){
      await shot('choice');await tap('[data-action="hunt.trail"][data-choice="rest"]');rest=true;
     }
    }
   }
   if(name!=='down'&&info.includes('ready')&&soups<3){await p.keyboard.press('1');await p.waitForTimeout(500);soups++}
   const elapsed=Date.now()-start;
   // 큰 사각형으로 돌다가 첫 보스가 나타날 무렵 짧게 방향 전환한다.
   const turn=name==='close'&&elapsed>63000?860:1200;
   const key=['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'][Math.floor(elapsed/turn)%4];
   if(name!=='down'&&moving!==key){if(moving)await p.keyboard.up(moving);await p.keyboard.down(key);moving=key}
   if(elapsed-last>20000){last=elapsed;const s=await read();console.log(stage,s.mode,s.hunt?.stageMs,s.hunt?.hp,s.hunt?.kills,soups,rest);await shot('at-'+Math.floor(elapsed/1000))}
   await p.waitForTimeout(200);
  }
  if(moving)await p.keyboard.up(moving);
  await p.waitForTimeout(1100);const s=await read();console.log('result',stage,s.lastHunt?.status,s.lastHunt?.cleared,s.lastHunt?.kills,s.lastHunt?.elapsedMs,s.gold,s.moonstone);
  if(name==='first'||name==='close')assert.ok(s.ledger.rewards['training:neo:1']);
  const seen=await p.evaluate(()=>Object.fromEntries(Object.entries(window.moonFrames).map(([key,d])=>[key,Object.keys(d).length])));
  console.log(name,JSON.stringify(seen));
  assert.ok(seen['neo_cat attack']&&Object.keys(seen).some(k=>k.endsWith(' fall')));
  if(s.lastHunt?.status==='down')assert.ok(seen['neo_cat fall']);
  if(s.lastHunt?.cleared)assert.ok(Object.keys(seen).some(k=>k.startsWith('boss_')&&k.endsWith(' fall')));
  assert.equal(s.stats.huntsCompleted,JSON.parse(seed).stats.huntsCompleted+1);
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),SAVE_KEYS.dev),null);
 }catch(e){await shot(name+'-error');console.log(name,e.message.slice(0,280),(await p.locator('body').innerText()).slice(-350));errors.push(name)}
 await p.close();
}
assert.deepEqual(errors,[]);
}finally{await browser.close()}
