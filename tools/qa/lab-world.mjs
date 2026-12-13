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
try{
 const p=await browser.newPage({viewport:{width:360,height:740},hasTouch:true,isMobile:true,reducedMotion:'reduce'});watch(p);
 const tap=sel=>p.locator(sel).first().tap({timeout:8000});
 const op=k=>tap('[data-op="'+k+'"]');
 const lab=origin+'/lab.html?dev=1';
 const go=async k=>{await p.goto(lab+'&stage='+k);await tap('[data-nv="end"]')};
 const key='yeoni-atelier.dev-lab.v3.';
 const current=k=>p.evaluate(k=>JSON.parse(localStorage.getItem(k))?.current,key+k);
 try{
 await p.goto(lab+'&stage=world');
 await p.locator('#go').waitFor({timeout:12000});await shot(p,'world');
 await tap('[data-place=hunt]');await shot(p,'world-hunt');
 await tap('#go');await tap('[data-nv="end"]');await shot(p,'hunt-event');
 const rect=await p.locator('#board').boundingBox();
 await p.touchscreen.tap(rect.x+rect.width*1.5/7,rect.y+rect.height*2.5/9);
 await shot(p,'enemy');await op('cancel');
 await op('unit:yun');await op('stay');await op('skills');await shot(p,'technique');await op('cancel');await op('cancel');await op('cancel');
 await tap('[aria-label="원정 지도"]');await tap('#social');await shot(p,'bonds');
 for(let i=1;i<=2;i++){
  await tap('[data-pair="0"]');await p.waitForTimeout(500);await shot(p,'two');
  await tap('[data-nv="end"]');await tap('[data-nv="choice"]');
  await p.locator('#novel').waitFor({state:'hidden'});
  assert.match(await p.locator('#info').innerText(),new RegExp('Lv.'+i));
  if(i===1)await tap('#social');
 }
 await p.setViewportSize({width:1366,height:768});await shot(p,'continent');
 await p.setViewportSize({width:390,height:844});
 await go('eclipse');
 await op('menu');await p.locator('[data-pref=reduce]').uncheck();await op('close');
 await op('end');await op('do:end');await p.locator('[data-op=skip]').waitFor({state:'detached',timeout:9000});
 assert.equal((await current('eclipse')).prep.bonds['neo.yeoni'],2);
 await op('rewind');await op('do:rewind');await p.locator('[data-op=skip]').waitFor({state:'detached'});await p.reload();await p.locator('[data-op=end]').waitFor();
 await shot(p,'rewind');assert.match(await p.locator('#time').innerText(),/4/);
 await go('garden');await op('unit:yeoni');
 const b=await p.locator('#board').boundingBox();await p.touchscreen.tap(b.x+b.width/2,b.y+b.height*5.5/9);
 await op('act:attack');await shot(p,'duel');await op('confirm');await op('unit:neo');
 await p.touchscreen.tap(b.x+b.width/2,b.y+b.height*.5);
 await op('skills');await op('act:cut');await op('confirm');await shot(p,'banter');
 assert.deepEqual(errors,[]);console.log('지도, 사냥터, 대화, 인연 2, 파동, 되감기 복원 통과');
 }catch(e){console.log(errors,(await p.locator('body').innerText()).slice(-400));await shot(p,'failed-world');throw e}
}finally{await browser.close()}
