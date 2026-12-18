import {DEST1NOVA_MEMBERS} from '../data/dest1nova-profiles.js';
import {QUARTET_TRACK,EIGHTH} from '../data/quartet.js';

const colors=['#74e4ff','#ffbc72','#ff93c3','#bc9cff'];
export const members=Object.fromEntries(QUARTET_TRACK.members.map((id,i)=>[id,{
 name:DEST1NOVA_MEMBERS.find(member=>member.id===id).name,color:colors[i],
 // 검은 모피를 입은 레이븐과 구별되도록 솔브는 흰색 정장 원화의 상반신을 사용한다.
 art:id==='solv'?'assets/illustrated/portraits/solv@solv_garden.webp':'assets/illustrated/talking/'+(id==='bambi'?'bambi_v2':id)+'.webp',
 crop:id==='solv'?[96,2,160,192]:null
}]));
const beat=2*EIGHTH;
const tau=Math.PI*2;
function box(c,x,y,w,h,r,color){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();
}
function star(c,x,y,r){
 c.beginPath();
 for(let j=0;j<8;j++){
  const a=j*tau/8,d=j%2?r*.32:r;
  c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d);
 }
 c.closePath();c.fill();
}
function band(c,w,h,images,ms,section,reduce){
 const t=reduce?0:ms/beat,lead=QUARTET_TRACK.members.indexOf(section?.member);
 const glow=(1+Math.cos(t*tau))*.5;
 const light=c.createRadialGradient(w*.5,h*.72,0,w*.5,h*.72,w*.6);
 light.addColorStop(0,'#965486');light.addColorStop(.55,'#4b376a');light.addColorStop(1,'#1a1533');
 c.fillStyle=light;c.fillRect(0,0,w,h);
 c.save();c.beginPath();c.rect(0,0,w,h);c.clip();
 // 후렴은 네 조명을 함께 켜고 각 솔로 파트에서는 보컬 쪽으로 비춘다.
 for(let j=0;j<4;j++){
  const focus=lead<0||lead===j,color=colors[j],x=w*(j+.5)/4;
  const pivot=x+Math.sin(t*.7+j)*w*.085;
  c.globalAlpha=focus?.76+glow*.18:.32;
  const beam=c.createLinearGradient(0,0,0,h);
  beam.addColorStop(0,'#fff7e4');beam.addColorStop(.14,color+'bd');beam.addColorStop(1,color+'24');
  c.fillStyle=beam;c.beginPath();c.moveTo(pivot-5,0);c.lineTo(pivot+5,0);
  c.lineTo(x+w*.21,h);c.lineTo(x-w*.21,h);c.fill();
  c.fillStyle='#fffbe9';c.beginPath();c.ellipse(pivot,2,9,4,0,0,tau);c.fill();
  for(let k=0;k<6;k++){
   c.fillStyle=k%2?color:'#fff9d1';
   star(c,x+w*Math.sin(k*24+j)*.116,h*(.07+(k*.157+j*.237)%.68),2.8+1.8*Math.sin(t*.8+k));
  }
 }
 c.globalAlpha=1;
 const width=Math.min(w*.25,h*.86);
 for(let i=0;i<4;i++){
  const img=images[i],x=w*(i+.5)/4,active=lead<0||lead===i;
  const size=width*(active?1:.89);
  const y=h*.96-size*1.2+(active?0:h*.02);
  const top=Math.max(2,y);
  const color=colors[i];
  const halo=c.createRadialGradient(x,top+size*.58,0,x,top+size*.58,size*.7);
  halo.addColorStop(0,color);halo.addColorStop(1,color+'00');
  c.fillStyle=halo;c.fillRect(x-size*.7,top-size*.12,size*1.4,size*1.4);
  if(img.naturalWidth){
   const frame=reduce?0:active&&t%1<.38?2:(t+i*1.5)%6<.16?1:0;
   const fw=img.naturalWidth/4;
   const crop=members[QUARTET_TRACK.members[i]].crop||[fw*frame,0,fw,img.naturalHeight];
   c.drawImage(img,...crop,x-size/2,top,size,size*crop[3]/crop[2]);
  }
  if(!active){c.fillStyle='#16113244';c.fillRect(w*i/4,0,w/4,h)}
 }
 // 두 줄의 객석은 건반 위쪽에만 그려서 응원봉이 음표를 가리지 않게 한다.
 const heads=Math.floor(w/19),radius=Math.min(9,h*.07);
 for(let j=0;j<2;j++){
  for(let i=0;i<heads;i++){
   const x=w*(i+.25+j*.5)/heads,y=h-(1.6-j)*radius+Math.sin(i*4+t*Math.PI)*radius*.22;
   c.fillStyle=j?'#151128':'#2d2249';
   c.beginPath();c.ellipse(x,y,radius,radius*1.12,0,0,tau);c.fill();
   c.fillRect(x-radius*1.3,y+radius*.5,radius*2.6,h-y);
   if((i+j)%3!==1){
    c.save();c.translate(x+radius,y);c.rotate(Math.sin(t*Math.PI+i*.45)*.56);
    box(c,-2,-radius*2.1,4,radius*1.6,2,colors[(i+j*2)%4]);
    box(c,-.7,-radius*2,1.4,radius*1.3,1,'#fffbe8');c.restore();
   }
  }
 }
 c.restore();
}

