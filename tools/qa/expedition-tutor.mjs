import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const dir=process.env.ATELIER_QA_DIR||'tmp/battle04',origin=process.env.ATELIER_ORIGIN||'http://127.0.0.1:5281';
await mkdir(dir,{recursive:true});
const failures=[],measurements=[];
async function check(width,height){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<1000});
 p.setDefaultTimeout(14000);
 p.on('pageerror',e=>failures.push([width,e.message]));
 const tap=op=>p.locator('[data-op="'+op+'"]').first().tap();
 const snap=async name=>{
  await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(290);
  await p.screenshot({path:dir+'/'+width+'-'+name+'.png',scale:'css'});
  const issues=await p.evaluate(()=>[...document.querySelectorAll('#lab button')].filter(b=>{
   const r=b.getBoundingClientRect();
   return r.width>0&&(r.x<-.5||r.y<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||r.height<43.9)
  }).map(b=>[b.dataset.op,b.getBoundingClientRect().toJSON()]));
  assert.deepEqual(issues,[],width+' '+name+' '+JSON.stringify(issues));
  const hud=await p.evaluate(()=>{
   const box=id=>document.getElementById(id).getBoundingClientRect();
   return {board:box('board').bottom,top:box('wings').top,coach:box('coach').top,
    captain:document.querySelector('#party .captain .face')?.naturalWidth,
    ink:getComputedStyle(document.getElementById('coach')).color,
    damage:document.querySelector('.forecast-medallion')?.innerText};
  });
  assert.ok(hud.coach>=hud.board-.5,JSON.stringify(hud));
  assert.notEqual(hud.ink,'rgb(255, 248, 230)');
  if(name==='predict'){
   assert.ok(hud.top>=hud.board-.5,JSON.stringify(hud));
   assert.match(hud.damage,/피해\s*7/);
  }else if(name==='move')assert.ok(hud.captain>0);
 };
 const guide=async step=>p.locator('#coach[data-step="'+step+'"]:visible').waitFor();
 const tile=async cell=>{
  const pt=await p.evaluate(async cell=>{
   const {cam,center}=await import('/src/rpg/paint.js');
   const [x,y]=center(cell),board=document.getElementById('board'),box=board.getBoundingClientRect();
   const a=Math.round(box.x+cam.left+x*cam.size/100),b=Math.round(box.y+cam.top+y*cam.size/100);
   return {a,b,clear:document.elementFromPoint(a,b)===board};
  },cell);
  assert.ok(pt.clear,width+' '+cell+' 가림 '+JSON.stringify(pt));
  await p.touchscreen.tap(pt.a,pt.b);
 };
 try{
  await p.goto(origin+'/lab.html?dev=1&stage=garden');
  await p.locator('[data-nv=end]').click();
  await guide('select');await snap('start');
  const memory=()=>p.evaluate(async()=>(await import('/src/rpg/motion.js')).motionBytes());
  const cold=await memory();
  if(width===1366){
   const box=await p.locator('#board').boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
   await p.mouse.move(x,y);await p.mouse.down();await p.waitForTimeout(620);await p.mouse.up();
   await p.locator('#modal[open]').waitFor();await tap('close');await guide('select');
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+80,y+80);await p.mouse.up();
   await guide('select');await tap('center');
   await p.locator('#board').focus();await p.keyboard.press('Space');await guide('move');
   await p.keyboard.press('a');await p.keyboard.press('w');await p.keyboard.press('w');
   await p.keyboard.press('Enter');await guide('act');await p.keyboard.press('Escape');await guide('move');
   await p.keyboard.press('Escape');await guide('select');
  }
  await tap('unit:neo');await guide('move');await snap('move');
  if(width===390){
   await tile('F9');
   assert.match(await p.locator('#coach').innerText(),/멈출 수 없다/);
  }
  await tile('D10');await guide('act');await snap('route');
  if(width===390){
   await tap('skills');await guide('skill');
   assert.equal(await p.locator('#opts .next-step').getAttribute('data-op'),'cancel');
   await tap('cancel');await guide('act');
   await tap('unit:yeoni');await guide('move');await tile('F10');
   await tap('skills');await tap('act:bind');await guide('aim');
   assert.match(await p.locator('#coach').innerText(),/묶을 적/);await snap('bind');
   await tap('cancel');await guide('skill');await tap('cancel');
   await tap('unit:neo');await guide('move');await tile('D10');await guide('act');
  }
  await tap('cancel');await guide('move');await tile('D10');await guide('act');
  await tap('act:attack');await guide('aim');await snap('aim');
  await tap('cancel');await guide('act');await tap('act:attack');await guide('aim');
  await tile('D9');await guide('confirm');await snap('predict');
  await tap('cancel');await guide('act');await tap('act:attack');await p.locator('[data-op^="choice:"]').first().tap();
  await tap('confirm');await guide('select');
  const warm=await memory();assert.ok(warm<12*1024*1024);
  measurements.push({width,height,cold,warm});
  await tap('dismiss');await p.reload();await p.locator('#turn').filter({hasText:'턴'}).waitFor();
  assert.equal(await p.locator('#coach').isVisible(),false);
  await tap('guide');await tap('teach');await guide('select');
  if(width===390){
   await p.setViewportSize({width:844,height:390});await p.waitForTimeout(230);await snap('turn');
   await tap('rewind');await tap('do:rewind');await guide('select');
  }
  console.log(width,height,cold,warm);
 }finally{await p.close()}
}
try{
 const sizes=[[390,844],[320,568],[844,390],[1366,768],[360,740],[430,932],[768,1024],[1920,1080]];
 while(sizes.length)await Promise.all(sizes.splice(0,2).map(size=>check(...size)));
 assert.deepEqual(failures,[]);
}finally{
 await writeFile(dir+'/battle.json',JSON.stringify({measurements,failures},null,2));
 await browser.close();
}
