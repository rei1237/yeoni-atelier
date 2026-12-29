import {numberFont} from '../render/canvas-font.js';
import {units,xy,reach} from './board.js';
import {raider,tactics} from './raiders.js';
import {sightings,traitText} from './sighting.js';
import {objectiveTip} from './operation.js';
import {difficulties} from './fields.js';
import {landscape} from './landscape.js';
import {scenery} from './field-guide.js';

const foes=s=>units(s).filter(u=>u.enemy);
const label=(u,i)=>'<b>'+ (i+1)+'</b> '+u.name;
function clock(s){
 const defend=s.operation?.kind==='defend';
 const turns=defend?s.operation.turns||4:s.limit;
 return {difficulty:difficulties[s.difficulty]||difficulties[0],rule:defend?'방어':'제한',turns};
}
export function missionTime(s){
 const {difficulty,rule,turns}=clock(s);
 return difficulty+' · '+(turns?turns+'턴 '+rule:'제한 없음');
}
export function missionStats(s){
 const o=s.operation,{difficulty,rule,turns}=clock(s);
 const goal=o?.kind==='defend'?['최소 격파',(o.required||1)+'명']:['목표',({boss:'우두머리',cargo:'수송',rescue:'구출'})[o?.kind]||'전멸'];
 return '<div class="task-stats">'+[[turns?difficulty+' · '+rule:difficulty,turns?turns+'턴':'제한 없음'],goal,['시작 적군',foes(s).length+'명']].map(([a,b])=>'<div>'+a+'<strong>'+b+'</strong></div>').join('')+'</div>';
}
const deployments=new WeakMap();
export function deployment(canvas,s,team,focus){
 const ctx=canvas.getContext('2d');
 canvas.width=s.width*100;canvas.height=s.height*100;
 const refresh=()=>{
  if(canvas.isConnected&&deployments.get(canvas)===refresh)deployment(canvas,s,team,focus);
 };
 deployments.set(canvas,refresh);
 const illustrated=scenery(ctx,s,canvas,0,0,100,refresh);
 ctx.drawImage(landscape(s,100,illustrated),0,0,canvas.width,canvas.height);
 ctx.fillStyle='#12232636';ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=6;
 for(const wave of s.operation?.waves||[])if(wave.status==='waiting'){
  for(const cell of wave.cells){
   const {x,y}=xy(cell);
   ctx.fillStyle='#e8a32bc9';ctx.fillRect(x*100,y*100,100,100);
   ctx.strokeStyle='#ffedaa';ctx.strokeRect(x*100+3,y*100+3,94,94);
  }
 }
 const enemies=foes(s);
 for(const u of units(s)){
  const x=u.x*100+50,y=u.y*100+50;
  ctx.beginPath();ctx.arc(x,y,46,0,Math.PI*2);
  ctx.fillStyle=u.enemy?'#992942':'#096965';ctx.fill();
  ctx.strokeStyle=focus===u.id?'#ffdf66':'#fff9e7';ctx.lineWidth=focus===u.id?14:5;ctx.stroke();
  ctx.font=numberFont(68);ctx.fillStyle='white';
  ctx.fillText(1+(u.enemy?enemies.indexOf(u):team.indexOf(u.id)),x,y+3,72);
 }
}
export function scouting(s,quiz=false,only){
 if(!s.operation)return;
 const enemies=foes(s),team=units(s).filter(u=>!u.enemy).map(u=>u.id);
 const lessons=sightings(s);
 const box=document.createElement('dialog');
 box.className='scouting-book';
 document.body.append(box);
 let selected=enemies.find(u=>u.id===only)||enemies[0],index=Math.max(0,lessons.findIndex(a=>a.id===selected?.raid));
 const solved=new Set();
 function paint(){
  const lesson=lessons[index];
  if(!lesson)quiz=false;
  if(quiz)selected=lesson.enemy;
  const type=raider(selected),weak=type?.weak;
  const dialogue=quiz?lesson.lines.map(([u,line])=>'<p><strong>'+u.name+'</strong> '+line+'</p>').join(''):'';
  box.innerHTML='<header><div><small>'+(quiz?'영냥이의 작전 퀴즈　'+(index+1)+' / '+lessons.length+'　'+missionTime(s):'출전 전 정찰')+'</small><h2>'+(quiz?selected.name:'적군 배치')+'</h2></div><button data-do="close">닫기 ×</button></header>'+
  '<section><figure><canvas aria-label="적군과 아군 배치"></canvas><figcaption><b>● 적군</b>　<strong>● 아군</strong>　<em>■ 증원 후보</em></figcaption></figure><article>'+
  (quiz?'<div class="field-chat">'+dialogue+'</div><p>'+lesson.trait+'</p><h3>어떤 공격이 더 잘 통할까?</h3><div class="answers"><button data-do="aim">조준</button><button data-do="smash">강타</button></div><p role="status">연습에서는 행동을 쓰지 않아요.</p><button data-do="next" class="gold">다음 문제 ›</button>':
   missionStats(s)+'<p>'+objectiveTip(s)+'</p><h3>적군을 골라 보세요</h3><div class="enemy-list">'+enemies.map((u,i)=>'<button aria-pressed="'+(u===selected)+'" data-enemy="'+i+'">'+label(u,i)+'</button>').join('')+'</div>'+
   (selected?'<div class="enemy-file"><strong>'+selected.name+'　HP '+selected.hp+'</strong><p>공격 '+selected.atk+'　방어 '+selected.def+'　사거리 '+reach(s,selected)+'칸</p>'+traitText(s,selected)+(weak?'<p>약점　'+tactics[weak]+' +2</p>':'')+'</div>':'')+
   '<p>'+s.operation.waves.filter(w=>w.status==='waiting').map(w=>w.round+'턴 · '+s.units[w.source].name+' 신호').join('<br>')+'</p>')+
   (lessons.length?'<button class="lesson-switch" data-do="switch">'+(quiz?'배치 보기':'영냥이의 작전 퀴즈　›')+'</button>':'')+'</article></section>';
  const cv=box.querySelector('canvas');
  deployment(cv,s,team,selected?.id);
  cv.onclick=e=>{
   if(quiz)return;
   const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*s.width,y=(e.clientY-r.top)/r.height*s.height;
   const pick=enemies.find(u=>Math.hypot(x-u.x-.5,y-u.y-.5)<.85);
   if(pick){selected=pick;paint()}
  };
  box.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   const op=b.dataset.do;
   if(op==='close')return box.close();
   if(op==='aim'||op==='smash'){
    const correct=op===weak;
    if(correct)solved.add(index);
    b.className=correct?'right':'wrong';
    box.querySelector('[role=status]').textContent=correct?'정답! '+tactics[weak]+'로 피해 +2 · 맞힌 적 '+solved.size+'/'+lessons.length:'아쉽다! '+type.trait+'에는 '+tactics[weak]+'가 통해. 다시 해 볼까?';
    if(correct)b.parentElement.querySelectorAll('button').forEach(el=>el.disabled=true);
    return;
   }
   if(op==='switch'){quiz=!quiz;index=Math.max(0,lessons.findIndex(a=>a.id===selected?.raid))}
   if(op==='next'){index++;if(index===lessons.length){index=0;quiz=false}}
   if(b.dataset.enemy!==undefined)selected=enemies[Number(b.dataset.enemy)];
   paint();
  };
  const next=box.querySelector('[data-do=next]');
  if(next&&index===lessons.length-1)next.textContent='훈련 마치기';
 }
 box.onkeydown=e=>e.stopPropagation();
 box.oncontextmenu=e=>{e.preventDefault();box.close()};
 box.onclose=()=>box.remove();
 paint();box.showModal();
}
