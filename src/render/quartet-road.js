import {EIGHTH} from '../data/quartet.js';

export const colors=['#74e4ff','#ffbc72','#ff93c3','#bc9cff'];
export const tau=Math.PI*2;
export function box(c,x,y,w,h,r,color){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();
}
export function star(c,x,y,r){
 c.beginPath();c.moveTo(x,y-r);
 c.quadraticCurveTo(x+r*.12,y-r*.12,x+r,y);
 c.quadraticCurveTo(x+r*.12,y+r*.12,x,y+r);
 c.quadraticCurveTo(x-r*.12,y+r*.12,x-r,y);
 c.quadraticCurveTo(x-r*.12,y-r*.12,x,y-r);c.fill();
}
export function line(c,x,y,a,b,color,width){
 c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
export function glow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}

// 원곡의 박 사이에서 위상을 보간한다. 음원이 시작되기 전과 마지막 박 뒤는 가장 가까운 간격으로 잇는다.
export function beatAt(beats,ms){
 if(!beats?.length)return ms/(2*EIGHTH);
 if(beats.length===1)return (ms-beats[0])/(2*EIGHTH);
 let lo=0,hi=beats.length-1;
 while(hi-lo>1){
  const mid=(lo+hi)>>1;
  if(beats[mid]<=ms)lo=mid;else hi=mid;
 }
 return lo+(ms-beats[lo])/Math.max(1,beats[hi]-beats[lo]);
}

export function geometry(w,h){
 const top=Math.min(h*.34,w*.43),judge=h-Math.min(30,h*.085),lane=w/4;
 // 원근은 가로에만 적용한다. 시간당 낙하 거리와 판정선의 실제 건반 좌표는 변하지 않는다.
 const scale=y=>.64+.36*Math.max(0,Math.min(1,(y-top)/(judge-top)));
 const x=(key,y)=>w*.5+(key-2)*lane*scale(y);
 return {w,h,top,judge,lane,x,scale};
}

function strip(c,g,key,left,right,y,bottom,color){
 const {x}=g;
 c.beginPath();c.moveTo(x(key+left,y),y);c.lineTo(x(key+right,y),y);
 c.lineTo(x(key+right,bottom),bottom);c.lineTo(x(key+left,bottom),bottom);
 c.closePath();c.fillStyle=color;c.fill();
}

// 무대 크기가 바뀔 때만 정적인 별과 오선, 가장자리를 그린다.
export function roadBackdrop(c,g){
 const {w,h,top,judge,lane,x}=g;
 const sky=c.createLinearGradient(0,top,0,h);
 sky.addColorStop(0,'#5e356b');sky.addColorStop(.38,'#26234f');sky.addColorStop(1,'#12102c');
 c.fillStyle=sky;c.fillRect(0,top,w,h-top);
 for(let side=0;side<2;side++){
  const sign=side?1:-1;
  glow(c,w*side,top+w*.06,w*.22,side?'#ff8dbb9c':'#84e7ff9c');
  for(let i=0;i<46;i++){
   const y=top+((i*37)%47)/47*(judge-top),a=x(side*4,y);
   c.fillStyle=i%5?'#fff6e4a0':'#fff3b2';
   star(c,a+sign*(5+((i*29)%43)/43*Math.abs(w*side-a)),y,i%5?1.4:3.8);
  }
  for(let i=0;i<6;i++){
   const a=x(side*4,top)+sign*(5+i*4);
   line(c,a,top,w*side+sign*(5+i*3),judge,'#ffe8ffa6',i? .6:1.6);
  }
 }
 for(let i=0;i<4;i++){
  const tint=colors[i],gradient=c.createLinearGradient(0,top,0,judge);
  gradient.addColorStop(0,i%2?'#35223f':'#25213e');
  gradient.addColorStop(.6,i%2?'#19162f':'#131930');gradient.addColorStop(1,'#10162e');
  strip(c,g,i,0,1,top,judge,gradient);
  const side=c.createLinearGradient(0,top,0,judge);
  side.addColorStop(0,tint+'20');side.addColorStop(.5,tint+'03');side.addColorStop(1,tint+'33');
  strip(c,g,i,.02,.98,top,judge,side);
  line(c,x(i+.5,top),top,x(i+.5,judge),judge,tint+'0d',1);
  for(const n of [.04,.96])line(c,x(i+n,top),top,x(i+n,judge),judge,tint+'1c',1);
 }
 for(let j=0;j<=4;j++){
  const rim=j===0||j===4;
  line(c,x(j,top),top,j*lane,judge,rim?'#1c123e':'#dad6ff44',rim?7:1);
  if(rim)line(c,x(j,top),top,j*lane,judge,j?'#ffaad5':'#a6edff',2.8);
 }
 c.fillStyle='#121026';c.fillRect(0,judge,w,h-judge);
 for(let i=0;i<4;i++){
  const left=i*lane,mid=left+lane/2,tint=colors[i];
  box(c,left+3,judge-4,lane-6,8,4,tint);
  box(c,left+5,judge-2,lane-10,3,2,'#fffbe8');
  for(let j=0;j<5;j++){
   box(c,mid+(j-2)*lane*.13-lane*.045,judge+10,lane*.09,3,1,tint+'8a');
  }
  c.fillStyle='#211933';c.beginPath();c.arc(mid,judge,11,0,tau);c.fill();
  c.strokeStyle=tint;c.lineWidth=2;c.stroke();c.fillStyle=tint;star(c,mid,judge,9);
 }
}

