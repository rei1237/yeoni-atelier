// 검수용 느린 재생. 실전 속도는 moon-actor.js에서 판정 시각에 맞춘다.
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {cellSize,moonIndex,columns} from '../../src/render/moon-layout.js';
const {GifEncoder,createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas');
const actors=['neo_cat','rabbit_scout','shade_bat','boss_hand','shade_clock','shade_blob'];
const imgs=await Promise.all(actors.map(id=>loadImage('art/moon-motion/'+id+'.webp')));
const w=840,h=158,canvas=createCanvas(w,h),ctx=canvas.getContext('2d');
const gif=new GifEncoder(w,h,{repeat:0,quality:9});
function frame(dir,clip,i,delay){
 ctx.fillStyle='#19273b';ctx.fillRect(0,0,w,h);
 actors.forEach((id,j)=>{
  const x=70+j*140,y=126;
  ctx.fillStyle='#0d192a';ctx.beginPath();ctx.ellipse(x,y,36,8,0,0,Math.PI*2);ctx.fill();
  const n=moonIndex(id,dir,clip,(i+.1)/(clip==='hit'?8:12)),s=cellSize(id),d=164;
  ctx.drawImage(imgs[j],n%columns(id)*s,Math.floor(n/columns(id))*s,s,s,x-d/2,y-d*.83,d,d);
 });
 gif.addFrame(new Uint8Array(ctx.getImageData(0,0,w,h).data.buffer),w,h,{delay});
}
for(const dir of ['down','right','up','left']){
 for(let i=0;i<24;i++)frame(dir,'walk',i%12,50);
 for(let i=0;i<12;i++)frame(dir,'attack',i,60);
 for(let i=0;i<8;i++)frame(dir,'hit',i,50);
}
for(let i=0;i<12;i++)frame('left','fall',i,i===11?850:70);
const out=process.env.ATELIER_QA_DIR||'tmp/moon-sample';
await mkdir(out,{recursive:true});
await writeFile(out+'/motion.gif',gif.finish());
