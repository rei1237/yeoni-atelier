import {frames} from './stride-frames.js';
import {allySheets} from './ensemble.js';

// 앞, 뒤 두 행을 한 쌍으로 묶는다. 이동 방향은 원정 엔진 순서(아래, 왼쪽, 오른쪽, 위).
const parties={
 teahouse:['yeoniAlly','neoAlly','lunaAlly'],
 party:['yun','museong','moka'],
 garden:['hanbiAlly','sis','bambi'],
 stage:['solv','lune','raven']
};
export const walks=Object.fromEntries(Object.entries(parties).flatMap(([id,team])=>team.map((name,i)=>[name,{id,start:12*i}])));
const aliases={rabbit_scout:'blue_rabbit',rabbit_brute:'blue_rabbit',shade_clock:'clock',shade_thorn:'thorn'};
export const enemySheet=form=>'mob_'+(aliases[form]||form);
export const compass={down:0,left:1,right:2,up:3};
const motion={
 attack:[18,19,19,20,21,21,22,23],special:[34,35,19,20,21,21,22,23],
 hit:[24,25,24],fall:[24,25,26,27,28,29,29],guard:[34,34,33],happy:[32,35,32]
};
const phase=(t,count)=>Math.min(count-1,Math.max(0,Math.floor(t*count)));
export function indexFor(dir,clip,t){
 if(clip==='walk')return (dir===3?6:dir===0?0:12)+phase(t,6);
 const seq=motion[clip];
 return seq?seq[phase(t,seq.length)]:t>.64&&t<.74?31:30;
}
export function strideArt(ctx,image,id,n,flip,x,y,size){
 const [left,top,w,h,anchor,base]=frames[id][n],scale=size*6/image.width;
 ctx.save();ctx.translate(x,y);
 if(flip)ctx.scale(-1,1);
 ctx.drawImage(image,left,top,w,h,(left-anchor)*scale,(top-base)*scale,w*scale,h*scale);
 ctx.restore();
}
export function paintStride(ctx,read,form,dir,clip,t,x,y,size){
 const pair=walks[allySheets[form]];
 // 뒤를 보고 멈추면 돌아서지 않고 양발을 모은 자세를 유지한다.
 const rest=clip==='idle'&&dir===3;
 if(pair&&!rest&&(clip!=='walk'||dir===1||dir===2))return false;
 const id=pair?.id||enemySheet(form);
 if(!frames[id])return false;
 const img=read('../stride/'+id);
 if(!img)return false;
 const n=(pair?.start||0)+(rest?8:indexFor(dir,clip,t));
 strideArt(ctx,img,id,n,dir===1&&clip!=='idle',x,y,size*(pair ? .89 : .94));
 return true;
}
