// 실제 전장 렌더러와 이동 이벤트를 격리된 Chrome에서 기록한다. 사용자 저장은 읽지 않는다.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const dir=process.env.ATELIER_QA_DIR||'tmp/stride';
await mkdir(dir,{recursive:true});
const before=process.argv.includes('--before'),errors=[];
try{
 const p=await browser.newPage({viewport:{width:871,height:1024},hasTouch:true});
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
 for(const [width,height] of [[871,1024],[1024,871],[680,860],[681,860],[1100,1150],[1101,1150],[320,568],[844,390],[1366,768]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(100);
  await p.locator('.orders').screenshot({path:dir+'/'+width+'-orders.png'});
  if(!before)assert.ok(await lead.evaluate(el=>{
   const img=el.querySelector('img'),r=img.getBoundingClientRect(),b=el.getBoundingClientRect();
   return img.naturalWidth&&getComputedStyle(img).objectFit==='contain'&&r.top>=b.top-1&&r.bottom<=b.bottom+1&&(getComputedStyle(el).flexDirection==='column'?r.bottom<=el.querySelector('span').getBoundingClientRect().top+1:r.right<=el.querySelector('span').getBoundingClientRect().left+1);
  }),width+' 얼굴');
 }
 // 실제 카메라 좌표로 전장 일부를 녹화한다. 별도 캐릭터 렌더링은 하지 않는다.
 const record=process.argv.includes('--video');
 const chunks=[];
 await p.exposeFunction('saveClip',bytes=>chunks.push(Buffer.from(bytes,'base64')));
 const runs=await p.evaluate(async record=>{
  const {expedition}=await import('/src/rpg/battle.js'),{animate}=await import('/src/rpg/theater.js');
  const {reachable,pos,direction}=await import('/src/rpg/board.js'),{draw,cam,center}=await import('/src/rpg/paint.js');
  const board=document.getElementById('board'),results=[];
  const film=document.createElement('canvas');film.width=900;film.height=440;
  const context=film.getContext('2d'),stream=record&&film.captureStream(60);
  const recorder=record&&new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9',videoBitsPerSecond:4200000});
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  if(record)recorder.start();
  for(const [id,end] of [['neo','A12'],['yeoni','G10'],['luna','K12'],['left','G9'],['bat','C8'],['hand','E5']]){
   const view=expedition('garden'),u=view.units[id],start=pos(u),path=reachable(view,u).stops[end].path;
   const [x,y]=center(start),[ex,ey]=center(end);
   cam.x=(x+ex)/2;cam.y=(y+ey)/2;cam.zoom=1.6;
   const frames=[],times=[];
   const shoot=()=>{
    if(!record)return;
    const clip=(v,max)=>Math.min(Math.max(0,v),max);
    const left=clip(cam.left+(x+ex)*cam.size/200-450,board.width-900);
    const top=clip(cam.top+(y+ey)*cam.size/200-220,board.height-440);
    context.drawImage(board,left,top,900,440,0,0,900,440);
   };
   if(record){draw(board,view,{});shoot();await wait(240)}
   await animate(view,[{kind:'move',id,path}],{skip:()=>false,hint:()=>{},report:()=>'',pref:{},paint:fx=>{
    times.push(performance.now());
    draw(board,view,{},fx);shoot();
    const canvas=document.createElement('canvas');canvas.width=152;canvas.height=156;
    const [a,b]=fx.point,s=cam.size/100;
    canvas.getContext('2d').drawImage(board,cam.left+(a-76)*s,cam.top+(b-83)*s,152*s,156*s,0,0,152,156);
    frames.push(canvas);
   }});
   if(record){draw(board,view,{});shoot();await wait(330)}
   const strip=document.createElement('canvas');strip.width=152*8;strip.height=156;
   for(let i=0;i<8;i++)strip.getContext('2d').drawImage(frames[Math.round(i*(frames.length-1)/7)],152*i,0);
   if(u.facing!==direction(path.at(-2)||start,end))throw Error('도착 방향 '+id);
   const gaps=times.slice(1).map((n,i)=>n-times[i]).sort((a,b)=>a-b);
   results.push({p95:+gaps[Math.floor(gaps.length*.95)].toFixed(1),id,start,end,at:pos(u),path,count:times.length,ms:Math.round(times.at(-1)-times[0]),strip:strip.toDataURL().split(',')[1]});
  }
  if(record){
   const blob=await new Promise(resolve=>{
    recorder.ondataavailable=e=>resolve(e.data);recorder.stop();
   });
   stream.getTracks().forEach(t=>t.stop());
   const b=new Uint8Array(await blob.arrayBuffer());
   for(let i=0;i<b.length;i+=32768)await window.saveClip(btoa(String.fromCharCode(...b.subarray(i,i+32768))));
  }
  return results;
 },record);
 if(record)await writeFile(dir+'/walk.webm',Buffer.concat(chunks));
 await writeFile(dir+'/measure.json',JSON.stringify(runs.map(({strip,...data})=>data),null,1));
 for(const {strip,...r} of runs){
  assert.equal(r.at,r.end);assert.ok(r.count>3);console.log(r.id,r.path,r.count,r.ms);
  await writeFile(dir+'/'+r.id+'.png',Buffer.from(strip,'base64'));
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
