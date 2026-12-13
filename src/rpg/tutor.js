import {allies,damage,dist,pos,reach,units} from './board.js';

// 표시만 담당한다. 엔진이 계산한 이동 후보와 표적이 바뀌면 즉시 안내도 바뀐다.
export function suggestedStep(s,unit,stops){
 const danger=new Set(s.intents.flatMap(i=>i.hits.map(h=>h.p)));
 const enemies=units(s).filter(w=>w.enemy);
 return Object.values(stops).filter(({p})=>enemies.some(v=>
  dist(p,pos(v))<=reach(s,unit,p)&&damage(s,unit,v,p)>0
 )).sort((a,b)=>Number(danger.has(a.p))-Number(danger.has(b.p))||a.cost-b.cost)[0]?.p;
}
export function lesson(s,ui){
 if(s.result)return null;
 const cue=(step,line,op=null,p=null)=>({step,line,op,p});
 if(s.pendingLink)return cue('link','인연이 길을 열었다. 한 칸 더 가거나 그대로 있어라.');
 if(ui.inspect)return cue('enemy','점선은 적이 갈 길이다. 붉은 사선이 그놈의 공격 자리다.','cancel');
 const u=s.units[ui.id],pv=ui.preview;
 if(!u||u.acted){
  const ready=allies(s).filter(v=>!v.acted);
  const next=ready.find(v=>v.id==='neo')||ready[0];
  if(!next)return null;
  const who=next.id==='neo'?'나를':next.name+' 쪽을';
  const line=u?.acted?'체크가 뜨면 행동을 마친 거다. '+who+' 골라라.':
   ready.length===1?'이제 '+next.name+' 차례다. 행동을 마치면 적이 움직인다.':
   ready.length<allies(s).length?'좋다. 이번엔 '+who+' 골라라.':
   who+' 골라라. 갈 수 있는 곳에 발자국이 뜬다.';
  return cue('select',line,'unit:'+next.id,pos(next));
 }
 if(!pv){
  const p=suggestedStep(s,u,ui.stops);
  const place=p===pos(u)?'제자리에서 행동해도 닿는다.':p?'금빛 표식 '+p+'에서 공격할 수 있다.':'발자국을 눌러 다가가라.';
  return cue('move',ui.note?'거긴 멈출 수 없다. '+place:place+' 붉은 사선을 조심해라.',p===pos(u)?'stay':null,p);
 }
 if(ui.choice)return cue('confirm',ui.choice.action==='attack'?'일반 피해와 받을 피해를 봐라. 확정해야 움직인다.':'결정했나? 확정 전엔 취소할 수 있다.','confirm');
 if(ui.aim||ui.skills)return cue('skill','밝은 칸의 기술을 골라라. 취소해도 차례는 남는다.');
 if(ui.action)return cue('aim','테두리가 빛나는 대상을 골라라. 피해를 먼저 보자.',null,ui.targets[0]);
 if(pv.actions.some(a=>a.action==='attack'))return cue('act','이 길로 가겠나? 공격을 누르고 적을 골라라.','act:attack');
 if(pv.actions.some(a=>a.action!=='wait'&&a.action!=='pass'))return cue('skill','여기선 기술을 쓸 수 있다. 공격하려면 자리를 바꿔라.','skills');
 return cue('wait','여기선 공격이 닿지 않는다. 취소하거나 대기로 방어해라.','cancel');
}
