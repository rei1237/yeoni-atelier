import {frames} from './stride-frames.js';
import {allySheets,allyScale} from './ensemble.js';

// 앞, 뒤 두 행을 한 쌍으로 묶는다. 이동 방향은 원정 엔진 순서(아래, 왼쪽, 오른쪽, 위).
const parties={
 teahouse:['yeoniAlly','neoAlly','lunaAlly'],
 party:['yun','museong','moka'],
 garden:['hanbiAlly','sis','bambi'],
 stage:['solv','lune','raven']
};
export const walks=Object.fromEntries(Object.entries(parties).flatMap(([id,team])=>team.map((name,i)=>[name,{id,start:12*i}])));
const aliases={shade_clock:'clock',shade_thorn:'thorn'};
export const enemySheet=form=>'mob_'+(aliases[form]||form);
export const compass={down:0,left:1,right:2,up:3};
// 원정 저장의 form과 방어·사냥의 원래 초상 키는 그대로 둔다.
const raidCast=new Set(['runner','guard','signal','porter','lurker']);
export const raidForm=u=>u.form==='blue_rabbit'&&raidCast.has(u.raid)?'raid_'+u.raid:u.form;
export const huntForm=(type,def)=>Object.hasOwn(frames,enemySheet(type))?type:def.art||type;
const uniforms={
 shadows:{spitter:'s_spitter',splitter:'s_splitter',gunner:'s_gunner',hulk:'s_hulk',boss1:'s_boss1'},
 zombies:{runner:'z_runner',spitter:'z_spitter',splitter:'z_splitter',gunner:'z_gunner'}
};
export const defenseForm=(chapter,id,spec)=>uniforms[chapter||'zombies']?.[id]||spec.form||spec.sheet;
const gestures={
 runner:[18,19,20,21,21,22,23],spitter:[18,19,19,20,21,22,23],
 gunner:[18,19,20,21,20,21,20,21,22,23],splitter:[18,19,20,20,21,22,22,23],
 hulk:[18,19,19,20,21,21,22,23],boss1:[18,19,19,20,20,21,21,22,23]
};
const duration={runner:4,spitter:7,gunner:8,splitter:6,brute:7,hulk:8,boss1:9};
export function defenseGesture(e,moment){
 if(e.windup>moment)return {clip:'attack',t:Math.max(0,1-(e.windup-moment)/15)*.46};
 const age=moment-e.attackAt,span=duration[e.id]||5;
 if(age>=0&&age<span)return {clip:'attack',t:age/span};
}
const motion={
 attack:[18,19,19,20,21,21,22,23],special:[34,35,19,20,21,21,22,23],
 hit:[24,25,24],fall:[24,25,26,27,28,29,29],guard:[34,34,33],happy:[32,35,32]
};
const phase=(t,count)=>Math.min(count-1,Math.max(0,Math.floor(t*count)));
// 박쥐는 날개 끝이 접지점이 아니다. 날개를 펼쳤다 접을 때 눈높이를 맞추고 역순으로 되돌린다.
const flap=[0,1,2,3,4,5,4,3,2,1];
const batOffsets=[
 [-1,-15],[-3,-12],[-5,-1],[-9,5],[-9,2],[-9,3],
 [0,-7],[0,-9],[0,-10],[0,-14],[0,-14],[0,-17],
 [5,-17],[-1,-15],[-2,-17],[-2,-23],[-2,-22],[-2,-16]
];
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
 const sheet=allySheets[form],pair=walks[sheet];
 // 뒤를 보고 멈추면 돌아서지 않고 양발을 모은 자세를 유지한다.
 const rest=clip==='idle'&&dir===3;
 if(pair&&!rest&&(clip!=='walk'||dir===1||dir===2))return false;
 const id=pair?.id||enemySheet(form);
 if(!frames[id])return false;
 const img=read('../stride/'+id);
 if(!img)return false;
 const action=clip==='attack'&&gestures[form.replace(/^[sz]_/,'')];
 let n=(pair?.start||0)+(rest?8:action?action[phase(t,action.length)]:indexFor(dir,clip,t));
 // 앞·뒤 보행의 실제 키를 정면 대기와 맞춘다. 시트별 칸 너비는 strideArt가 환산한다.
 const scale=pair?allyScale(sheet,dir===3?7:6):.94;
 if(id==='mob_shade_bat'&&clip==='walk'){
  n=n-n%6+flap[phase(t,flap.length)];
  const [dx,dy]=batOffsets[n],unit=size*scale*6/img.width;
  x+=dx*unit*(dir===1?-1:1);
  y+=dy*unit;
 }
 strideArt(ctx,img,id,n,dir===1&&clip!=='idle',x,y,size*scale);
 return true;
}
