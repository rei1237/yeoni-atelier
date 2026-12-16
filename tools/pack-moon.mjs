// 내장 image_gen 원본의 연결된 실루엣을 발 기준점에 정렬한다. 그림 생성은 하지 않는다.
import {createRequire} from 'node:module';
import {cellSize,columns,stride} from '../src/render/moon-layout.js';
import {ENEMIES} from '../src/data/hunt-kit.js';
const sharp=createRequire(import.meta.url)('sharp');

async function extract(name,rows=6){
 const {data,info:{width:w,height:h}}=await sharp('art/moon-original/'+name+'.png').ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const labels=new Int32Array(w*h),queue=new Int32Array(w*h),parts=[];
 const threshold=name==='neo_walk'?210:145;
 let label=0;
 for(let p=0;p<w*h;p++){
  if(labels[p]||data[4*p+3]<threshold)continue;
  labels[p]=++label;
  queue[0]=p;
  let n=1,x0=w,x1=0,y0=h,y1=0;
  for(let i=0;i<n;i++){
   const j=queue[i],x=j%w,y=Math.floor(j/w);
   x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
   for(const k of [j-1,j+1,j-w,j+w]){
    if(k<0||k>=w*h||labels[k]||data[k*4+3]<threshold)continue;
    queue[n++]=k;labels[k]=label;
   }
  }
  if(n>40)parts.push({label,x0,x1,y0,y1,n,cx:(x0+x1)/2,cy:(y0+y1)/2});
 }
 parts.sort((a,b)=>b.n-a.n);
 const bodies=parts.slice(0,rows*6).sort((a,b)=>a.cy-b.cy);
 const frames=[];
 for(let r=0;r<rows;r++){
  const line=bodies.slice(r*6,r*6+6).sort((a,b)=>a.cx-b.cx);
  for(const [col,b] of line.entries()){
   if(b.n<900||b.x1-b.x0>w*.21||b.y1-b.y0>h/rows*1.22||Math.abs(b.cx*6/w-col-.5)>.49)
    throw Error(name+' '+r+','+col+' '+JSON.stringify(b));
   const group=new Set([b.label]);
   for(const a of parts.slice(rows*6)){
    if(a.n<90)break;
    const nearest=bodies.reduce((prev,v)=>Math.hypot(v.cx-a.cx,v.cy-a.cy)<Math.hypot(prev.cx-a.cx,prev.cy-a.cy)?v:prev);
    if(nearest!==b)continue;
    group.add(a.label);
   }
   const x0=Math.max(0,b.x0-45),y0=Math.max(0,b.y0-32);
   const width=Math.min(w,b.x1+46)-x0,height=Math.min(h,b.y1+33)-y0;
   const buf=Buffer.alloc(width*height*4);
   for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const j=(y+y0)*w+x+x0,i=(y*width+x)*4;
    if(!group.has(labels[j])&&!(data[j*4+3]<threshold&&[j+1,j-1,j+w,j-w].some(k=>group.has(labels[k]))))continue;
    data.copy(buf,i,j*4,j*4+4);
   }
   const input=await sharp(buf,{raw:{width,height,channels:4}}).trim({threshold:2}).png().toBuffer();
   frames.push({input,h:b.y1-b.y0+1,w:b.x1-b.x0+1});
  }
 }
 return frames;
}

// 왼쪽은 별도 원화의 두 줄씩 읽는다.
const leftGroups=[["neo_cat","rabbit_scout"],
 ["moon_bomber","shade_bat","shade_blob"],
 ["blue_rabbit","rabbit_brute","boss_brute"],
 ["shade_hand","elite_hand","boss_hand"],
 ["shade_clock","boss_clock","boss_blob"],
 ["shade_thorn","boss_thorn","boss_lord"],
 ["shade_wisp","boss_stalker","heukwol_fragment"],
 ["boss_core","boss_hanbi"]];
async function pack(id){
 const index=leftGroups.findIndex(group=>group.includes(id)),group=leftGroups[index];
 const left=(await extract('left_'+index,group.length*2)).slice(group.indexOf(id)*12);
 const sheet=await extract(id),cat=id==='neo_cat';
 const [walk,attack,cast]=cat?await Promise.all(['neo_walk','neo_attack','neo_cast'].map(n=>extract(n,4))):[];
 const cols=columns(id),extra=stride(id)>12?await extract('extra_'+id,4):null;
 const rear=id==='boss_hand'?await extract('hand_reverse',3):null;
 const cells=[];
 for(let d=0;d<4;d++){
  const a=rear&&d===3?rear:d===1?left:sheet.slice([0,0,12,24][d]);
  const base=Math.max(a[0].h,a[0].w);
  const add=(sprite,scale=base)=>cells.push({sprite,scale});
  const dir=id==='rabbit_brute'?[0,2,1,3][d]:d;
  const more=rear&&d===3?rear.slice(12):extra?.slice(6*dir,6*dir+6);
  if(cat){
   for(const seq of [walk,attack]){
    const row=seq.slice(6*d,6*d+6);
    for(const f of row)add(f,Math.max(...row.map(f=>f.h)));
   }
   for(const i of [6,7,8])add(a[i]);
   for(const f of more)add(f,more[0].h);
   for(const i of [9,10,11])add(a[i]);
   const row=cast.slice(6*d,6*d+6);
   for(const i of d===1||d===2?[1,0,2,3,4,5]:[0,1,2,3,4,5])add(row[i],row[5].h);
  }else{
   if(id==='shade_bat'){
    for(const f of more)add(f,Math.max(...more.map(v=>v.w)));
   }else for(const i of [1,2,3])add(a[i]);
   if(more&&id!=='shade_bat'){
    for(const f of more)add(f,Math.max(more[0].h,more[0].w));
   }else for(const i of [4,5])add(a[i]);
   for(const i of [6,7,8,0,9,10,11])add(a[i]);
  }
 }
 for(const small of [false,true]){
  const s=cellSize(id,small);
  const layers=await Promise.all(cells.map(async({sprite,scale},i)=>{
   const image=sharp(sprite.input),meta=await image.metadata();
   const ratio=Math.min(s*.64/scale,s*.95/meta.width,s*.8/meta.height);
   const width=Math.round(meta.width*ratio),height=Math.round(meta.height*ratio);
   const input=await image.resize(width,height,{fit:'fill'}).png().toBuffer();
   // 박쥐는 날개 끝이 발보다 내려온 컷에서도 몸통 높이를 맞춘다.
   const wing=id==='shade_bat'&&i%15<6?[0,0,.015,.135,.08,0][i%15]:0;
   return {input,left:i%cols*s+Math.round((s-width)/2),top:Math.floor(i/cols)*s+Math.round((.83+wing)*s)-height};
  }));
  await sharp({create:{width:cols*s,height:cells.length/cols*s,channels:4,background:'#00000000'}}).composite(layers)
   .webp({quality:92,alphaQuality:100}).toFile('art/moon-motion/'+(small?'small/':'')+id+'.webp');
 }
 console.log(id,cells.length);
}
for(const id of process.argv.length>2?process.argv.slice(2):['neo_cat',...Object.keys(ENEMIES)]){
 try{await pack(id)}catch(error){console.error(id,error.message);process.exitCode=1}
}
