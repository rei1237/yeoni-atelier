import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {replay} from '../../src/rpg/battle.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const dir=process.env.ATELIER_QA_DIR||'tmp/battle04',errors=[];
await mkdir(dir,{recursive:true});
try{
 const p=await browser.newPage({viewport:{width:1366,height:768},hasTouch:true});
 p.setDefaultTimeout(20000);p.on('pageerror',e=>errors.push(e.message));
 const op=id=>p.locator('[data-op="'+id+'"]:visible').first().tap();
 const idle=()=>p.locator('[data-op=skip]').waitFor({state:'hidden'});
 const shot=name=>p.screenshot({path:dir+'/'+name+'.png',scale:'css'});
 const end=async()=>{await op('end');await op('do:end')};
 await p.goto('http://127.0.0.1:5281/lab.html?dev=1&stage=eclipse');
 await p.locator('[data-nv=end]').tap();await op('menu');
 await p.locator('[data-pref=stillCamera]').check();await op('close');
 await op('unit:neo');
 const [x,y]=await p.evaluate(async()=>{
  const {center,cam}=await import('/src/rpg/paint.js');
  const r=document.getElementById('board').getBoundingClientRect(),[x,y]=center('I13');
  return [r.left+cam.left+x*cam.size/100,r.top+cam.top+y*cam.size/100];
 });
 await p.touchscreen.tap(x,y);await op('act:wait');await op('confirm');await idle();
 await end();await idle();
 const sample=p.evaluate(async()=>{
  const readings=[],t=performance.now();
  await new Promise(resolve=>{
   function frame(now){
    if(now>=t)readings.push(now);
    if(now-t<3000)requestAnimationFrame(frame);else resolve();
   }
   requestAnimationFrame(frame);
  });
  const delta=readings.slice(1).map((value,k)=>value-readings[k]).sort((a,b)=>a-b);
  const bytes=(await import('/src/rpg/motion.js')).motionBytes();
  return {frames:readings.length,elapsed:readings.at(-1)-readings[0],p50:delta[Math.floor(delta.length*.5)],p95:delta[Math.floor(delta.length*.95)],bytes};
 });
 await end();
 await p.locator('#hint').filter({hasText:'수풀 회피'}).waitFor();await p.waitForTimeout(550);await shot('evasion');
 await p.locator('#hint').filter({hasText:'−'}).waitFor();await p.waitForTimeout(90);await shot('hurt');
 await idle();
 await op('menu');assert.ok(await p.locator('[data-pref=stillCamera]').isChecked());
 assert.match(await p.locator('#modal').innerText(),/I13 · 수풀 회피/);
 const state=replay(await p.evaluate(()=>JSON.parse(localStorage.getItem('yeoni-atelier.dev-expedition.v4')).run));
 assert.equal(state.round,3);
 const history=state.history.at(-1).events;
 assert.ok(history.some(e=>e.kind==='miss'&&e.p==='I13'&&e.dodge));
 assert.ok(history.some(e=>e.kind==='hit'&&e.target==='neo'&&e.amount===2));
 assert.deepEqual(errors,[]);
 const timings=await sample;
 await writeFile(dir+'/evasion.json',JSON.stringify(timings,null,2));
 console.log('흑월 2턴 수풀 회피와 후속 피격, 흔들림 감소',timings);
}finally{await browser.close()}
