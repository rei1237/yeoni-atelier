// 별도 Chrome에서 게임 엔진과 카페 렌더러의 같은 시각을 기록한다.
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const dir=process.env.ATELIER_QA_DIR||'tmp/motion22/run';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
try{
 const p=await browser.newPage({viewport:{width:1366,height:768}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:5281/lab.html?dev=1&stage=title');
 const ids=await p.evaluate(async()=>{
  const {loadAssetImages}=await import('./src/render/assets.js');
  const {computeView,drawCafe,cellToPx}=await import('./src/render/cafe-view.js');
  const {trace,servers}=await import('./tools/qa/hall-return.mjs');
  const nodes=(await (await fetch('assets/manifest.json')).json()).ready;
  await loadAssetImages('assets/manifest.json',{keys:nodes.filter(k=>/^(actors|icons|service|tiles|objects)\//.test(k))});
  const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  window.capture=(key,mobile=false)=>{
   const w=mobile?390:1366,h=mobile?844:768,v=computeView(w,h,{panorama:!mobile}),scene=make(w*2,h*2),ctx=scene.getContext('2d');
   ctx.scale(2,2);
   const strip=make(200*8,200),dst=strip.getContext('2d');
   let n=0,start,full;
   const traceLog=trace(key,0,20,(s,b,r)=>{
    if(n===0&&r.phase==='tray'||n===1&&r.phase==='tray'&&b.facing==='left'||n===2&&r.phase==='place'||(n===3||n===4)&&r.phase==='place'&&r.at-start>=(n-2)*200||n===5&&r.phase==='home'&&b.y<4||n===6&&r.phase==='home'&&b.y<2||n===7&&r.phase==='rest'){
     if(n===2)start=r.at;
     drawCafe(ctx,s,v,{t:r.at,expeditionVisit:true});
     const pos=cellToPx(v,b.x,b.y),size=v.tile*7.4;
     dst.drawImage(scene,2*pos.x-size/2,2*pos.y-size*.69,size,size,n*200,0,200,200);
     if(n===1&&key==='neo')full=scene.toDataURL('image/jpeg',.92);
     n++;
    }
   });
   return {strip:strip.toDataURL('image/jpeg',.95),full,n,frames:traceLog.log.length};
  };
  return servers;
 });
 for(const key of [...ids,'mobile']){
  const grab=()=>p.evaluate(key=>window.capture(key==='mobile'?'neo':key,key==='mobile'),key);
  await grab();await p.waitForTimeout(175);
  const {strip,full,n,frames}=await grab();
  assert.equal(n,8,key);console.log(key,n,frames);
  for(const [suffix,data] of [['',strip],['-full',full]])if(data)await writeFile(dir+'/'+key+suffix+'.jpg',Buffer.from(data.split(',')[1],'base64'));
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
