import {allies,damage,dist,pos,reach,units} from './board.js';

// 표시만 담당한다. 엔진이 계산한 이동 후보와 표적이 바뀌면 즉시 안내도 바뀐다.
export function suggestedStep(s,unit,stops){
 const danger=new Set(s.intents.flatMap(i=>i.hits.map(h=>h.p)));
 const enemies=units(s).filter(w=>w.enemy);
 return Object.values(stops).filter(({p})=>enemies.some(v=>
  dist(p,pos(v))<=reach(s,unit,p)&&damage(s,unit,v,p)>0
 )).sort((a,b)=>Number(danger.has(a.p))-Number(danger.has(b.p))||a.cost-b.cost)[0]?.p;
}
// 공격까지 한 번에 닿지 않으면 현재 예고에서 벗어나며 거리를 줄이는 칸을 표시한다.
function approach(s,u,stops){
 const danger=new Set(s.intents.flatMap(i=>i.cells)); // 경로가 다시 열리면 공격할 칸도 피한다.
 const enemies=units(s).filter(v=>v.enemy).map(pos);
 const nearest=p=>Math.min(...enemies.map(q=>dist(p,q)));
 const now=nearest(pos(u));
 return Object.values(stops).filter(({p})=>!danger.has(p)&&nearest(p)<now)
  .sort((a,b)=>nearest(a.p)-nearest(b.p)||a.cost-b.cost)[0]?.p;
}
const targetHint={
 attack:'적을 가리키면 예상 피해가 보인다. 누르면 바로 공격한다.',
 bind:'움직임을 묶을 적을 골라라.',
 heal:'빛나는 동료 중 치료할 대상을 골라라.',
 pull:'당겨 올 동료가 설 자리를 골라라.',
 swap:'자리를 바꿀 동료를 골라라. 그 동료는 아직 행동할 수 있다.',
 secret:'표식을 골라라. 확정 전에는 체력이 줄지 않는다.',
 pass:'건네받을 동료를 골라라.'
};
export function lesson(s,ui){
 if(s.result)return null;
 const cue=(step,line,op=null,p=null)=>({step,line,op,p});
 if(s.pendingLink)return cue('link','인연이 길을 열었다. 한 칸 더 가거나 그대로 있어라.');
 if(ui.inspect)return cue('enemy',s.prep.pursuit===1?'움직이면 적도 방향을 튼다. 붉은 표식으로 다음 공격을 확인해라.':s.prep.retarget?'빨강은 공격 예고다. 그 자리가 비면 주황 점선 안에서 다시 노린다.':'점선은 적이 갈 길이다. 붉은 표식이 그놈의 공격 자리다.','cancel');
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
  if(ui.aiming)return cue('aim',ui.aiming==='secret'?targetHint.secret:'적을 가리켜라. 피해를 확인하고 누르면 바로 공격한다.',null,ui.targets[0]);
  const p=suggestedStep(s,u,ui.stops);
  if(!p){
   const to=approach(s,u,ui.stops);
   const help=to?'금빛 표식 쪽으로 다가가자.':'발자국을 눌러 자리를 잡아라.';
   return cue('move',(ui.note?'거긴 멈출 수 없다. ':'아직 공격은 닿지 않는다. ')+help,null,to);
  }
  const place=p===pos(u)?'제자리에서도 닿는다.':'금빛 표식에서도 닿는다.';
  return cue('move',ui.note?ui.note:'적을 누르면 공격할 자리가 보인다. '+place,p===pos(u)?'stay':null,p);
 }
 if(ui.choice){
  if(ui.choice.secret)return cue('confirm','한 전투에 한 번이다. 남을 체력과 적의 다음 수를 봐라.','confirm');
  if(ui.choice.action==='swap')return cue('confirm','두 사람의 체력을 봐라. 교대를 건 쪽은 여기서 행동을 마친다.','confirm');
  const risk=ui.projection?.intents.flatMap(i=>i.hits).filter(h=>h.p===pv.p).reduce((n,h)=>n+h.amount,0);
  if(risk&&ui.positions?.length>1)return cue('confirm','자리 비교를 눌러라. 적이 누구를 다시 노릴지 보고 골라라.','positions');
  if(risk)return cue('confirm','그 자리엔 적의 공격이 닿는다. 취소하면 다른 길을 고를 수 있다.','confirm');
  return cue('confirm',['attack','aim','smash'].includes(ui.choice.action)&&s.units[ui.choice.target]?.raid?'일반 공격에는 회심 기회가 있다. 조준과 강타는 표시된 피해를 준다.':ui.choice.action==='attack'?'얼마나 다칠지 봤지? 공격할 거면 지금이다.':'마음이 바뀌었으면 취소해라.','confirm');
 }
 if(ui.aim)return cue('skill','같은 칸에 쓸 수 있는 행동이 여럿이다. 하나를 골라라.');
 // 기술창이 열린 채 대상 선택 단계가 되므로 ui.action이 먼저다.
 if(ui.action&&!ui.targets.length)return cue('aim','지금은 닿는 대상이 없다. 취소하고 다른 수를 골라라.','cancel');
 if(ui.action)return cue('aim',targetHint[ui.action]||'표식이 뜬 칸을 골라라.',null,ui.targets[0]);
 if(ui.skills){
  const skill=pv.actions.find(a=>!['attack','wait','pass','swap','scout','secret'].includes(a.action));
  return skill?cue('skill','기술을 고르고 대상을 확인해라.','act:'+skill.action)
   :cue('skill','여기선 쓸 기술이 없다. 취소를 눌러 행동을 다시 골라라.','cancel');
 }
 if(pv.actions.some(a=>a.action==='attack'))return cue('act','도착했다. 공격을 누르고 적을 골라라.','act:attack');
 if(pv.actions.some(a=>a.action==='swap'))return cue('swap','옆 동료와 교대하면 그 동료가 이 칸에서 출발한다.','act:swap');
 if(pv.actions.some(a=>a.action==='secret'))return cue('act','필살기는 적에게 닿는다. 체력이 얼마나 남을지 먼저 봐라.','invoke');
 if(pv.actions.some(a=>a.action!=='wait'&&a.action!=='pass'))return cue('skill','여기선 기술을 쓸 수 있다. 공격하려면 자리를 바꿔라.','skills');
 if(pv.state.intents.some(i=>i.hits.some(h=>h.p===pv.p&&h.amount>0)))
  return cue('wait','그 칸은 적이 노리고 있다. 취소하고 표식 밖을 살펴라.','cancel');
 return cue('wait','아직 공격이 닿지 않는다. 대기를 고르면 이 자리에서 방어한다.','act:wait');
}