// 건반과 레인의 가운데를 같은 좌표에 고정한다. 표시 보정은 음표에만 적용한다.
export function quartetStage(canvas){
 const c=canvas.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const images=QUARTET_TRACK.members.map(id=>{const image=new Image();image.src=members[id].art;return image});
 let w,h;
 function resize(){
  const d=Math.min(2,devicePixelRatio||1);
  if(w===canvas.clientWidth&&h===canvas.clientHeight&&canvas.width===Math.round(w*d))return;
  w=canvas.clientWidth;h=canvas.clientHeight;
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
  c.setTransform(d,0,0,d,0,0);
 }
 const observer=new ResizeObserver(resize);
 observer.observe(canvas);resize();
 function draw(play,ms,travel,pressed,display=0){
  if(!w||!h)return;
  const top=Math.min(h*.34,w*.42),judge=h-Math.min(24,h*.08),lane=w/4;
  const section=play.chart.sections.findLast(s=>s.at<=ms);
  band(c,w,top,images,ms,section,reduce);
  const yFor=at=>judge-(at-ms-display)*(judge-top)/travel;
  for(let i=0;i<4;i++){
   const color=colors[i],left=i*lane;
   c.fillStyle=i%2?'#211a36':'#17172f';c.fillRect(left,top,lane,h-top);
   const beam=c.createLinearGradient(0,top,0,judge);
   beam.addColorStop(0,color+'21');beam.addColorStop(.42,color+'04');beam.addColorStop(1,color+(pressed.has(i)?'aa':'39'));
   c.fillStyle=beam;c.fillRect(left+1,top,lane-2,h-top);
   c.fillStyle=color+'72';c.fillRect(left,top,1,h-top);
   box(c,left+4,judge-2,lane-8,4,2,color);
   c.fillStyle='#fffbd9';star(c,left+lane*.5,judge,pressed.has(i)?12:7);
  }
  c.save();c.beginPath();c.rect(0,top,w,h-top);c.clip();
  for(let t=Math.ceil((ms+display)/beat)*beat;t<=ms+display+travel;t+=beat){
   c.fillStyle=t%(beat*4)?'#ffffff17':'#ffffff32';c.fillRect(0,yFor(t),w,1);
  }
  for(const note of play.chart.notes){
   const {phase}=play.states[note.id];
   if(phase==='ended'||phase==='failed')continue;
   const y=phase==='pending'?yFor(note.at):judge;
   const tail=note.end===null?y:Math.max(top-10,yFor(note.end));
   if(y<top-13||tail>h+14)continue;
   const x=lane*(note.lane+.5),color=colors[note.lane];
   if(tail<y){
    box(c,x-lane*.2,tail,lane*.4,y-tail,7,color+'9c');
    box(c,x-2,tail,4,y-tail,2,'#fff9cf');
    box(c,x-lane*.2,tail-3,lane*.4,6,3,color);
   }
   box(c,x-lane*.42,y-8,lane*.84,16,8,'#0f1029');
   box(c,x-lane*.41,y-7,lane*.82,13,7,color);
   box(c,x-lane*.34,y-5,lane*.68,3,2,'#fffde3');
   c.fillStyle='#fffde3';star(c,x,y,9);
  }
  c.restore();
  const hit=play.last,age=play.time-hit?.at;
  if(!hit||age<0||age>=400)return;
  const x=(hit.lane+.5)*lane;
  c.save();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  if(!reduce&&hit.judge!=='Miss'){
   c.fillStyle=colors[hit.lane];c.globalAlpha=1-age/400;
   for(let j=-2;j<=2;j++)star(c,x+lane*j*.0007*age,judge-age*(.17-.021*j*j),6);
   c.globalAlpha=1;
  }
  const y=top-Math.min(18,top*.24);
  c.font='900 '+Math.min(25,top*.29)+'px AtelierRound,sans-serif';
  c.strokeStyle='#15102e';c.lineWidth=6;c.fillStyle=hit.judge==='Miss'?'#ff9aab':'#fff2b6';
  const text=hit.judge.toUpperCase()+(play.combo?'  × '+play.combo:'  '+('DFJK'[hit.lane]));
  c.strokeText(text,w*.5,y);c.fillText(text,w*.5,y);c.restore();
 }
 return {draw,dispose:()=>observer.disconnect()};
}
