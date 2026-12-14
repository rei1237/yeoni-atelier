// 네 방향을 별도로 불러온다. 전장과 일대일 연출에서 같은 접촉 시점을 쓴다.
export const clips={idle:6,walk:8,attack:10,hit:5,guard:6,fall:10,special:12};
export const offset={};
let count=0;
for(const [key,n] of Object.entries(clips)){offset[key]=count;count+=n}
export const reelKey=u=>u.form==='blue_rabbit'&&u.raid?u.raid:u.form;
const recent=new Map();
const paints=new EventTarget();
let pending=false;
// 연출 생략 시에도 원화가 도착하면 같은 화면을 한 번만 다시 그린다.
export function onArtLoaded(draw){paints.addEventListener('loaded',draw)}
export function artImage(file){
 const img=new Image();img.decoding='async';
 img.onload=()=>{
  if(pending)return;
  pending=true;
  requestAnimationFrame(()=>{pending=false;paints.dispatchEvent(new Event('loaded'))});
 };
 img.src=new URL('../../art/operations/'+file,import.meta.url);
 return img;
}
export function reel(u,dir){
 if(typeof Image==='undefined')return;
 const name=reelKey(u)+'-'+dir;
 let img=recent.get(name);
 if(!img){
  img=artImage('cast/'+name+'.webp');
 }else recent.delete(name);
 recent.set(name,img);
 if(recent.size>16)recent.delete(recent.keys().next().value);
 if(img.complete&&img.naturalWidth)return img;
}
export function animated(c,u,dir,clip,t,x,y,size){
 const img=reel(u,dir);
 if(!img)return false;
 const k=offset[clip]+Math.min(clips[clip]-1,Math.floor(Math.max(0,t)*clips[clip])),d=img.width/8;
 c.drawImage(img,k%8*d,Math.floor(k/8)*d,d,d,x-size/2,y-size*.87,size,size);
 return true;
}
