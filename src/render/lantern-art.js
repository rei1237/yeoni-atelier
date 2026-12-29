import {paintStride} from './stride-art.js';
import {act,allySheets} from './ensemble.js';
// 기준 시트 1254px. 행마다 발이 닿는 선과 외곽 장식 여백이 다르다.
const art=new Map(),enemies=new Map(),events=new EventTarget();
const castSheets=new Set(Object.values(allySheets));
let pending=false;
export function artImage(file){
 const img=new Image();img.decoding='async';
 img.onload=()=>{
  if(pending)return;
  pending=true;
  requestAnimationFrame(()=>{pending=false;events.dispatchEvent(new Event('loaded'))});
 };
 img.src=new URL('../../art/operations/'+file,import.meta.url);
 return img;
}
export function onArtLoaded(draw){events.addEventListener('loaded',draw)}
export function atlas(id){
 if(typeof Image==='undefined')return;
 // 적은 장면마다 바뀐다. 사용한 순서로 보관하고 로딩 중인 이미지는 버리지 않는다.
 const bank=id.startsWith('../stride/mob_')?enemies:art;
 let i=bank.get(id);
 if(!i){
  i=artImage('../lantern/'+id+'.png');
  // 출전 준비에서 요청한 배우 시트는 첫 이동·타격 직전에 디코딩이 몰리지 않게 한다.
  // 실패해도 아래의 기존 로딩 확인과 대체 시트 경로를 그대로 쓴다.
  if(castSheets.has(id)||id.startsWith('../stride/'))i.decode?.().catch(()=>{});
 }
 else if(bank===enemies)bank.delete(id);
 bank.set(id,i);
 if(bank===enemies&&bank.size>18)for(const [key,image] of bank){
   if(key!==id&&image.complete)bank.delete(key);
   if(bank.size<=18)break;
 }
 if(i.complete&&i.naturalWidth)return i;
}
export function prop(c,k,x,y,size){
 const img=atlas('tiles');
 if(!img)return false;
 const w=img.width/4,h=img.height/4;
 c.drawImage(img,k%4*w+3,Math.floor(k/4)*h+3,w-6,h-6,x-size/2,y-size/2,size,size);
 return true;
}
const rows={shade_hand:0,shade_bat:1,clock:2,'yun@yun_garden':3};
const edges={
 hanbi:[0,256,494,733,979,1230],neo:[0,248,493,739,986,1240],
 yeoni:[0,251,504,742,995,1235],luna:[0,251,498,739,988,1240],
 horde:[0,244,478,723,960,1215],cast:[0,310,614,904,1254],shades:[0,314,627,940,1254]
};
const cuts={
 'hanbi2':[0,251,489,724,1001,1254],'hanbi4':[0,255,489,715,971,1254],
 'horde4':[0,254,509,750,996,1254],'cast3':[0,308,598,935,1254],
 'luna2':[0,251,497,738,995,1254],'luna4':[0,250,484,731,980,1254]
};
function frame(c,id,n,flip,x,y,size){
 const img=atlas(id);
 if(!img)return false;
 const cols=id==='cast'||id==='shades'?4:5,i=n%cols,j=Math.floor(n/cols);
 const xs=cuts[id+j],ys=edges[id],l=xs?xs[i]:i*1254/cols,r=xs?xs[i+1]:(i+1)*1254/cols;
 const w=r-l,h=ys[j+1]-ys[j],ratio=size/(1254/cols),scale=img.width/1254;
 c.save();c.translate(x,y);if(flip)c.scale(-1,1);
 c.drawImage(img,(l+2)*scale,(ys[j]+2)*scale,(w-4)*scale,(h-4)*scale,-w*ratio/2,-h*ratio,w*ratio,h*ratio);
 c.restore();return true;
}
const pick=(a,t)=>a[Math.min(a.length-1,Math.floor(Math.max(0,t)*a.length))];
export function perform(c,form,dir,clip,t,x,y,size){
 if(paintStride(c,atlas,form,dir,clip,t,x,y,size))return true;
 const sheet=allySheets[form],row=rows[form];
 if(sheet){
  const img=atlas(sheet);
  return !!img&&act(c,img,sheet,dir,clip==='walk'&&(dir===0||dir===3)?'idle':clip,t,x,y,size);
 }
 if(row==null)return false;
 // 4열 원화의 접촉·낙하를 기존 네 방향 중간 동작과 연결한다.
 const col=clip==='idle'?0:clip==='fall'&&t>.52?3:
  clip==='walk'&&dir%3&&t<.16?1:['attack','special'].includes(clip)&&t>.38&&t<.74?2:-1;
 return col>=0&&frame(c,row===3?'cast':'shades',row*4+col,dir===1,x,y+size*.04,size*.86);
}
// 카페 방어전에서는 원정 모듈을 로드하지 않는다.
export function shadowActor(c,form,dir,clip,t,x,y,size){
 const pose=clip==='fall'?(t<.32?1:3):clip==='attack'?pick([0,1,2,2,1],t):
   clip==='walk'?pick([0,1,1,0],t):clip==='hit'?1:0;
 return frame(c,'shades',rows[form]*4+pose,dir<0,x,y+size*.04,size);
}
const infected={shambler:0,runner:1,brute:2,spitter:2,splitter:3,gunner:3,hulk:3,boss1:4};
// 원본 6컷에서 디딤과 준비 자세를 가져오고 새 시트가 보폭·접촉·낙하를 잇는다.
export function zombie(c,id,dir,clip,t,x,y,size,image){
 const original=clip==='idle'||clip==='guard'||clip==='attack'&&t<.55||clip==='walk'&&t>.36&&t<.55;
 if(image&&(original||!atlas('horde'))){
  const cell=image.naturalHeight;
  const i=clip==='attack'?3+Math.min(2,Math.floor(6*t)):clip==='walk'?1:t<.5?0:2;
  c.save();c.translate(x,y);if(dir<0)c.scale(-1,1);
  c.drawImage(image,cell*i,0,cell,cell,-size/2,-size*(cell-4)/cell,size,size);
  c.restore();return true;
 }
 const col=clip==='fall'?(t<.32?3:4):clip==='hit'?3:clip==='attack'?2:t<.5?0:1;
 return frame(c,'horde',infected[id]*5+col,dir<0,x,y+size*.06,size*(id==='boss1'?1.04:.94));
}
