import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const origin=process.env.ATELIER_PREVIEW||'http://127.0.0.1:5281', dir=process.env.ATELIER_QA_DIR||'tmp/lab';
await mkdir(dir,{recursive:true});
const errors=[];
function watch(p){p.setDefaultTimeout(4000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,120))});}
const shot=(p,name)=>p.screenshot({path:dir+'/'+name+'.png',scale:'css'});
import {trial} from '../expedition.mjs';
import {expedition,step} from '../../src/rpg/battle.js';
import {pos,xy} from '../../src/rpg/board.js';
const viewports=[[1366,768],[390,844],[844,390],[360,740],[1920,1080]];
try{
for(const [width,height] of viewports){
 const p=await browser.newPage({viewport:{width,height}});watch(p);
 p.on('pageerror',e=>console.log(e.stack?.slice(0,400)));
 p.on('dialog',async d=>{errors.push(d.message());console.log(d.message());await d.dismiss()});
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 const click=op=>p.locator('[data-op="'+op+'"]').first().click();
 const save=async label=>{await p.waitForTimeout(440);await p.evaluate(()=>document.fonts.ready);await shot(p,width+'-'+label)};
 await p.goto(origin+'/lab.html?dev=1&stage=title');
 await p.waitForSelector('[data-op="map"]');
 await save('title');await click('map');await save('world');
 await click('region:2');await click('region:0');
 await click('prep');await click('front');await save('prep');
 await click('slot:1');await click('swap:yun');await click('swap:yeoni');await click('diff:2');await click('diff:0');
 await click('deploy');await p.locator('[data-nv=end]').click();
 const skip=p.locator('.skip-letter[open]');
 if(await skip.isVisible())await skip.getByRole('button',{name:'건너뛰기',exact:true}).click();
 await p.locator('#novel').waitFor({state:'hidden'});await save('field');
 const field='garden',run=trial(field),log=run.commandLog;
 let s=expedition(field);
 const target=async point=>{
  const {x,y}=await p.evaluate(async point=>{
   const {cam,center}=await import('./src/rpg/paint.js');
   const [a,b]=center(point),r=document.querySelector('#board').getBoundingClientRect();
   return {x:r.x+cam.left+a/100*cam.size,y:r.y+cam.top+b/100*cam.size};
  },point);
  const box=await p.locator('#board').boundingBox();
  if(x<12||x>width-12||y<box.y+5||y>box.y+box.height-5)return;
  await p.mouse.click(x,y);
 };
 let seen=false;
 for(const c of log){
  if(c.type==='link'){await click('link');s=step(s,c).state;continue}
  await click('unit:'+c.id);
  const dest=c.path.at(-1)||pos(s.units[c.id]);
  console.log(width,c.revision,c.id,dest,c.action);
  await target(dest);
  if(!await p.locator('[data-op="act:attack"]').count()){
   await click('unit:'+c.id);
   const b=xy(dest);
   await p.locator('#board').focus();
   const key=async key=>p.keyboard.press(key);
   const cursor=await p.locator('#board').getAttribute('aria-label');
   const start=xy(cursor.split(' ')[0]);
   assert.deepEqual(start,xy(pos(s.units[c.id])));
   for(let j=0;j<Math.abs(start.x-b.x);j++)await key(start.x>b.x?'ArrowLeft':'ArrowRight');
   for(let j=0;j<Math.abs(start.y-b.y);j++)await key(start.y>b.y?'ArrowUp':'ArrowDown');
   assert.equal((await p.locator('#board').getAttribute('aria-label')).split(' ')[0],dest);
   await key('Enter');
  }
  if(!['attack','wait'].includes(c.action))await click('skills');
  await click('act:'+c.action);
  if(!await p.locator('[data-op="confirm"]').count()){
   const b=p.locator('[data-op^="choice:"]').filter({hasText:pos(s.units[c.target])});
   await b.first().click();
  }
  if(!seen&&c.action==='attack'){
   await save('duel');seen=true;
   if(width!==1366)break;
  }
  await click('confirm');
  if(width===1366&&c.revision===0)await p.waitForTimeout(1900);
  if(width===1366&&c.revision===2){
   await p.locator('#flash[data-hero=luna]').waitFor();
   assert.match(await p.locator('#flash').innerText(),/월광심판/);
   await p.waitForTimeout(300);await shot(p,'finisher');
   await p.waitForFunction(()=>!document.querySelector('#flash[data-hero]'));
   await p.waitForTimeout(520);
  }
  if(await p.locator('[data-op="skip"]').count())await click('skip').catch(()=>{});
  await p.waitForFunction(()=>!document.querySelector('[data-op="skip"]'));
  s=step(s,c).state;
 }
 if(width===1366){await save('win');assert.match(await p.locator('dialog').innerText(),/승리/)}
 console.log(width,'ok');await p.close();
}
assert.deepEqual(errors,[]);
}finally{await browser.close()}
