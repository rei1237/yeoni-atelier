import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const dir=process.env.ATELIER_QA_DIR||'tmp/prep-day',before=process.argv.includes('--before');
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const errors=[];
try{
 const p=await browser.newPage({viewport:{width:1366,height:768},hasTouch:true});
 p.setDefaultTimeout(8000);
 p.on('pageerror',e=>errors.push(e.message));
 const op=id=>p.locator('[data-op="'+id+'"]').first();
 const tap=id=>op(id).tap();
 await p.goto('http://127.0.0.1:5281/lab.html?dev=1&stage=title');
 await tap('map');await tap('prep');await op('deploy').waitFor();
 await p.evaluate(()=>document.fonts.ready);
 for(const [width,height] of [[1366,768],[390,844],[844,390],[320,568],[360,740],[430,932],[768,1024],[1920,1080]]){
  await p.setViewportSize({width,height});
  const shot=async id=>{
   await p.waitForTimeout(380);
   await p.screenshot({path:dir+'/'+(before?'before':'after')+'-'+width+'-'+id+'.png'});
  };
  await shot('lineup');
  const measure=await p.evaluate(()=>[...document.querySelectorAll('.roster,.lineup,.deployment,.positions,.swaps,.formation,header,nav,footer')].map(x=>[x.className||x.tagName,x.scrollWidth-x.clientWidth,x.scrollHeight-x.clientHeight]));
  console.log(width,JSON.stringify(measure.filter(x=>x[1]>1||x[2]>1)));
  if(before)continue;
  assert.ok(measure.every(o=>o[1]<=1));
  const small=await p.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>b.offsetWidth&&(b.offsetHeight<44||b.offsetWidth<44)).map(b=>b.dataset.op));
  assert.deepEqual(small,[]);
 }
 if(!before){
  for(const [width,height] of [[390,844],[844,390],[1366,768],[320,568]]){
   await p.setViewportSize({width,height});
   await tap('slot:1');await tap('swap:yun');assert.match(await op('slot:1').innerText(),/윤달/);
   await tap('swap:yeoni');assert.match(await op('slot:1').innerText(),/연이/);
   await tap('diff:2');await tap('diff:0');
   const spot=p.locator('.positions button').last();
   await spot.tap();
   assert.match(await spot.innerText(),/연이/);
   assert.equal(await spot.getAttribute('aria-pressed'),'true');
   for(const id of ['detail','survey','lineup']){
    await tap('tab:'+id);await p.waitForTimeout(340);
    assert.ok(await p.locator('.roster').evaluate(r=>r.scrollWidth<=r.clientWidth+1));
    await p.screenshot({path:dir+'/changed-'+width+'-'+id+'.png'});
   }
  }
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