function noteHead(c,x,y,width,height,color,hold){
 const half=width/2;
 box(c,x-half-1,y-height*.5-1,width+2,height+4,height*.5,'#0c0a23');
 const enamel=c.createLinearGradient(0,y-height/2,0,y+height/2);
 enamel.addColorStop(0,'#fffdea');enamel.addColorStop(.3,color);enamel.addColorStop(.74,color);enamel.addColorStop(1,'#806090');
 box(c,x-half,y-height*.5,width,height,height*.5,enamel);
 line(c,x-half*.81,y-height*.2,x+half*.81,y-height*.2,'#ffffffbf',1.4);
 for(const direction of [-1,1]){
  const offset=x+width*.27*direction;
  c.beginPath();c.moveTo(offset-3,y-1);c.lineTo(offset,y+2);c.lineTo(offset+3,y-1);
  c.strokeStyle='#2319357d';c.lineWidth=1.7;c.stroke();
 }
 if(hold){
  c.beginPath();c.arc(x,y,height*.43,0,tau);c.strokeStyle='#452d57';c.lineWidth=2;c.stroke();
 }else{
  c.fillStyle='#3e255a';star(c,x,y,height*.67);c.fillStyle='#fffdea';star(c,x,y,height*.46);
 }
}

export function drawNotes(c,g,play,now,travel,pressed,first,reduce){
 const {x,scale,top,judge,w,h,lane}=g;
 const yFor=t=>judge-(t-now)*(judge-top)/travel;
 const {beats,notes}=play.chart;
 c.save();c.beginPath();c.rect(0,top,w,h-top);c.clip();
 if(!reduce){
  const start=Math.max(0,Math.ceil(beatAt(beats,now)));
  for(let n=start;;n++){
   const at=beats?.length?beats[n]:n*2*EIGHTH;
   if(at==null||at>now+travel)break;
   const y=yFor(at),bar=n%4===0;
   line(c,x(0,y),y,x(4,y),y,bar?'#e6dcff36':'#b0d7ff20',bar?1.7:1);
   if(bar){c.fillStyle='#fff0bf';star(c,x(0,y),y,4);star(c,x(4,y),y,4)}
  }
 }
 for(let i=0;i<4;i++)if(pressed.has(i)){
  const start=judge-(judge-top)*.56;
  const glow=c.createLinearGradient(0,start,0,judge);
  glow.addColorStop(0,colors[i]+'00');glow.addColorStop(1,colors[i]+'99');
  strip(c,g,i,.02,.98,start,judge,glow);
  box(c,lane*i+3,judge-4,lane-6,8,4,'#fffde4');
 }
 for(let j=first;j<notes.length;j++){
  const n=notes[j],phase=play.states[n.id].phase;
  if(phase==='ended'||phase==='failed')continue;
  const y=phase==='pending'?yFor(n.at):judge;
  if(y<top-15)break;
  const tail=n.end==null?y:Math.max(top-10,yFor(n.end));
  if(tail>h+16)continue;
  const i=n.lane,mid=x(i+.5,y),tint=colors[i],width=lane*.83*scale(y);
  if(tail<y){
   strip(c,g,i,.29,.71,tail,y,tint+'99');
   strip(c,g,i,.42,.58,tail,y,tint+'d6');
   line(c,x(i+.5,tail),tail,mid,y,'#fffbe0',2.5);
   const length=lane*.42*scale(tail);
   box(c,x(i+.5,tail)-length/2,tail-3,length,6,3,tint);
  }
  if(notes[j+1]?.at===n.at){
   const other=x(notes[j+1].lane+.5,y);
   line(c,mid,y,other,y,'#ffeaa2',2.5);
   c.fillStyle='#fffde5';star(c,(mid+other)/2,y,5);
  }
  noteHead(c,mid,y,width,Math.max(9,Math.min(19,lane*.18,travel>1900?12:18)*scale(y)),tint,n.end!=null);
 }
 c.restore();
}

// 한 프레임에 두 개 이상 맞아도 각 레인의 파동이 별도로 끝날 때까지 그린다.
export function responses(c,g,play,reduce){
 const {lane,judge,top}=g;
 const recent=play.recent?.length?play.recent:play.last?[play.last]:[];
 c.save();c.lineCap='round';
 for(const hit of recent){
  const t=(play.time-hit.at)/340;
  if(t<0||t>=1)continue;
  const x=(hit.lane+.5)*lane,miss=hit.judge==='Miss';
  const tint=miss?'#fd738b':colors[hit.lane];
  c.globalAlpha=1-t;
  if(miss||reduce){
   box(c,x-lane*.42,judge-4,lane*.84,8,4,tint);
   if(miss)for(const d of [-1,1])line(c,x-7,judge-6*d,x+7,judge+6*d,'#fff4ed',3);
   continue;
  }
  const ease=1-(1-t)**3,blast=Math.min(lane*.58,75);
  glow(c,x,judge,blast,'#fff7cbcd');
  for(let j=0;j<2;j++){
   c.beginPath();c.ellipse(x,judge,(.15+ease*(.85-j*.27))*blast,3+ease*(13-j*4),0,0,tau);
   c.strokeStyle=j?'#fffbe5':tint;c.lineWidth=3-j;c.stroke();
  }
  for(let i=-3;i<=3;i++){
   const a=i*.43,dist=Math.min(blast, (judge-top)*.39)*(1.25+.23*Math.cos(i*3));
   const dx=Math.sin(a)*dist*.7,dy=-Math.cos(a)*dist;
   const u=x+dx*ease,v=judge+dy*ease;
   const color=i%2?tint:'#fffbd6';
   line(c,u-dx*.24*(1-t),v-dy*.24*(1-t),u,v,color,2);
   c.fillStyle=color;star(c,u,v,(1-t)*5+1.5);
  }
 }
 c.restore();
}
