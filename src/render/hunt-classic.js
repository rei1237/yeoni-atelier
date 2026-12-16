// 달빛 사냥터 전용 연출. 전장의 시트와 엔진 좌표는 그대로 둔다.
import {imageFor,hdImageFor,actorDef} from './assets.js';

const tau=2*Math.PI;
const direction={down:0,left:1,right:2,up:3};
const step=[0,0,0,1,1,1,2,2,2,3,3,3];
const gait=[0,.8,2.6,4,3.2,1.1,0,.8,2.6,4,3.2,1.1];
const reach=[-1,-3,-4,3,8,10,8,6,3,1,0,0];
const lift=[0,0,1,5,7,7,5,3,1,0,0,0];
const attack=[0,0,0,1,1,2,2,2,3,3,3,3];
const cast=[0,0,0,0,1,1,2,2,2,2,3,3];
const clamp=t=>Math.max(0,Math.min(1,t));
const tick=p=>Math.min(11,Math.floor(12*clamp(p)));
const ink='#221c39',gold='#ffe5a2',ivory='#fff9dc';
const paths=new Map();
function fill(c,path,color,stroke,width=1.4){
 let shape=paths.get(path);
 if(!shape){shape=new Path2D(path);paths.set(path,shape)}
 c.fillStyle=color;c.fill(shape);
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(shape)}
}
function gem(c,x,y,r,col){
 c.save();c.translate(x,y);c.scale(r,r);
 fill(c,'M0 -1.45 Q.1 -.1 1 0 Q.1 .1 0 1.45 Q-.1 .1 -1 0 Q-.1 -.1 0 -1.45Z',col);
 c.restore();
}
function ground(c,x,y,r){
 c.fillStyle='#110d2b59';c.beginPath();c.ellipse(x,y,r,r*.29,0,0,tau);c.fill();
}
// 한 프레임에서 같은 적 수십 마리가 한 장을 공유한다. 아직 읽는 중이면 다음 프레임에 재시도한다.
const hd=new Map();
function source(key){
 const cached=hd.get(key);
 if(cached)return cached;
 const img=hdImageFor(key,2);
 if(img)hd.set(key,img);
 return img||imageFor(key);
}
function cell(c,img,col,row,w,h){
 const k=img.width/4,sy=k*h/w;
 c.drawImage(img,col*k,row*sy,k,sy,-w/2,-h+6,w,h);
}
// 망토 뒤의 두 리본은 서로 다른 주기로 나부낀다.
function ribbon(c,x,y,t,sign,amplitude,color){
 c.save();c.translate(x,y);c.scale(sign,1);
 for(let b=0;b<2;b++){
  const end=(b?42:53)*amplitude,v=Math.sin(t+b*1.4)*6+b*9;
  c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-14,3,-26,18+v,-end,10+v);
  c.lineTo(-end+6,16+v);c.lineTo(-end-1,20+v);c.bezierCurveTo(-25,25+v,-18,10,0,6);
  c.closePath();c.fillStyle=b?'#572e59':color;c.fill();c.lineWidth=1;c.strokeStyle='#c88c55';c.stroke();
  c.beginPath();c.moveTo(-5,5);c.bezierCurveTo(-17,7,-29,21+v,-end+6,14+v);
  c.lineWidth=.9;c.strokeStyle=b?'#b58683':'#aba5e6';c.stroke();
  gem(c,-end+9,15+v,1.9,gold);
 }
 c.restore();
}
export function catPose(action,facing,p){
 const n=tick(p),slash=action==='attack',spell=action==='special',run=action==='walk';
 return {key:slash||action==='idle'||action==='hit'?'neo_cat_attack':spell?'neo_cat_cast':'neo_cat',
  row:direction[facing]??0,col:slash?attack[n]:spell?cast[n]:run?step[n]:3,
  rise:slash?lift[n]:spell?Math.sin(clamp(p)*Math.PI)*6:run?gait[n]:action==='hit'?0:1.5*(1-Math.cos(p*tau)),
  advance:slash?reach[n]:action==='hit'?-5*Math.sin(clamp(p)*Math.PI):0};
}
export function drawMoonCat(c,x,y,action,facing,p,now,still){
 const pose=catPose(action,facing,p);
 const img=source(pose.key);
 if(!img)return false;
 const side=facing==='left'?-1:facing==='right'?1:0;
 const spell=action==='special',slash=action==='attack',walking=action==='walk';
 const dy=facing==='up'?-1:facing==='down'?1:0;
 c.save();
 c.translate(x,y);c.scale(.61,.61);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 ground(c,0,1,37);
 const t=still?0:now/165;
 if(walking&&!still)for(let i=0;i<3;i++){
  const u=(p*2+i/3)%1;
  gem(c,-side*(18+39*u)+(side?0:i%2?17:-17),-1+dy*-u*22-u*11,3.4*(1-u),gold);
 }
 c.translate(side*pose.advance,dy*pose.advance*.55-pose.rise);
 const long=pose.key!=='neo_cat';
 if(side)ribbon(c,-14*side,-53,t,side,(walking||slash||spell) ? .94 : .69,'#382d71');
 if(spell){
  const a=clamp(p)*Math.PI;
  c.save();c.globalAlpha*=Math.sin(a);c.strokeStyle='#ffdd91';c.lineWidth=1.6;
  c.beginPath();c.ellipse(0,-2,41+9*Math.sin(a),10,a*.03,0,tau);c.stroke();
  for(let i=0;i<5;i++)gem(c,Math.cos(i*tau/5+a)*45,-61+Math.sin(i*tau/5+a)*52,4,ivory);
  c.restore();
 }
 cell(c,img,pose.col,pose.row,long?192:128,long?160:128);
 if(slash&&p>=.24&&p<.78){
  const q=(p-.24)/.54;
  for(let i=0;i<3;i++)gem(c,side*(44+i*8)+(side?0:(i-1)*24),-54+(i-1)*q*29+dy*16,(6-i)*Math.sin(q*Math.PI),i?gold:ivory);
 }
 if(!still&&!slash&&!spell&&action!=='hit'){
  // 모자의 금사에 반사되는 작은 빛
  const shine=Math.max(0,Math.sin(t*.37)-.76)*20;
  if(shine>0)gem(c,side?side*9:facing==='up'?12:-7,facing==='up'?-76:-92,shine,ivory);
 }
 c.restore();return true;
}

