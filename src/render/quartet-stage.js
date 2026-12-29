import {readingFont,numberFont} from './canvas-font.js';
import {DEST1NOVA_MEMBERS} from '../data/dest1nova-profiles.js';
import {QUARTET_TRACK} from '../data/quartet.js';
import {colors,tau,box,star,line,glow,beatAt,geometry,roadBackdrop,drawNotes,responses} from './quartet-road.js';

export const members=Object.fromEntries(QUARTET_TRACK.members.map((id,i)=>[id,{
 name:DEST1NOVA_MEMBERS.find(member=>member.id===id).name,color:colors[i],
 // 검은 모피를 입은 레이븐과 구별되도록 솔브는 흰색 정장 원화의 상반신을 사용한다.
 art:id==='solv'?'assets/illustrated/portraits/solv@solv_garden.webp':'assets/illustrated/talking/'+(id==='bambi'?'bambi_v2':id)+'.webp',
 crop:id==='solv'?[96,2,160,192]:null
}]));

function concertHall(c,g){
 const {w,top:h}=g;
 const night=c.createLinearGradient(0,0,0,h);
 night.addColorStop(0,'#161332');night.addColorStop(.58,'#473267');night.addColorStop(1,'#913f77');
 c.fillStyle=night;c.fillRect(0,0,w,h);
 glow(c,w/2,h*.65,w*.38,'#ff7d9c77');
 for(let i=0;i<4;i++){
  const x=w*(i+.5)/4,color=colors[i];
  glow(c,x,h*.56,Math.min(w*.2,h*.8),color+'a8');
  // 조명대 안쪽 반원과 두 줄의 미등
  for(let n=0;n<2;n++){
   const r=Math.min(w*.115,h*.53)-n*4;
   if(r<0)continue;
   c.beginPath();c.arc(x,h*.63,r,Math.PI,tau);
   c.strokeStyle=n?'#ffe8b9a1':color;c.lineWidth=n?1:2;c.stroke();
   if(n)continue;
   c.fillStyle='#fff5c9';
   for(let k=0;k<=12;k++)star(c,x+r*Math.cos(k*Math.PI/12),h*.63-r*Math.sin(k*Math.PI/12),2.8);
  }
 }
 c.fillStyle='#eee3ff9e';
 for(let n=0;n<60;n++)star(c,w*((n*31)%61)/61,h*((n*7)%53)/64,n%5===0?2.4:1.1);
 for(let i=0;i<36;i++){
  const x=w*(i+.5)/36;
  box(c,x-2,1.5,4,2,1,i%3?'#ffddae':'#d4bcff');
 }
}

function lightShow(c,w,h,t,lead,reduce){
 const pulse=reduce?.4:Math.pow((1+Math.cos(t*tau))*.5,3);
 c.save();c.lineCap='round';
 // 4박마다 좌우로 교차하는 레이저. 맨 앞 객석이나 판정선을 지나지 않는다.
 for(let side=0;side<2;side++){
  const x=w*side,direction=side?-1:1;
  const sweep=reduce?0:Math.sin(t*Math.PI/4)*.09;
  for(let k=0;k<5;k++){
   const tx=x+w*direction*(.21+.117*k+sweep),color=colors[side?3:0];
   line(c,x,h*.84,tx,0,color+'28',5);
   line(c,x,h*.84,tx,0,color+'a2',1);
  }
 }
 for(let i=0;i<4;i++){
  const active=lead<0||lead===i,x=w*(i+.5)/4,color=colors[i];
  const start=x+Math.sin((t+i*2)*Math.PI/4)*w*.07;
  const spread=w*(active?.18:.095);
  const beam=c.createLinearGradient(0,0,0,h);
  beam.addColorStop(0,'#fff7e7');beam.addColorStop(.15,color+'ca');beam.addColorStop(1,color+'08');
  c.globalAlpha=active?.76+pulse*.18:.4;
  c.fillStyle=beam;c.beginPath();c.moveTo(start-5,4);c.lineTo(start+5,4);
  c.lineTo(x+spread,h);c.lineTo(x-spread,h);c.fill();
  c.globalAlpha=1;
  glow(c,start,6,active?24:15,color);
  box(c,start-7,2,14,4,2,'#fffbe7');
  // 무대 양끝의 조명은 일정한 음량을 추측하지 않고 박자 신호로 작동한다.
  for(let k=0;k<6;k++){
   const level=.14+Math.sin(i*3+k*13+t*Math.PI*.5)*.09+pulse*.12;
   const px=w*(i+(k+.5)/6)/4;
   c.fillStyle=color+'75';c.fillRect(px-w/72,h*(.88-level),w/36,h*level);
  }
 }
 c.restore();
}

function singers(c,w,h,t,images,lead,reduce){
 const width=Math.min(w*.25,h*.84);
 for(let i=0;i<4;i++){
  const image=images[i],x=w*(i+.5)/4,active=lead<0||lead===i;
  if(!image.naturalWidth)continue;
  const size=width*(active?1:.91);
  const y=Math.max(1,h*.975-size*1.2+(active?0:h*.025));
  const phase=t-Math.floor(t);
  const frame=reduce?0:active&&phase<.38?2:Math.abs((t+i*1.5)%6)<.16?1:0;
  const fw=image.naturalWidth/4;
  const crop=members[QUARTET_TRACK.members[i]].crop||[fw*frame,0,fw,image.naturalHeight];
  if(active)glow(c,x,y+size*.51,size*.64,'#fff2cda3');
  c.globalAlpha=active?1:.85;
  c.drawImage(image,...crop,x-size/2,y,size,size*crop[3]/crop[2]);
  c.globalAlpha=1;
  if(active){
   const d=size*.41;
   c.fillStyle='#ffefbc';
   star(c,x-d,y+size*.37,4+Math.cos(t*Math.PI)*1.6);
   star(c,x+d,y+size*.65,5-Math.cos(t*Math.PI)*1.6);
  }
 }
}

