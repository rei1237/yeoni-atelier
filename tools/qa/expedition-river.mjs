import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const origin='http://127.0.0.1:5281', dir=process.env.ATELIER_QA_DIR||'tmp/lab';
await mkdir(dir,{recursive:true});
const errors=[];
function watch(p){p.setDefaultTimeout(4000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,120))});}
const shot=(p,name)=>p.screenshot({path:dir+'/'+name+'.png',scale:'css'});

// 연화 나루에서 같은 출발점으로 수문 개방과 덩굴길의 가치를 따로 확인한다.
try{
 const p=await browser.newPage({viewport:{width:1366,height:768}});watch(p);
 p.on('pageerror',e=>console.log(e.stack?.slice(0,250)));
 const click=id=>p.locator('[data-op="'+id+'"]').first().click();
 await p.goto(origin+'/lab.html?dev=1&stage=river');
 await p.locator('[data-nv=end]').click();
 const state=()=>p.evaluate(async()=>{
  const {replay}=await import('./src/rpg/battle.js');
  return replay(JSON.parse(localStorage.getItem('yeoni-atelier.dev-expedition.v4')).run);
 });
 async function tile(id){
  const [x,y]=await p.evaluate(async id=>{
   const {cam,center}=await import('./src/rpg/paint.js');
   const [x,y]=center(id),r=document.querySelector('#board').getBoundingClientRect();
   return [r.left+cam.left+x*cam.size/100,r.top+cam.top+y*cam.size/100];
  },id);
  await p.mouse.click(x,y);
 }
 const idle=()=>p.waitForFunction(()=>!document.querySelector('[data-op="skip"]'),null,{timeout:20000});
 await click('unit:luna');await tile('J11');await click('act:wait');await click('confirm');await idle();
 let s=await state();assert.equal(s.boardChanges.gate,true);assert.equal(s.result,null);
 await click('rewind');await click('do:rewind');await idle();s=await state();assert.equal(s.boardChanges.gate,false);
 await click('unit:yeoni');await tile('F11');await click('skills');await click('act:bridge');await click('confirm');await idle();
 s=await state();assert.equal(s.boardChanges.bridge,true);assert.equal(s.result,null);
 await click('center');await click('out');await click('out');await shot(p,'bridge');
 await click('end');await click('do:end');await idle();
 assert.equal((await state()).round,2);
 await click('menu');await click('quit');await click('do:quit');await idle();assert.equal((await state()).result,'quit');
 await p.goto(origin+'/lab.html?dev=1&stage=eclipse');await p.waitForSelector('.nv-box');await p.waitForTimeout(1400);await shot(p,'eclipse');
 await p.locator('[data-nv=end]').click();await click('out');await click('out');await shot(p,'boss');
 await click('end');await click('do:end');await idle();assert.equal((await state()).round,2);
 assert.deepEqual(errors,[]);console.log('river key / rewind / bridge / enemy / retreat / boss phase 2 ok');
}finally{await browser.close()}
