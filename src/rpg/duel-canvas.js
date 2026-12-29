import {labelFont} from '../render/canvas-font.js';
import {reaction} from './motion.js';
import {animated} from './reels.js';
import {secretImpact} from './secret-stage.js';
// 원정 시트의 접근, 공격, 필살, 회피, 피격, 쓰러짐 행과 적 HD 동작을 이어 붙인다.
// 단위는 전투원의 한 변 길이. 아군은 항상 왼쪽, 적은 항상 오른쪽을 지킨다.
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>x*x*(3-2*x);
const sweep=t=>Math.sin(t*Math.PI);
const ink={neo:'#63e8ff',yeoni:'#ff71a6',luna:'#cbafff',yun:'#ffae66'};
export function impactPlan(state,t,impact){
 const {attacker:a,defender:d,e,special,skill}=state;
 const elapsed=impact?t:0,foe=a.enemy,cast=a.range>1||a.id==='bell';
 const dodge=!!e.dodge,block=e.amount===0,down=e.amount===d.hp;
 const lunge=impact?1-ease(clamp((t-.17)/.78)):ease(clamp((t-.37)/.63));
 const recoil=dodge?sweep(clamp(elapsed*1.23)):block?0:sweep(elapsed)*(1-elapsed);
 const pose=special?5:skill==='attack'?2:3;
 const index=impact?4+Math.min(3,Math.floor(5*t)):Math.min(3,Math.floor(4*t));
 const hurt=Math.min(7,Math.floor(elapsed*8));
 return {foe,cast,lunge,recoil,dodge,block,down,
  ally:foe?[!impact||block?0:dodge?6:down?8:7,hurt]:[pose,index],
  enemy:foe?[a.id==='bell'?0:2,Math.floor(index/2)]:[0,Math.floor(hurt/2)]};
}
function ellipse(c,x,y,rx,ry,color,angle=0){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);c.fill();
}
function sparkles(c,t,ink,special,petals){
 for(let i=0;i<(special?29:17);i++){
  const a=i*2.4,r=(.1+t*(.84-i%5*.1));
  c.save();c.translate(Math.cos(a)*r,Math.sin(a)*r*.78+.26*t*t);c.rotate(a+t);
  const color=i%3?ink:'#fff1a9';
  if(petals)ellipse(c,0,0,.05,.018,color);
  else{
   c.fillStyle=color;c.beginPath();c.moveTo(.13,0);c.lineTo(-.07,.012);c.lineTo(-.15,0);c.lineTo(-.07,-.012);c.fill();
  }
  c.restore();
 }
}
function trail(c,color,p,cast,special){
 c.save();c.globalAlpha=clamp(1-p);c.globalCompositeOperation='lighter';
 if(cast){
  const orb=c.createRadialGradient(0,0,.025,0,0,.31);
  orb.addColorStop(0,'#fff');orb.addColorStop(.3,color);orb.addColorStop(1,color+'00');
  ellipse(c,0,0,.31,.31,orb);
 }else{
  c.rotate(.28-p*.55);
  for(let i=0;i<(special?4:2);i++){
   c.translate(-.056,.036);c.rotate(.1);
   c.fillStyle=i%2?'#ffe59c':color;
   c.beginPath();c.moveTo(-.77,-.5);c.bezierCurveTo(.3,-.36,.4,.35,-.76,.5);
   c.bezierCurveTo(.25,.34,.1,-.24,-.77,-.5);c.fill();
  }
 }
 c.restore();
}
function strip(c,row,index,x,y,size,alpha){
 const n=row.width/row.height;
 if(!n)return;
 const cell=Math.min(index,n-1)*row.height;
 c.save();c.globalAlpha=alpha;
 c.drawImage(row,cell,0,row.height,row.height,x-size*.57,y-size*.99,size*1.14,size*1.14);
 c.restore();
}
function sprite(c,img,[row,i],enemy,x,y,size,opacity){
 const w=img.width/(enemy?4:8),h=img.height/(enemy?3:10);
 c.save();c.globalAlpha=opacity;c.translate(x,y);
 if(enemy)c.scale(-1,1);
 c.drawImage(img,w*i,h*row,w,h,-size/2,-size*.945,size,size);
 c.restore();
}
export function drawClash(c,w,h,state,t,impact){
 const {actor,monster,attacker,quiet,special,e}=state;
 const {foe,cast,lunge,recoil,dodge,block,down,ally,enemy}=impactPlan(state,t,impact);
 const p=impact?t:0,dir=foe?-1:1,size=Math.min(w*.42,h*.57);
 // 세로 전장에서는 발밑 여백을 남기고 반동이 끝날 때까지 적을 화면 안에 둔다.
 const base=Math.min(h*.81,h*.55+size*.47),margin=Math.max(.24*w,w*.5-size*1.02);
 const room=Math.max(0,margin-size*.52);
 const leap=cast?.07:.16;
 const reach=cast?.08*size:Math.max(0,w-2*margin-size*.86);
 const travel=reach*lunge-(impact?0:sweep(clamp(t*1.7))*.055*size);
 const hit=impact&&!foe&&!block&&!dodge?reaction(p,down):null;
 const retreat=Math.min(room,hit?hit.shift*size:recoil*(dodge?.22:.145)*size);
 const left=margin+(foe?-retreat:travel),right=w-margin+(foe?-travel:retreat);
 const altitude=(cast?sweep(lunge):sweep(lunge*.66))*size*leap;
 const jump=recoil*(dodge?.28:.12)*size;
 const flying=['shade_bat','clock','heukwol_fragment'].includes(foe?attacker.form:state.defender.form);
 const alpha=hit?hit.alpha:down?clamp(1.85-2*p):1;
 const color=ink[attacker.id]||'#be90ff';
 c.save();
 if(impact&&!block&&!dodge&&!quiet)c.translate(Math.sin(t*34)*clamp(1-t*3)*(special?5:2.8),0);
 const shadow=(x,a)=>ellipse(c,x,base,size*.39,size*.067,'rgba(36,14,24,'+.47*a+')');
 shadow(left,foe?alpha:1);shadow(right,foe?1:alpha);
 const attackIndex=impact?4+Math.min(3,Math.floor(5*t)):Math.min(3,Math.floor(4*t));
 const hurtIndex=Math.min(7,Math.floor(p*8));
 const action=impact?.58+.42*t:.58*t;
 function performer(unit,dir,attack,x){
  const clip=attack?special?'special':'attack':!impact?'idle':dodge||block?'guard':down?'fall':'hit';
  c.save();
  if(!attack)c.globalAlpha*=alpha;
  const played=animated(c,unit,dir,clip,attack?action:hit?.pose??p,x,base-(attack?altitude:jump),size*1.19);
  c.restore();return played;
 }
 if(!performer(foe?state.defender:attacker,2,!foe,left)){
 if(state.left)strip(c,state.left,foe?hurtIndex:attackIndex,left,base-(foe?jump:altitude),size,foe?alpha:1);
 else if(state.swipe){
  const dx=actor.width/4,dy=actor.height/4;
  c.drawImage(actor,Math.floor(ally[1]/2)*dx,2*dy,dx,dy,left-size*.67,base-altitude-size*1.045,size*1.34,size*1.117);
 }else sprite(c,actor,ally,false,left,base-(foe?jump:altitude),size,foe?alpha:1);
 }
 if(!performer(foe?attacker:state.defender,1,foe,right)){
 if(state.right)strip(c,state.right,foe?attackIndex:hurtIndex,right,base-(foe?altitude:jump),size,foe?1:alpha);
 else sprite(c,monster,enemy,true,right,base-(foe?altitude:jump)-(flying?.11*size:0),size,foe?1:alpha);
 }
 const contactX=foe?margin+size*.255:w-margin-size*.255;
 const x=cast&&!impact?(foe?w-margin:margin)*(1-lunge)+contactX*lunge:contactX;
 const y=base-size*.42;
 if(state.secret)secretImpact(c,attacker.id,t,impact,size,right,y,left,state.secret,quiet);
 c.save();c.translate(x,y);c.scale(size*dir,size);
 if(!state.secret&&(lunge>.42||impact)){
  c.globalAlpha=clamp((lunge-.42)*2);
  trail(c,color,p*2,cast,special);
 }
 if(impact&&!dodge&&!state.secret){
  c.globalAlpha=1-t;
  if(block){
   c.strokeStyle='#c9ffff';c.lineWidth=.026;c.beginPath();c.arc(.21,0,.42,0,Math.PI*2);c.stroke();
  }else{
   const light=c.createRadialGradient(0,0,0,0,0,special?.66:.37);
   light.addColorStop(0,'#fff');light.addColorStop(.19,'#ffeda3');light.addColorStop(1,'#ffd06800');
   c.globalAlpha=clamp(1-t*2);ellipse(c,0,0,.68,.68,light);
   c.globalAlpha=1-t;sparkles(c,t,color,special,attacker.id==='yeoni');
  }
 }
 c.restore();
 if(impact){
  const number=dodge?'회피':block?'방어':String(e.amount);
  const font=Math.max(25,size*(dodge||block?.17:special?.33:.26));
  c.globalAlpha=clamp((1-p)*5);c.textAlign='center';c.lineJoin='round';
  c.font=labelFont(font,number);
  const x=foe?left:right,y=Math.max((state.plateBottom??58)+font,base-size*(.72+.21*sweep(clamp(t*1.45))));
  c.lineWidth=font*.09;c.strokeStyle='#5a2932';c.strokeText(number,x,y);
  c.fillStyle=special?'#ffe27e':'#fff5cf';c.fillText(number,x,y);
 }
 c.restore();
}