function audience(c,w,h,t,chorus){
 const heads=Math.max(12,Math.floor(w/18)),r=Math.min(9,h*.064);
 c.save();c.lineCap='round';
 for(let row=0;row<2;row++){
  for(let i=0;i<heads;i++){
   const x=w*(i+.28+row*.5)/heads;
   const swing=Math.sin(i*.36+t*Math.PI);
   const y=h-(1.85-row)*r+Math.sin(i*4+t*Math.PI)*r*.22;
   c.fillStyle=row?'#151128':'#382952';
   c.beginPath();c.ellipse(x,y,r,r*1.15,0,0,tau);c.fill();
   c.fillRect(x-r*1.25,y+r*.5,r*2.5,h-y);
   if((i+row)%3===1)continue;
   const hand=x+r*(1+swing*.45),tip=hand+r*swing;
   const high=y-r*(chorus?2.56:1.8);
   line(c,x,y+r,hand,y-r*.35,'#1c132e',4);
   line(c,hand,y-r*.35,tip,high,colors[(i+row*2)%4],4);
   line(c,hand,y-r*.35,tip,high,'#fffdeb',1.5);
  }
 }
 c.restore();
}

function judgement(c,g,play,reduce){
 const hit=play.last,age=play.time-hit?.at;
 if(!hit||age<0||age>460)return;
 const {w,top}=g;
 const miss=hit.judge==='Miss';
 const paint=({Perfect:'#ffecb4',Great:'#99ffde',Good:'#c3dcff',Miss:'#ff9aa7'})[hit.judge]||'#ffffff';
 const font=Math.min(22,Math.max(13,top*.14),w*.053);
 const jump=reduce?0:Math.max(0,1-age/130);
 const label=hit.judge.toUpperCase();
 const value=miss?'DFJK'[hit.lane]:'×'+play.combo;
 c.save();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
 c.font=readingFont(font);
 const labelW=c.measureText(label).width+font;
 const valueFont=miss?readingFont(font):numberFont(font);
 c.font=valueFont;
 const valueW=Math.max(2.2*font,c.measureText(value).width+font);
 const left=-(labelW+valueW)/2;
 c.translate(w/2,top-font*.88);c.scale(1+jump*.06,1+jump*.06);
 c.globalAlpha=reduce?1:Math.min(1,(460-age)/90);
 box(c,left,-font*.76,-2*left,font*1.52,font*.76,'#20112ff5');
 c.strokeStyle=paint;c.lineWidth=1.5;c.stroke();
 box(c,left+labelW,-font*.7,valueW,font*1.4,font*.7,paint);
 c.font=readingFont(font);c.fillStyle=paint;c.fillText(label,left+labelW/2,1);
 c.font=valueFont;c.fillStyle='#311e40';c.fillText(value,left+labelW+valueW/2,1);
 for(const d of [-1,1]){
  c.fillStyle=paint;star(c,d*(font*.63-left),0,font*.43);
  line(c,d*(font*1.2-left),0,d*(font*1.9-left),0,paint,2);
  if(!reduce&&play.combo>0&&play.combo%10===0){
   for(let n=0;n<5;n++){
    const t=age/460;
    c.fillStyle=colors[n%4];
    star(c,d*(font*(.8+n*.28)+t*(w*.23)-left),-top*t*(1.6-.28*n-t*.8),4*(1-t));
   }
  }
 }
 c.restore();
}

export function quartetStage(canvas){
 const c=canvas.getContext('2d');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const images=QUARTET_TRACK.members.map(id=>{const image=new Image();image.src=members[id].art;return image});
 const still=document.createElement('canvas');
 let g,ratio,first=0,current;
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const d=Math.min(2,devicePixelRatio||1);
  if(g?.w===w&&g.h===h&&ratio===d)return;
  g=geometry(w,h);ratio=d;
  still.width=canvas.width=Math.round(w*d);still.height=canvas.height=Math.round(h*d);
  if(!w||!h)return;
  const backdrop=still.getContext('2d');backdrop.setTransform(d,0,0,d,0,0);
  concertHall(backdrop,g);roadBackdrop(backdrop,g);
 }
 const observer=new ResizeObserver(resize);
 observer.observe(canvas);resize();
 function draw(play,ms,travel,pressed,display=0){
  if(!g.w||!g.h)return;
  const {w,top}=g,reduce=motion.matches;
  const section=play.chart.sections.findLast(part=>part.at<=ms);
  const lead=QUARTET_TRACK.members.indexOf(section?.member);
  const t=reduce?0:beatAt(play.chart.beats,ms);
  c.resetTransform();c.drawImage(still,0,0);c.setTransform(ratio,0,0,ratio,0,0);
  c.save();c.beginPath();c.rect(0,0,w,top);c.clip();
  lightShow(c,w,top,t,lead,reduce);
  singers(c,w,top,t,images,lead,reduce);
  audience(c,w,top,t,lead<0);
  c.restore();
  if(current!==play){first=0;current=play}
  const {notes}=play.chart;
  while(first<notes.length){
   const phase=play.states[notes[first].id].phase;
   if(phase!=='ended'&&phase!=='failed')break;
   first++;
  }
  drawNotes(c,g,play,ms+display,travel,pressed,first,reduce);
  responses(c,g,play,reduce);
  judgement(c,g,play,reduce);
 }
 return {draw,dispose(){observer.disconnect();still.width=still.height=0;current=null}};
}
