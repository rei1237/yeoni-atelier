import {ultimate} from './actions.js';
import {pos,xy} from './board.js';
import {center} from './paint.js';
let audio;
function tone(high,pref){
 if(pref.mute||!window.AudioContext)return;
 try{
  audio||=new AudioContext();
  const osc=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
  osc.frequency.value=high?660:230;osc.frequency.exponentialRampToValueAtTime(high?990:108,t+.15);
  g.gain.value=.04;g.gain.exponentialRampToValueAtTime(.001,t+.2);
  osc.connect(g).connect(audio.destination);osc.start();osc.stop(t+.21);
 }catch{}
}
const direction=([x,y],[a,b])=>Math.abs(a-x)>Math.abs(b-y)?a<x?1:2:b<y?3:0;
export async function animate(view,events,{paint,hint,flash,face,report,pref,skip}){
 const play=(ms,frame=()=>({}))=>new Promise(resolve=>{
  const start=performance.now();
  function draw(now){
   const t=Math.min(1,(now-start)/(ms*(pref.fast?.32:1)));
   if(skip()||document.hidden)return resolve();
   paint(frame(t));
   if(t===1)resolve();else requestAnimationFrame(draw);
  }
  draw(start);
 });
 let enemy=false,special=false,moveName='attack';
 const bursts=new Set();
 for(const e of events){
  if(skip())break;
  const u=view.units[e.id],v=view.units[e.target];
  hint((enemy?'적 행동 중 · ':'')+report(e).replaceAll(/<[^>]*>/g,' '));
  if(e.kind==='rewind'){
   tone(true,pref);flash.innerHTML=face(u||{id:"neo",form:"neo_cat"})+'<b>달빛 되감기</b><span>“자, 한 수 전으로.” · 남은 횟수 '+e.left+'</span>';
   await play(850);flash.innerHTML='';
  }else if(e.kind==='move'){
   for(const p of e.path){
    const a=center(pos(u)),b=center(p);
    await play(125,t=>({move:u.id,dir:direction(a,b),frame:Math.min(3,Math.floor(t*4)),point:a.map((x,i)=>x+(b[i]-x)*t)}));
    u.facing=direction(a,b);Object.assign(u,xy(p));
   }
  }else if(e.kind==='action'){
   special=!!e.rank;moveName=e.action;
   if(e.rank){
    flash.dataset.hero=u.id;
    tone(true,pref);flash.innerHTML=face(u)+'<b>'+ultimate(u,e.action)+'</b><span>'+e.line+'</span>';
    await play(1050);flash.innerHTML='';delete flash.dataset.hero;
   }
   if(e.action==='bridge')view.boardChanges.bridge=true;
   if(e.action==='bind')v.bound=view.round;
   if(e.action==='pass')view.objective.holder=v.id;
   if(!['attack','cut','break','wait'].includes(e.action)){
    const a=center(pos(u)),b=center(v?pos(v):e.to);
    if(u.id!==v?.id)u.facing=direction(a,b);
    await play(special?690:410,t=>({special,cast:u.id,dir:direction(a,b),t,a,b,skill:e.action}));
   }
  }else if(e.kind==='hit'||e.kind==='miss'){
   const a=center(pos(u)),b=center(e.p);
   const area=['bell','eclipse'].includes(e.id);
   if(area&&!bursts.has(e.id)){
    bursts.add(e.id);
    const pulse=events.filter(w=>w.id===e.id&&['hit','miss'].includes(w.kind)).map(w=>w.p);
    await play(540,t=>({cast:u.id,dir:0,t,a,b:a,skill:'attack',pulse}));
   }else if(!area)await play(special?650:370,t=>({special,cast:u.id,dir:direction(a,b),t,a,b,skill:moveName}));
   if(v){
    tone(false,pref);const down=v.hp===e.amount;
    if(special&&!enemy)await play(78,()=>({special,cast:u.id,dir:direction(a,b),a,b,t:.62,skill:moveName}));
    await play(520,t=>({hurt:v.id,down,t,p:e.p,text:'−'+e.amount}));
    v.hp-=e.amount;
   }else if(!area||e.dodge)await play(310,t=>({p:e.p,t,evade:e.dodge?Object.values(view.units).find(w=>w.hp&&pos(w)===e.p)?.id:null,text:e.dodge?'회피':'빗나감'}));
  }else if(e.kind==='heal'||e.kind==='shield'){
   if(e.kind==='heal')v.hp+=e.amount;
   await play(460,()=>({p:e.p,text:'+'+e.amount}));
  }else if(e.kind==='gate'){
   view.objective.ground=null;view.boardChanges.gate=true;
   await play(480,()=>({text:'수문 개방',p:view.gate}));
  }else if(e.kind==='take'){
   view.objective.ground=null;view.objective.holder=u.id;
   await play(360,()=>({p:e.p,text:'획득'}));
  }else if(e.kind==='enemy'){
   enemy=true;special=false;moveName='attack';flash.innerHTML='<b>적 차례</b>';await play(350);flash.innerHTML='';
  }else if(e.kind==='level'){
   flash.innerHTML=face(u)+'<b>레벨 상승</b><span>'+report(e)+'</span>';
   await play(1280);flash.innerHTML='';
  }else if(e.kind==='result'&&e.result==='win'){
   await play(840,t=>({victory:true,t}));
  }else if(e.kind==='talk'){
   flash.innerHTML=face(u)+'<b>'+u.name+' · '+view.units[e.other].name+'</b><span>'+e.a+'<br>'+e.b+'</span>';
   await play(2200);flash.innerHTML='';
  }else if(e.kind==='link')await play(200);
 }
}
