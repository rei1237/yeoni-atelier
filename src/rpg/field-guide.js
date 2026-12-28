import {side} from './pointer.js';
import {artImage} from './reels.js';
import {district} from './road.js';
import {pos} from './board.js';
import {objectiveTip} from './operation.js';

const regions=['garden','hill','river','marsh','mine','hunt','keep','eclipse'];
export function vista(id){
 const i=regions.indexOf(district(id));
 return 'background-position:'+i%4*100/3+'% '+Math.floor(i/4)*100+'%';
}
export function fieldArt(field){
 const region=regions.indexOf(district(field));
 const index=region===0&&field!=='garden'?8:region;
 const final=region===7;
 const name=final?'../salon/observatory':!index?'garden':index<=4?'riverside':'moonrise';
 const cell=final?0:Math.max(0,index-1)%4,cols=final?1:index?2:1;
 return {name,cell,cols,margin:!index?.15:final?.12:.135};
}
const images=new Map();
export function scenery(c,s,r,left,top,size,refresh){
 if(typeof Image==='undefined')return false;
 const {name,cell,cols,margin}=fieldArt(s.field);
 if(!images.has(name))images.set(name,artImage(name+'.png'));
 const img=images.get(name);
 if(!img.naturalWidth){
  if(refresh&&!img.complete)img.addEventListener('load',refresh,{once:true});
  return false;
 }
 const sw=img.width/cols,sh=img.height/cols;
 // 길과 건물은 전장 좌표에 고정한다. 축소했을 때만 판 바깥의 그림을 늘려 여백을 채운다.
 const W=s.width*100,H=s.height*100;
 function slices(span,start,length,trim,offset,viewport){
  const edge=length*trim,pad=span*trim/(1-2*trim);
  const bands=[[start+edge,length-2*edge,0,span]];
  if(offset>0){
   const outer=Math.max(pad,(viewport*100/size-span)/2+6);
   bands.push([start,edge,-outer,outer],[start+length-edge,edge,span,outer]);
  }
  return bands;
 }
 const colsX=slices(W,cell%2*sw+2,sw-4,margin,left,r.width);
 const rowsY=slices(H,Math.floor(cell/2)*sh+2,sh-4,.055,top,r.height);
 for(const [sx,w,x,dw] of colsX)for(const [sy,h,y,dh] of rowsY){
  c.drawImage(img,sx,sy,w,h,x,y,dw,dh);
  if(x||y){
   c.fillStyle='#0e203858';c.fillRect(x,y,dw,dh);
  }
 }
 return true;
}
export function guide(s){
 const o=s.operation;
 if(!o)return '';
 const w=o.waves.find(w=>w.status==='waiting'),u=w&&s.units[w.source];
 const line=o.breach?'점령 중 · 입구 탈환':w?w.round+'턴 증원 · '+side(s,w.cells[0]):o.waves.some(w=>w.status==='joined')?'적 증원 도착':'증원 차단';
 const note=w?'신호 · '+u.name:'';
 const trap=o.trap==='hidden'?side(s,o.hide)+' 발자국 · 3칸 내 정찰':'';
 return '<b>'+line+'</b>'+[note,trap].filter(Boolean).map(t=>'<span>'+t+'</span>').join('');
}
export function briefing(s){
 const o=s.operation;
 return '<h2>작전 수첩</h2><p>'+objectiveTip(s)+'</p>'+o.waves.map(w=>'<p><b>'+w.round+'턴 · '+side(s,w.cells[0])+' 진입로'+'</b><br>'+s.units[w.source].name+' · '+({waiting:'신호를 보내기 전에 쓰러뜨리거나 영냥이의 끊기로 막으세요. 세 칸을 모두 막아도 증원은 오지 않아요.',joined:'증원 도착',blocked:'진입로 차단',stopped:'신호 차단'})[w.status]+'</p>').join('')+(o.trap==='hidden'?'<p>'+side(s,o.hide)+'에 발자국이 있어요. 세 칸 안에서 정찰하면 방어하면서 복병을 쫓아냅니다. 바로 옆에서 행동을 마치면 복병이 나와요.</p>':'');
}
export function marker(s,p){
 const o=s.operation;
 if(!o)return;
 if(o.site===p&&o.kind!=='boss'&&!o.carrier)return [o.kind==='defend'?'방어':o.kind==='cargo'?'수송':'구출','#12615e'];
 if(p===o.site&&s.field==='eclipse'&&!o.unsealed)return ['봉인','#713d77'];
 if(p===o.exit&&o.carrier)return ['귀환','#17645a'];
 if(p===o.hide&&o.trap==='hidden')return ['발자국','#85401e'];
 for(const w of o.waves)if(w.status==='waiting'&&w.round<=s.round+1){
  if(pos(s.units[w.source])===p)return ['신호','#aa2843'];
  if(w.cells.includes(p))return ['+'+w.round+'턴','#8b2441'];
 }
}