const rabbits=new Set(['blue_rabbit','rabbit_scout','rabbit_brute','boss_brute']);
const wings=new Set(['shade_bat','shade_clock']);
const naturalLeft=new Set(['moon_bomber','heukwol_fragment']);
const bodyKey=type=>rabbits.has(type)?'blue_rabbit':type;
export function monsterPose(type,def,action,p){
 const key=bodyKey(def.art||type),n=tick(p);
 const rows=actorDef(key)?.stateRows;
 if(!rows||type==='boss_hanbi')return null;
 const impact=action==='hit'||action==='fall';
 const attacking=action==='attack';
 const leap=attacking?Math.sin(Math.PI*clamp((p-.37)/.55)):0;
 const bob=action==='idle'?0:Math.sin(p*tau);
 const rabbit=rabbits.has(type);
 const hurtRow=rows.hurt===2;
 let row=rows.walk,col=step[n];
 if(action==='idle'||action==='guard'){row=0;col=0}
 else if(impact){row=hurtRow?2:0;col=Math.min(3,Math.floor(p*4))}
 else if(attacking){
  row=rows.attack===2?2:p<.44?0:1;
  col=rows.attack===2?[0,0,0,0,0,1,1,1,2,2,3,3][n]:step[n];
 }
 const rush=def.role==='dash'||def.role==='bomber'||type==='boss_stalker';
 const rise=action==='fall'?0:attacking?leap*(rush?9:5):rabbit?gait[n]*1.3:wings.has(key)?bob*5:2*bob;
 const forward=attacking?(rush?10:5)*leap-(p<.44?4*p/.44:0):0;
 return {key,row,col,rise,forward};
}
function rabbitGear(c,type,t,warn){
 if(type==='blue_rabbit')return;
 if(type==='rabbit_scout'){
  fill(c,'M-20 -46 Q-4 -40 15 -42 L12 -36 Q-6 -32 -18 -38Z','#1a555e',ink,1.3);
  fill(c,'M-18 -44 Q-6 -38 14 -41 Q-3 -34 -18 -40Z','#80d6c4');
  fill(c,'M3 -41 L9 -37 L5 -32 L0 -36Z',warn?'#fff4aa':'#f9bb61',ink);
  return;
 }
 fill(c,'M-31 -38 L-17 -46 L-4 -39 L3 -30 L-18 -25 L-29 -30Z','#44375e',ink,2);
 fill(c,'M-29 -38 L-17 -45 L-5 -39 L1 -31 L-17 -35Z','#b67f51',gold,1.6);
 fill(c,'M-17 -43 L-24 -54 L-10 -44Z M-29 -39 L-38 -45 L-33 -33Z','#e7cd96',ink);
 fill(c,'M-13 -41 Q5 -37 17 -42 L14 -36 L7 -27Z',warn?'#ff936e':'#9a3652',ink,1.6);
 fill(c,'M-10 -40 L6 -35 L13 -38 L6 -32Z','#ee8c7b');
 gem(c,-16,-36,2.8,ivory);
 if(type==='boss_brute'){
  fill(c,'M-23 -81 L-25 -96 L-10 -88 L-4 -101 L5 -87 L19 -94 L15 -79 Q-1 -73 -23 -81Z','#c2823c',ink,2);
  fill(c,'M-20 -82 L-2 -79 L15 -82 L14 -77 L-18 -77Z',gold);
  fill(c,'M-24 -94 L-12 -82 L-20 -84Z M-5 -99 L-10 -86 L-4 -90 L3 -86Z M8 -84 L17 -92 L14 -83Z',gold);
  fill(c,'M-4 -92 L2 -85 L-3 -79 L-9 -85Z','#7e2648',gold,1.5);
  gem(c,-4,-86,2.3,'#ffecdf');
 }
}
function halo(c,type,t,warn){
 const color=warn?'#ffb380':type==='boss_thorn'?'#ff7c9e':type==='boss_clock'?'#ffd58b':'#dcc0ff';
 c.save();c.translate(0,-59);c.rotate(t*.075);
 c.strokeStyle=color;c.lineWidth=1.25;
 for(let i=0;i<6;i++){
  c.rotate(tau/6);
  c.beginPath();c.arc(0,0,50,-.35,.35);c.stroke();
  if(type==='boss_clock'){
   fill(c,'M48 -3 L57 0 L48 3Z',color,ink,.7);
  }else if(type==='boss_thorn'||type==='boss_lord'){
   fill(c,'M47 -8 Q55 -3 58 -14 Q60 -2 50 6Z',color,ink,.75);
  }else if(type==='boss_core'){
   fill(c,'M46 0 L53 -4 L62 0 L53 4Z','#7736a9',color,1);
  }else gem(c,52,0,i%2?3:5,color);
 }
 c.restore();
}
export function drawMoonEnemy(c,type,def,action,p,x,y,size,left,now,still){
 const pose=monsterPose(type,def,action,p);
 if(!pose)return false;
 const img=source(pose.key);if(!img)return false;
 const rabbit=rabbits.has(type),warn=action==='attack'&&p<.48;
 const fall=action==='fall',hit=action==='hit';
 const t=still?0:now/130;
 c.save();c.translate(x,y);c.scale(size/128,size/128);
 c.imageSmoothingEnabled=true;
 if(!fall)ground(c,0,0,rabbit?26:35);
 if(left)c.scale(-1,1);
 c.translate(pose.forward,-pose.rise);
 if(fall){
  for(let i=0;i<5;i++)gem(c,Math.cos(i*tau/5)*(19+p*34),-49+Math.sin(i*tau/5)*(21+p*32),5*(1-p),gold);
  c.translate(-12*p,3*p);c.rotate(-p*.92);
 }else if(hit)c.translate(-6*Math.sin(p*Math.PI),0);
 if(def.boss&&type!=='boss_brute')halo(c,type,t,warn);
 if(type==='rabbit_scout'&&!fall&&!hit)ribbon(c,-12,-43,t,1,.81,'#247570');
 if(naturalLeft.has(pose.key))c.scale(-1,1);
 cell(c,img,pose.col,pose.row,128,128);
 if(rabbit&&!fall&&!hit)rabbitGear(c,type,t,warn);
 if(warn)gem(c,36,-62,3+7*p,'#ffedb0');
 if(hit)gem(c,15,-51,11*(1-p),'#ffdf99');
 c.restore();
 return true;
}
