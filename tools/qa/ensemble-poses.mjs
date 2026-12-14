import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const dir=process.env.ATELIER_QA_DIR||'tmp/ensemble';
await mkdir(dir,{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:1120,height:1274}});
 await page.goto((process.env.ATELIER_PREVIEW||'http://127.0.0.1:5281')+'/lab.html');
 const count=await page.evaluate(async()=>{
  const {pose,allySheets}=await import('/src/render/ensemble.js');
  const ids=['hostess',...new Set(Object.values(allySheets))];
  const canvas=document.createElement('canvas');canvas.width=1120;canvas.height=98*ids.length;
  document.body.replaceChildren(canvas);const c=canvas.getContext('2d',{willReadFrequently:true});
  const tmp=document.createElement('canvas');tmp.width=tmp.height=112;
  const a=tmp.getContext('2d',{willReadFrequently:true});
  let count=0;
  for(const [i,id] of ids.entries()){
   const img=new Image();img.src='/art/lantern/'+id+'.png';await img.decode();
   const y=i*98;
   c.fillStyle=i%2?'#143442':'#204852';c.fillRect(0,y,1120,98);
   c.fillStyle='#fff2ca';c.font='16px sans-serif';c.fillText(id,6,y+52);
   const picks=i?[0,7,8,13,15,21,25,29,31,35]:[0,2,7,9,11,13,16,17,22,24];
   for(let k=0;k<(i?36:25);k++){
    a.clearRect(0,0,112,112);pose(a,img,id,k,false,56,97,88);
    const pixels=a.getImageData(0,0,112,112).data;
    const solid=pixels.reduce((n,v,j)=>n+(j%4===3&&v>135),0);
    if(solid<560||solid>7200)throw Error(id+' '+k+' '+solid);
    if(picks.includes(k))c.drawImage(tmp,97+102*picks.indexOf(k),y-6);
    count++;
   }
  }
  return count;
 });
 assert.equal(count,457);
 await page.locator('canvas').first().screenshot({path:dir+'/ensemble-poses.png'});
 console.log(count,'frames');
 if(process.argv.includes('--video')){
  const encoded=await page.evaluate(async()=>{
   const {atlas,perform}=await import('/src/render/lantern-art.js');
   const {allySheets}=await import('/src/render/ensemble.js');
   const team=['yeoni_pig','neo_cat','luna','yun','luna_sis','solv','lune','bambi','museong','moka','raven','seohanbi'];
   const names=['연이','영냥이','루나','윤달','루나 언니','솔브','루네','밤비','무성','모카','레이븐','서한비'];
   const clips=[['idle','대기',1000],['walk','이동',2350],['attack','공격',950],['guard','방어',650],['special','기술',1250],['hit','피격',600],['fall','쓰러짐',1150],['happy','승리',1400]];
   await Promise.all(team.map(async id=>{
    while(!atlas(allySheets[id]))await new Promise(r=>setTimeout(r,20));
   }));
   const canvas=document.querySelector('canvas');canvas.width=1152;canvas.height=752;
   const c=canvas.getContext('2d'),stream=canvas.captureStream(30);
   const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9',videoBitsPerSecond:4500000});
   const chunks=[];rec.ondataavailable=e=>chunks.push(e.data);
   const done=new Promise(resolve=>rec.onstop=resolve);
   rec.start();
   for(const [clip,title,duration] of clips){
    const start=performance.now();
    do{
     const t=Math.min(1,(performance.now()-start)/duration);
     c.fillStyle='#123940';c.fillRect(0,0,1152,752);
     c.textAlign='left';c.fillStyle='#ffedc7';c.font='bold 26px sans-serif';
     c.fillText('연이의 아틀리에    /    원정 동료',28,43);
     c.textAlign='right';c.fillText(title,1117,43);
     c.fillStyle='#e1b267';c.fillRect(0,62,1152*t,3);
     team.forEach((id,i)=>{
      const x=144+i%4*288,y=242+Math.floor(i/4)*226;
      c.fillStyle='#fff4da';c.beginPath();c.roundRect(x-137,y-167,274,217,13);c.fill();
      c.fillStyle='#66341d24';c.beginPath();c.ellipse(x,y,54,8,0,0,Math.PI*2);c.fill();
      perform(c,id,2,clip,clip==='walk'?t*4%1:t,x,y,162);
      c.textAlign='center';c.font='bold 20px sans-serif';c.fillStyle='#144b4a';c.fillText(names[i],x,y+34);
     });
     await new Promise(r=>requestAnimationFrame(r));
    }while(performance.now()-start<duration);
   }
   rec.stop();await done;stream.getTracks().forEach(t=>t.stop());
   const blob=new Blob(chunks,{type:'video/webm'}),video=document.createElement('video');
   video.src=URL.createObjectURL(blob);await new Promise((ok,no)=>{video.onloadeddata=ok;video.onerror=no});
   if(video.videoWidth!==1152)throw Error('영상 크기');
   const reader=new FileReader();
   return new Promise(resolve=>{reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(blob)});
  });
  await writeFile(dir+'/ensemble.webm',Buffer.from(encoded,'base64'));
 }

}finally{await browser.close()}
