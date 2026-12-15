import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const dir=process.env.ATELIER_QA_DIR||'tmp/stride5';
await mkdir(dir,{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:1190,height:840}});
 await page.goto((process.env.ATELIER_PREVIEW||'http://127.0.0.1:5281')+'/lab.html');
 const result=await page.evaluate(async()=>{
  const {perform,atlas}=await import('/src/render/lantern-art.js');
  const {frames}=await import('/src/render/stride-frames.js');
  const {huntForm,enemySheet,walks}=await import('/src/render/stride-art.js');
  const {allySheets}=await import('/src/render/ensemble.js');
  const {ENEMIES}=await import('/src/data/hunt-kit.js');
  const team=['yeoni_pig','neo_cat','luna','yun@yun_garden','museong','moka','seohanbi_tiger','luna_sis','bambi','solv','lune','raven'];
  const mobs=Object.keys(frames).filter(id=>id.startsWith('mob_')).map(id=>id.slice(4));
  for(const [id,e] of Object.entries(ENEMIES))if(!allySheets[huntForm(id,e)]&&!frames[enemySheet(huntForm(id,e))])throw Error(id);
  const groups=[team,mobs.slice(0,14),mobs.slice(14,28),mobs.slice(28)];
  async function ready(group){
  const ids=[...new Set(group.flatMap(form=>{
   const sheet=allySheets[form];
   return sheet?[sheet,'../stride/'+walks[sheet].id]:['../stride/'+enemySheet(form)];
  }))];
  const start=performance.now();
  while(ids.map(id=>atlas(id)).some(img=>!img)){
   if(performance.now()-start>20000)throw Error('atlas');
   await new Promise(r=>setTimeout(r,30));
  }
  }
  const cv=document.createElement('canvas');cv.width=1190;cv.height=462;
  document.body.style='display:block;margin:0';document.body.replaceChildren(cv);
  const c=cv.getContext('2d'),seen=new Set();
  let checked=0;
  for(const group of groups){
   await ready(group);
   for(const form of group){
   for(const dir of [0,3]){
    seen.clear();
    for(let i=0;i<6;i++){
     const check={save(){},restore(){},translate(){},scale(){},drawImage(img,x,y){
       if(!img.src.includes('/art/stride/'))throw Error('예전 보행 '+form);
       seen.add([x,y].join(','));
     }};
     perform(check,form,dir,'walk',(i+.5)/6,0,0,120);
    }
    if(seen.size!==6)throw Error(form+' '+dir);
    checked+=seen.size;
   }
  }
  }
  const stream=cv.captureStream(30),rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:5200000});
  const chunks=[];rec.ondataavailable=e=>chunks.push(e.data);
  const stop=new Promise(r=>rec.onstop=r);
  rec.start();
  for(const [num,group] of groups.entries()){
   await ready(group);
   for(const [dir,clip,title,ms] of [[0,'walk','앞으로',1800],[3,'walk','뒤로',1800],[2,'walk','오른쪽으로',1800],[2,'attack','공격',1150],[2,'fall','쓰러지기',1100]]){
   const at=performance.now();
   do{
    const t=Math.min(1,(performance.now()-at)/ms);
    c.fillStyle='#123940';c.fillRect(0,0,1190,462);
    c.fillStyle='#fff2cb';c.font='bold 24px sans-serif';c.textAlign='center';
    c.fillText('연이의 아틀리에     /     '+title,595,42);
    group.forEach((form,i)=>{
     const x=85+i%7*170,y=226+Math.floor(i/7)*190;
     c.fillStyle=num===0?'#fff1d6':'#dce6ea';c.beginPath();c.roundRect(x-81,y-150,162,182,12);c.fill();
     c.fillStyle='#3e251b26';c.beginPath();c.ellipse(x,y,43,7,0,0,Math.PI*2);c.fill();
     perform(c,form,dir,clip,clip==='walk'?t*3%1:t,x,y,145);
     c.fillStyle='#18423c';c.font='bold 15px sans-serif';c.fillText(form.split('@')[0],x,y+22);
    });
    await new Promise(r=>requestAnimationFrame(r));
   }while(performance.now()-at<ms);
  }
  }
  rec.stop();await stop;stream.getTracks().forEach(t=>t.stop());
  const file=new FileReader(),done=new Promise(r=>file.onload=()=>r(file.result.split(',')[1]));
  file.readAsDataURL(new Blob(chunks,{type:'video/webm'}));
  return {video:await done,checked};
 });
 assert.equal(result.checked,612);
 await writeFile(dir+'/stride.webm',Buffer.from(result.video,'base64'));
 console.log(result.checked,'vertical frames through perform');
}finally{await browser.close()}
