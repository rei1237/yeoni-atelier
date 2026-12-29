import {talkingFrame} from '../render/sprite-renderer.js';
import {vitality} from './vitals.js';
import {crest,star,secretDesign,secretEmblem} from './secret-motifs.js';

// 판정·난수 없이 확정된 전투 기록을 읽는다. 같은 명령은 항상 같은 궤적이다.
const tau=Math.PI*2;
export const secretInk=id=>secretDesign(id).ink;
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
export function secretSummary(art,defenderHp){
 const total=rows=>rows.reduce((sum,r)=>sum+r.amount,0);
 const parts=[art.hits.length>1?'적 '+art.hits.length+'명 · 총 피해 '+total(art.hits):'피해 '+total(art.hits)];
 if(art.heals.length)parts.push('동료 회복 +'+total(art.heals));
 if(art.shields.length)parts.push('아군 '+art.shields.length+'명 보호막');
 if(art.job==='neo'&&defenderHp>art.hits[0].amount)parts.push('이동 봉쇄');
 return parts.join('　·　');
}

function circle(c,r){
 c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
}
function halo(c,ink,range){
 const glow=c.createRadialGradient(0,0,0,0,0,range);
 glow.addColorStop(0,'#fff8db');glow.addColorStop(.52,ink+'ac');glow.addColorStop(1,ink+'00');
 c.fillStyle=glow;c.fillRect(-range,-range,range*2,range*2);
}
function seal(c,id,t,ink){
 c.save();
 c.strokeStyle='#ffe6a8bc';c.lineWidth=.005;
 circle(c,1);circle(c,.96);circle(c,.68);
 crest(c,id,t,ink);
 c.rotate(-t*.32);
 for(let i=0;i<12;i++){
  c.rotate(tau/12);
  star(c,0,-.98,i%3===0?.115:.061,'#ffe6a8');
 }
 c.setLineDash([.012,.058]);c.lineWidth=.026;c.strokeStyle='#ffecbb90';
 circle(c,.906);
 c.restore();
}
function shower(c,id,t,ink,count){
 for(let i=0;i<count;i++){
  const a=i*2.4;
  const p=(i*.63+t*.87)%1;
  const r=.81+p*(.6+i%4*.2);
  c.save();
  c.translate(r*Math.cos(a),r*Math.sin(a)+p*p*.23);
  c.rotate(i*.23+p*4);c.globalAlpha*=Math.sin(p*Math.PI);
  const color=i%3?ink:'#ffefb1';
  if(['yeoni','museong','raven'].includes(id)&&i%3){
   c.fillStyle=color;c.beginPath();c.ellipse(0,0,.056,.021,0,0,tau);c.fill();
  }else star(c,0,0,.05,color);
  c.restore();
 }
}

const jobs={yeoni:'광역',neo:'봉쇄',luna:'회복',yun:'수호'};
export function revealSecret(flash,u,art,portrait,quiet){
 const {ink,shade,deep}=secretDesign(u.id);
 const hp=u.hp-art.cost;
 flash.dataset.scene='secret';
 flash.innerHTML='<div class="secret-stage" style="--bloom:'+ink+';--shade:'+shade+';--deep:'+deep+'">'+
  '<canvas aria-hidden="true"></canvas><div class="secret-portrait">'+portrait(u)+'</div>'+
  '<div class="secret-verse"><div class="secret-author">'+secretEmblem(u.id)+u.name+' · '+jobs[art.job]+' 필살기</div>'+
  '<strong class="'+(art.name.length>5?'long-title':'')+'">'+art.name+'</strong>'+
  '<p>'+art.line+'</p><div class="secret-cost">HP　'+u.hp+' → '+hp+'　<span>−'+art.cost+'</span>'+
  vitality(u,'secret-health',hp,hp)+'</div></div></div>';
 const canvas=flash.querySelector('canvas'),c=canvas.getContext('2d');
 const actor=flash.querySelector('.secret-portrait'),verse=flash.querySelector('.secret-verse');
 const face=actor.querySelector('.speaking'),gauge=flash.querySelector('.secret-health i');
 let drawn=false;
 return {
  frame(t){
   const w=canvas.clientWidth,h=canvas.clientHeight;
   if(!c||!w||!h)return null;
   const dpr=Math.min(2,devicePixelRatio,Math.sqrt(2200000/(w*h)));
   const cw=Math.round(w*dpr),ch=Math.round(h*dpr);
   if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
   else if(quiet&&drawn)return null;
   drawn=true;
   const p=quiet?.52:t,vertical=w<=h;
   const rise=1-smooth(p/.19),release=smooth((p-.85)/.15);
   if(!quiet){
    if(face){
     const expression=p>.08&&p<.15?1:p>.21&&p<.84?[2,3,2,0,2,3,2,0][Math.floor(p*16)%8]:0;
     face.style.objectPosition=talkingFrame(face.dataset.voice,expression)*100/3+'% center';
    }
    actor.style.transform='translateY('+rise*5+'%) scale('+(1-.08*rise+.03*release)+')';
    verse.style.transform='translateY('+rise*4+'%)';
    gauge.style.width=100*(u.hp-art.cost*smooth((p-.13)/.29))/u.maxHp+'%';
   }
   const r=(vertical?Math.min(.44*w,.245*h):Math.min(.226*w,.429*h))*(1-.15*rise+.07*release);
   c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
   c.translate(w*(vertical?.5:.28),h*(vertical?.293:.5));c.scale(r,r);
   halo(c,ink,1.5);seal(c,u.id,p,ink);shower(c,u.id,p,ink,34);
   return null;
  },
  close(){canvas.width=canvas.height=0;flash.replaceChildren();delete flash.dataset.scene}
 };
}

