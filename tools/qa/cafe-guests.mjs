// 새 개발용 브라우저에서 첫 영업의 실제 캔버스와 주문 말풍선을 함께 검수한다.
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {statSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const before=process.argv.includes('--before');
const dir='tmp/cafe-guests/'+(before?'before':'after');
const originals=new Map();
if(before)for(const file of ['src/render/customer-pose.js','src/render/cafe-view.js','src/ui/table-ui.js','src/ui/cafe-talk.js','cafe-play.css']){
 originals.set(path.resolve(file),execFileSync('git',['show','f3bef72:'+file]));
}
await mkdir(dir,{recursive:true});
const origin='http://127.0.0.1:5281',errors=[];
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--disable-background-networking','--disable-sync','--mute-audio']});
try{
 const p=await browser.newPage({viewport:{width:1366,height:768},serviceWorkers:'block'});
 // 새 게임의 손님 추첨 시드만 같게 한다. 게임 시계는 프레임과 엔진 tick으로 진행한다.
 await p.clock.setFixedTime(new Date('2026-12-18T10:00:12+09:00'));
 await p.route('**/*',r=>{
  const u=new URL(r.request().url()),f=path.resolve('.','.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
  if(u.origin!==origin||!f.startsWith(process.cwd()+path.sep)||!statSync(f,{throwIfNoEntry:false})?.isFile())return r.fulfill({status:404});
  if(originals.has(f))return r.fulfill({body:originals.get(f),contentType:f.endsWith('.css')?'text/css':'text/javascript'});
  return r.fulfill({path:f});
 });
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 const loc=s=>p.locator(s).first(),action=s=>loc('[data-action="'+s+'"]:visible');
 async function proceed(target){
  for(let i=0;i<140;i++){
   await p.waitForTimeout(110);
   const dialog=loc('dialog.departure[open] button:first-of-type,dialog.skip-letter[open]:not(.departure) button:last-child');
   const guide=loc('[data-nv=end]:visible,[data-action="guide.next"]:visible,[data-action="rankup.close"]:visible');
   if(await dialog.isVisible())await dialog.click();
   else if(await guide.isVisible())await guide.click({timeout:900}).catch(()=>{});
   else if(await target.isVisible()&&await target.click({trial:true,timeout:360}).then(()=>true,()=>false))return;
  }
  throw Error('화면 전환 확인 '+target);
 }
 async function shot(scene){
  for(const [name,width,height] of [['phone',390,844],['desktop',1366,768]]){
   await p.setViewportSize({width,height});
   await p.waitForTimeout(420);
   await p.screenshot({path:dir+'/'+name+'-'+scene+'.png'});
   if(!before){
    const metrics=await p.evaluate(async()=>{
     const {occupiedChair,cafeActorFrame}=await import('./src/render/customer-pose.js');
     const {customerLook}=await import('./src/data/customer-looks.js');
     const {computeView,cellToPx,cafeBounds,wideCafeHall}=await import('./src/render/cafe-view.js');
     const {state,ui}=window.__yeoni;
     const badges=[...document.querySelectorAll('.table-badge')];
     const host=badges[0].offsetParent.getBoundingClientRect();
     const bounds=cafeBounds(state),panorama=!!ui.expeditionVisit||wideCafeHall(state,bounds,host.width,host.height);
     const v=computeView(host.width,host.height,{...ui.camera,...bounds,panorama});
     return Object.values(state.customers).filter(c=>occupiedChair(state,c)).map(c=>{
      const badge=badges.find(b=>+b.dataset.no===c.tableNo);
      const r=badge.getBoundingClientRect(),pill=badge.querySelector('.badge-pill').getBoundingClientRect();
      const {body}=cafeActorFrame(v,cellToPx(v,c.x,c.y),{look:customerLook(c),seated:true});
      return {no:c.tableNo,look:customerLook(c),width:r.width,height:r.height,dock:badge.dataset.dock,
       gap:Math.round(Math.max(body.y+host.top-pill.bottom,body.x+host.left-body.w/2-pill.right,pill.left-body.x-host.left-body.w/2))};
     });
    });
    console.log(scene,name,JSON.stringify(metrics));
    for(const m of metrics)assert.ok(m.width>=44&&m.height>=44&&m.gap>=4,JSON.stringify(m));
   }
  }
  console.log(scene,await p.evaluate(()=>Object.values(window.__yeoni.state.customers).map(c=>[c.look,c.state,c.x,c.y])));
 }
 await p.goto(origin+'/lab.html?dev=1&stage=title');
 await loc('[data-op=cafe]').click();await loc('.postcard .nv-box').waitFor();
 await loc('[data-nv=end]').click();await loc('dialog[open] button:last-child').click();
 await p.waitForURL('**/*story=arrival');await p.waitForFunction(()=>window.__yeoni?.state?.ledger.story.prologue);
 await proceed(action('shift.start'));await action('shift.start').click();
 await p.evaluate(()=>{window.__yeoni.ui.speed=2});await proceed(action('order.quick'));
 await p.evaluate(()=>{window.__yeoni.ui.speed=0});
 await shot('order');
 await action('order.quick').click();await proceed(action('craft.mix'));await action('craft.mix').click();await action('craft.heat').click();
 const advance=ms=>p.evaluate(async ms=>{const {tick}=await import('./src/game/engine.js');tick(window.__yeoni.state,ms)},ms);
 await advance(16000);await proceed(action('craft.serve'));await action('craft.serve').click();
 await p.waitForFunction(()=>window.__yeoni.state.mode==='shift'&&!window.__yeoni.state.paused);
 await advance(5500);await shot('served');
 await advance(46000);await shot('rush');
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
