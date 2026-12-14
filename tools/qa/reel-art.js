import {clips,offset} from '../../src/rpg/reels.js';
import {drawFoe,foePose} from '../../src/rpg/foes.js';
import {imageFor,hdImageFor} from '../../src/render/assets.js';
import {stridePlan} from '../../src/rpg/stride.js';
import {drawWalker} from '../../src/rpg/walk-paint.js';
const pi=Math.PI,angle=[pi/2,pi,0,-pi/2],dx=[0,-1,1,0],dy=[1,0,0,-1];
const colors=['#f6c16a','#84ede8','#f7a8cb','#a4d8ff','#fbb67c','#beacff'];
function frame(c,u,dir,clip,i,n){
 const loop=clip==='idle'||clip==='walk',t=i/(loop?n:n-1),pulse=Math.sin(t*2*pi),arc=Math.sin(pi*t);
 const walk=clip==='walk',hit=clip==='hit',guard=clip==='guard',fall=clip==='fall'?t:0;
 const magic=clip==='special',cast=magic||clip==='attack';
 const strike=cast?(t<.28?-.23*Math.sin(t/.28*pi):Math.sin((t-.28)/.72*pi)**2):0;
 const hurt=hit?Math.sin(2*pi*t)*(1-t):0;
 const ink=u.enemy?'#dfa3fa':colors[u.form.charCodeAt(1)%colors.length];
 const actor=u.actor&&'actors/'+u.form,src=actor&&(hdImageFor(actor,3)||imageFor(actor));
 c.save();c.translate(80,139);
 if(!src){
  if(actor)throw Error(actor);
  const p={...foePose(16+dir,0),fall,hurt,strike,flap:loop?pulse:arc-strike-1.2*fall,step:walk?pulse:.13*pulse};
  c.translate(0,guard?9*arc:walk?-3*Math.abs(pulse):clip==='idle'?-1.7*pulse:0);
  c.scale(1,1-(guard?.09*arc:0));drawFoe(c,u.form,p,u.raid);
 }else if(walk){
  const plan=stridePlan(u.form,[[0,0],[dx[dir],dy[dir]]]);
  const s=plan.at(.5);
  Object.assign(s,{phase:2*t,beat:(2*t)%1,frame:i>>1,action:1,moving:1,lift:Math.abs(pulse)*4,load:0,ready:0,land:0});
  c.scale(1.2,1.2);c.translate(0,-34);drawWalker(c,src,u,s);
 }else{
  const swipe=u.form==='neo_cat'&&cast;
  const image=swipe?(hdImageFor('actors/neo_cat_attack',3)||imageFor('actors/neo_cat_attack')):src;
  const w=image.width/4,h=image.height/4;
  const pose=cast?Math.min(3,Math.floor(t*4)):guard?2:hit||fall?3:1;
  const bend=guard?arc:.7*fall;
  c.translate(dx[dir]*(strike*11-10*hurt),-Math.abs(strike)*(magic?12:6)+4*bend+fall*4);
  c.rotate((dx[dir]||1)*(.13*strike-.19*hurt-.13*bend-.63*fall));
  c.scale(1+.04*bend,1-.12*bend-.52*fall+(clip==='idle'?.016*pulse:0));
  c.drawImage(image,w*pose,dir*h,w,h,swipe?-79:-63,-122,swipe?158:126,swipe?132:126);
 }
 c.restore();
 if(fall){
  c.globalCompositeOperation='destination-out';
  const edge=180-205*t,fade=c.createLinearGradient(0,edge-20,0,edge+20);
  fade.addColorStop(0,'#0000');fade.addColorStop(1,'#000');
  c.fillStyle=fade;c.fillRect(0,0,160,160);c.globalCompositeOperation='source-over';
 }
 if(cast||hit||guard||fall){
  c.translate(80,82);c.rotate(angle[dir]);c.globalAlpha=arc;
  c.lineCap='round';c.shadowColor=ink;c.shadowBlur=6;
  if(guard||cast){
   c.strokeStyle=guard?'#cefffc':ink;c.lineWidth=guard?2:4;
   const a=guard?0:(t-.55)*3;
   c.beginPath();c.arc(0,0,60,a-.95,a+.7);c.stroke();
   if(magic){c.rotate(-t*3);c.lineWidth=1.4;c.strokeStyle='#fff4d2';
    for(let j=0;j<2;j++){c.rotate(pi/4);c.strokeRect(-43,-43,86,86)}
   }
  }
  for(let j=0;j<(fall?18:8);j++){
   c.save();c.rotate((fall||hit?j*2.4:j*.2-1)+t);
   c.translate((hit||fall?22+38*t:57)+5*Math.sin(j*9),0);c.rotate(j+t*4);
   c.fillStyle=j%2?ink:'#fff7dd';
   c.beginPath();c.ellipse(0,0,1.8,5.7,.2,0,2*pi);c.fill();c.restore();
  }
 }
}
export function pack(u,dir){
 const d=u.boss?384:256,canvas=document.createElement('canvas');canvas.width=canvas.height=d*8;
 const c=canvas.getContext('2d');c.scale(d/160,d/160);c.imageSmoothingQuality='high';
 for(const [clip,n] of Object.entries(clips))for(let i=0;i<n;i++){
  const k=i+offset[clip];c.save();c.translate(k%8*160,Math.floor(k/8)*160);
  c.beginPath();c.rect(0,0,160,160);c.clip();frame(c,u,dir,clip,i,n);c.restore();
 }
 const result=canvas.toDataURL('image/webp',.93).split(',')[1];canvas.width=0;return result;
}