// 손에서 출발해 타격점에 닿는 궤적. 화면 크기와 무관하게 인물 크기를 단위로 쓴다.
function lift(id,p){
 const arc=Math.sin(Math.PI*p);
 switch(id){
  case 'neo':return .27*arc;
  case 'luna':return .5*arc;
  case 'yun':return -.32*arc;
  case 'luna_sis':return .12*Math.sin(p*tau);
  case 'moka':return .16*Math.sin(p*tau*2);
  case 'solv':return -.12*arc;
  case 'bambi':return .26*Math.sin(p*tau);
  case 'lune':return .52*arc*p;
  case 'museong':return -.38*Math.min(1,arc*3);
  case 'raven':return .34*arc*(1-p);
  case 'seohanbi':return -.31*arc*p;
  default:return .19*arc;
 }
}
function ribbon(c,id,x,y,origin,size,p,ink){
 const point=q=>[origin+(x-origin)*q,y-size*lift(id,q)];
 c.save();c.lineCap='round';
 for(let k=0;k<15;k++){
  const a=p-k*.031,b=Math.max(0,a-.031);
  if(a<=0)break;
  const [ax,ay]=point(a);
  c.globalAlpha=(1-k/15)*.85;
  c.lineWidth=size*(.038-.002*k);c.strokeStyle=k%3?ink:'#ffecbb';
  c.beginPath();c.moveTo(ax,ay);c.lineTo(...point(b));c.stroke();
  if(k%3===1)star(c,ax,ay+(k%2?.08:-.08)*size,.043*size);
 }
 c.restore();
}
// 회복은 다른 동료에게만 닿으므로 시전자 HP에 회복 수치가 뜨지 않는다.
function support(c,art,t,origin,y,size,ink){
 if(!art?.shields.length&&!art?.heals.length)return;
 c.save();c.translate(origin,y);c.scale(size,size);
 c.globalAlpha=.85*Math.sin(t*Math.PI);
 c.lineWidth=.014;c.strokeStyle=ink;
 if(art.shields.length){
  c.beginPath();c.moveTo(0,-.54);c.lineTo(.43,-.38);
  c.quadraticCurveTo(.43,.28,0,.49);c.quadraticCurveTo(-.43,.28,-.43,-.38);
  c.closePath();c.fillStyle=ink+'2e';c.fill();c.stroke();
  star(c,.4,-.36,.11);star(c,-.4,-.36,.11);
 }else{
  c.strokeStyle='#abffce';
  for(let i=0;i<6;i++)star(c,i%2?.29:-.29,.38-.84*((i*.17+t)%1),.081,'#c5ffe7');
  c.beginPath();c.ellipse(0,.4,.38,.08,0,0,tau);c.stroke();
 }
 c.restore();
}

export function secretImpact(c,id,t,impact,size,x,y,origin,art,quiet=false){
 const ink=secretInk(id);
 const p=impact?1:smooth((t-.12)/.88);
 if(!p)return;
 const glow=impact?1-smooth(t):p;
 const r=size*(impact?.37+.34*Math.sqrt(t):.04+.33*p);
 if(impact&&!quiet)support(c,art,t,origin,y,size,ink);
 if(!impact&&!quiet)ribbon(c,id,x,y,origin,size,p,ink);
 c.save();c.translate(origin+(x-origin)*p,y-(quiet?0:size*lift(id,p)));
 c.scale(r,r);
 c.globalAlpha*=glow;
 c.save();c.globalAlpha*=impact?.54:.84;halo(c,ink,1.45);c.restore();
 c.shadowColor=ink;c.shadowBlur=quiet?0:4;
 crest(c,id,p+(impact?t:0),ink);
 if(impact&&!quiet)shower(c,id,t,ink,19);
 c.restore();
}
