import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const origin=process.env.ATELIER_PREVIEW, dir=process.env.ATELIER_QA_DIR||'tmp/lab';
await mkdir(dir,{recursive:true});
const errors=[];
function watch(p){p.setDefaultTimeout(20000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,120))});}
const shot=(p,name)=>p.screenshot({path:dir+'/'+name+'.png',scale:'css'});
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
 await click('prep');await save('prep');
 const label=()=>p.locator('.deploy-rules small').innerText();
 assert.match(await label(),/18 × 20/);
 await click('front');assert.match(await label(),/12 × 16/);
 await click('front');assert.match(await label(),/18 × 20/);
 await click('slot:1');await click('swap:yun');await click('swap:yeoni');await click('diff:2');await save('hard');if(width!==1366)await click('diff:0');
 await click('deploy');await p.locator('[data-nv=end]').click();
 const skip=p.locator('.skip-letter[open]');
 if(await skip.isVisible())await skip.getByRole('button',{name:'건너뛰기',exact:true}).click();
 await p.locator('#novel').waitFor({state:'hidden'});await save('field');

 const state=()=>p.evaluate(async()=> (await import('/src/rpg/save4.js')).current('garden'));
 const s=await state();
 assert.equal(s.width,18);
 assert.equal(s.operation.turns,6);
 console.log(width,s.width,s.height,s.difficulty,Object.values(s.units).filter(u=>u.enemy).length);
 await p.locator('[data-op^="unit:"]').first().click();await save('move');
 if(width===1366){
  await click('cancel');
  for(let i=0;i<3;i++){
   await click('end');await click('do:end');
   await p.waitForTimeout(350);
   await p.locator('[data-op=skip]').waitFor({state:'hidden',timeout:60000});
   await save('wave'+(i+2));
   const after=await state();console.log('turn',after.round,after.result,after.operation.waves.map(w=>w.status));
   if(after.result)break;
  }
  const last=await state();assert.ok(last.operation.waves.some(w=>w.status==='joined'));
  await p.reload();await p.waitForTimeout(1300);
  const again=await state();assert.equal(again.width,18);assert.equal(again.round,last.round);
 }
 await p.close();
}
assert.deepEqual(errors,[]);
}finally{await browser.close()}
