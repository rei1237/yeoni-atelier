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

  const snap=key=>p.screenshot({path:dir+'/'+width+'-'+key+'.png',scale:'css'});
  await p.waitForSelector('#turn');await p.waitForTimeout(350);await snap('battle');
  await tile('D9');assert.match(await p.locator('#hint').innerText(),/조준/);await snap('inspect');
  await tap('cancel');await tap('unit:neo');await p.waitForTimeout(130);await snap('select');
  await tile('D10');await tap('act:attack');await tile('D9');
  await p.waitForTimeout(330);await snap('choices');
  for(const [id,n] of [['attack',7],['smash',6],['aim',9]]){
   await tap('strike:'+id);assert.equal(await p.locator('.forecast-medallion b').innerText(),String(n));
  }
  await snap('aim');await tap('confirm');await p.waitForTimeout(800);await snap('hit');
  await p.waitForSelector('[data-op=skip]',{state:'hidden'});await p.reload();await p.waitForSelector('#turn');
  const got=await p.evaluate(async()=>{const {current}=await import('/src/rpg/save4.js');const s=current('garden');return [s.units.left.hp,s.units.left.name,s.commandLog[0].action]});
  assert.deepEqual(got,[0,'청토끼 날쌘발','aim']);console.log(width,got);
 }catch(e){console.error(width,e.message.slice(0,320));failures.push(width);await p.screenshot({path:dir+'/'+width+'-error.png'})}finally{await p.close()}
}
try{
 for(const [w,h] of [[390,844],[844,390],[1366,768],[320,568]])await check(w,h);
 assert.deepEqual(failures,[]);
}finally{await browser.close()}
