import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const dir=process.env.ATELIER_QA_DIR||'tmp/battle04',origin=process.env.ATELIER_ORIGIN||'http://127.0.0.1:5281';
await mkdir(dir,{recursive:true});
const failures=[],measurements=[];
try{for(const stage of ['garden','road02','river','hunt','eclipse']){
 const width=stage==='garden'?1920:1366,height=stage==='garden'?1080:768;
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<1000});
 p.setDefaultTimeout(14000);
 p.on('pageerror',e=>failures.push([width,e.message]));
 p.on('response',r=>{if(r.status()>=400)console.warn(r.url())});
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
  await p.goto(origin+'/lab.html?dev=1&stage='+stage);
  await p.locator('[data-nv=end]').click();

  const snap=key=>p.screenshot({path:dir+'/'+stage+'-'+key+'.png',scale:'css'});
  await p.waitForSelector('#turn');await p.waitForTimeout(350);await snap('battle');
  const after=async()=>{await p.locator('[data-op=skip]').waitFor({state:'hidden',timeout:50000});await p.waitForTimeout(450)};
  const state=()=>p.evaluate(async id=>(await import('/src/rpg/save4.js')).current(id).operation,stage);
  await p.waitForTimeout(1400);await snap('ready');
  console.log(stage,await p.evaluate(()=>performance.getEntriesByType('resource').filter(r=>r.name.includes('/operations/')&&r.name.endsWith('png')).map(r=>[r.name,r.decodedBodySize])));
  if(stage==='garden'){
   await tap('briefing');await snap('help');await tap('close');
   for(let i=0;i<2;i++){
    await tap('end');await tap('do:end');
    if(i===0){await p.locator('.exchange').first().waitFor({timeout:35000});await snap('dialogue')}
    await after();await snap('round'+(i+2));
   }
   assert.equal((await state()).waves[0].status,'joined');
  }
  if(stage==='road02'){
   await tap('unit:neo');
   const target=await p.evaluate(async()=>{
    const {cam,center}=await import('/src/rpg/paint.js');
    const [x,y]=center('H11'),rect=document.querySelector('#board').getBoundingClientRect();
    return [rect.x+cam.left+x*cam.size/100,rect.y+cam.top+y*cam.size/100];
   });
   await p.mouse.move(...target);await p.locator('#cellInfo em').waitFor();await snap('probe');
   await tile('H11');await snap('choice');await tap('act:scout');await tap('confirm');
   await after();assert.equal((await state()).trap,'cleared');await snap('scout');
   await tap('rewind');await tap('do:rewind');await after();assert.equal((await state()).trap,'hidden');
   await tap('unit:neo');await tile('H11');await tap('act:wait');await tap('confirm');await after();
   assert.equal((await state()).trap,'sprung');await p.reload();await p.waitForSelector('#turn');await p.waitForTimeout(850);
   assert.equal((await state()).trap,'sprung');await snap('trap');
  }
  console.log(stage,await p.locator('#clock').innerText());
 }catch(e){console.error(stage,e.message.slice(0,300));failures.push(stage);await p.screenshot({path:dir+'/'+stage+'-error.png'})}finally{await p.close()}
 }
 assert.deepEqual(failures,[]);
}finally{await browser.close()}
