// Playwright가 만드는 빈 임시 프로필에만 Chrome 기본 확대를 적용한다.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const dir=process.env.ATELIER_QA_DIR||'tmp/zoom',errors=[];
await mkdir(dir,{recursive:true});
const ctx=await chromium.launchPersistentContext('',{executablePath:process.env.CHROME_PATH,headless:true,viewport:null,args:['--window-size=1366,900']});
try{
 const settings=ctx.pages()[0];
 await settings.goto('chrome://settings/appearance');
 await settings.locator('select#zoomLevel').selectOption({label:'125%'});
 const p=await ctx.newPage();
 let delayed=0;
 await p.route(/\.webp(\?|$)/,async route=>{
  delayed++;await new Promise(resolve=>setTimeout(resolve,350));await route.continue();
 });
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>localStorage.setItem('yeoni-atelier.dev-expedition.score.v1.ost','0'));
 await p.goto((process.env.ATELIER_ORIGIN||'http://127.0.0.1:5281')+'/lab.html?dev=1&stage=garden');
 const op=name=>p.locator('[data-op="'+name+'"]').first().click();
 await p.locator('[data-nv=end]').click();
 await op('unit:neo');
 await p.evaluate(async()=>{
  const {cam,center}=await import('/src/rpg/paint.js');
  const [x,y]=center('D10'),b=document.getElementById('board'),r=b.getBoundingClientRect();
  window.tapPoint=[r.left+cam.left+x*cam.size/100,r.top+cam.top+y*cam.size/100];
 });
 await p.mouse.click(...await p.evaluate(()=>window.tapPoint));
 await op('act:attack');await p.locator('[data-op^="choice:"]').first().click();await op('confirm');
 await p.locator('#coach[data-step="select"]:visible').waitFor();
 await op('dismiss');
 const lead=p.locator('#party .captain');
 assert.match(await lead.innerText(),/연이/);

 const metrics=await p.evaluate(()=>[window.devicePixelRatio,innerWidth,innerHeight]);
 console.log(metrics,delayed);
 assert.ok(delayed>0);
 assert.equal(metrics[0],1.25);
 const capture=await ctx.newCDPSession(p);
 const shot=async id=>{
  await lead.locator('img').evaluate(img=>img.decode());
  const {data}=await capture.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
  await writeFile(dir+'/zoom-'+id+'.png',Buffer.from(data,'base64'));
  assert.ok(await lead.evaluate(el=>{
   const r=el.querySelector('img').getBoundingClientRect(),b=el.getBoundingClientRect();
   return r.bottom<=innerHeight+1&&r.top>=b.top-1&&r.bottom<=b.bottom+1&&r.left>=b.left-1&&r.right<=b.right+1;
  }));
 };
 await shot('auto');
 for(const id of ['yeoni','luna']){
  await op('unit:'+id);await shot(id);await op('cancel');
 }
 await shot('cancel');
 assert.deepEqual(errors,[]);
 console.log('Chrome 125% · 지연 로딩 · 자동 강조와 교대 OK');
}finally{await ctx.close()}
