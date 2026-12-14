// 네 방향을 별도로 불러온다. 전장과 일대일 연출에서 같은 접촉 시점을 쓴다.
export const clips={idle:6,walk:8,attack:10,hit:5,guard:6,fall:10,special:12};
export const offset={};
let count=0;
for(const [key,n] of Object.entries(clips)){offset[key]=count;count+=n}
export const reelKey=u=>u.form==='blue_rabbit'&&u.raid?u.raid:u.form;
const recent=new Map();
import {artImage,perform} from '../render/lantern-art.js';
export {artImage,onArtLoaded} from '../render/lantern-art.js';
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
// 일반 청토끼는 서비스의 4×3 원본을 사용한다. 사냥 귀환 후의 좀비와 구분한다.
let rabbit;
const rabbitPhases={
 idle:[0,0,0,0,1,2,1,0],walk:[0,1,2,3],attack:[4,5,6,7,6,4],
 special:[4,5,6,7,7,6,4],guard:[0,4,4,0],hit:[8,9,8,0],fall:[8,9,10,11,11]
};
function originalRabbit(c,dir,clip,t,x,y,size){
 if(typeof Image==='undefined')return false;
 rabbit??=artImage('../../assets/illustrated/enemies/blue_rabbit_hd.webp');
 if(!rabbit.naturalWidth)return false;
 const seq=rabbitPhases[clip],k=seq[Math.min(seq.length-1,Math.floor(Math.max(0,t)*seq.length))];
 const w=rabbit.naturalWidth/4,h=rabbit.naturalHeight/3;
 c.save();c.translate(x,y);if(dir===1)c.scale(-1,1);
 c.drawImage(rabbit,k%4*w,Math.floor(k/4)*h,w,h,-size*.46,-size*.86,size*.92,size*.92);
 c.restore();return true;
}
export function animated(c,u,dir,clip,t,x,y,size){
 if(u.form==='blue_rabbit')return originalRabbit(c,dir,clip,t,x,y,size);
 if(!(u.form!=='seohanbi'&&clip==='walk'&&(dir===0||dir===3))&&perform(c,u.form,dir,clip,t,x,y,size))return true;
 const img=reel(u,dir);
 if(!img)return false;
 const k=offset[clip]+Math.min(clips[clip]-1,Math.floor(Math.max(0,t)*clips[clip])),d=img.width/8;
 c.drawImage(img,k%8*d,Math.floor(k/8)*d,d,d,x-size/2,y-size*.87,size,size);
 return true;
}
