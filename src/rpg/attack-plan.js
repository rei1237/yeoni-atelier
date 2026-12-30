import {reachable,reach,dist,pos,damage,units,allies,tile} from './board.js';
import {support} from './bonds.js';
import {preview,project} from './battle.js';
import {attackStyle} from './raiders.js';
import {exposure} from './exposure.js';
import {secretArt,canTarget} from './secret-art.js';

function positionRisk(after,p,id){
 const risk=exposure(after,p,after.units[id]);
 if(after.prep?.counter!==1)return risk;
 return {...risk,counter:after.counter,loss:risk.loss+(after.counter?.amount||0)};
}

// 공격 명령을 먼저 고르면 대상 위에 이동 경로와 피해를 미리 표시한다.
export function armed(ui){
 return !ui.choice&&!ui.inspect&&!ui.aim&&!ui.skills&&ui.style!=='secret'&&
  (ui.aiming===true||ui.action==='attack');
}
export function directAttack(s,ui,target){
 if(!armed(ui)||!s.units[target]?.enemy||!ui.targets?.includes(pos(s.units[target])))return null;
 const {id,preview:pv,style}=ui;
 if(!pv)return attackPlan(s,id,target,null,style);
 // 직접 걸어간 뒤에는 다른 자리로 자동 이동하지 않는다.
 const base=pv.actions.find(a=>a.action==='attack'&&a.target===target);
 if(!base)return null;
 const choice=attackStyle(base,s.units[target],style)||base;
 const after=project(pv,id,choice);
 return {preview:pv,choice,positions:[{p:pv.p,damage:choice.chance.amount[0],
  enemyHp:after.units[target].hp,...positionRisk(after,pv.p,id)}]};
}

// 거리와 지형을 먼저 거른 뒤, 엔진의 실제 이동·행동 후보로 확정한다.
function inRange(s,u,target,p){
 return dist(p,pos(target))<=reach(s,u,p)&&damage(s,u,target,p)>0;
}
export function attackable(s,id,stops){
 const u=s.units[id],cells=Object.keys(stops);
 return units(s).filter(v=>v.enemy&&cells.some(p=>inRange(s,u,v,p))).map(pos);
}
export function secretTargets(s,id,stops){
 const u=s.units[id],art=secretArt(s,u);
 if(!art||art.used||u.acted||u.hp<=art.cost||s.phase!=='player')return [];
 const cells=Object.keys(stops);
 return units(s).filter(v=>v.enemy&&cells.some(p=>canTarget(s,u,v,art.range,p))).map(pos);
}

export function attackPlan(s,id,targetId,preferred,style='attack'){
 const u=s.units[id],target=s.units[targetId];
 if(!u?.hp||u.enemy||u.acted||!target?.enemy||!target.hp||s.phase!=='player')return null;
 const sample={...s,history:[],commandLog:[]},options=[];
 const special=style==='secret',art=special&&secretArt(s,u);
 if(special&&(!art||art.used||u.hp<=art.cost))return null;
 const baseAction=a=>a.action===(special?'secret':'attack')&&a.target===targetId;
 for(const {p,cost} of Object.values(reachable(s,u).stops)){
  if(special?!canTarget(s,u,target,art.range,p):!inRange(s,u,target,p))continue;
  const pv=preview(sample,id,p);
  const base=pv?.actions.find(baseAction);
  if(!base)continue;
  const action=attackStyle(base,target,style)||base;
  const after=project(pv,id,action);
  const risk=positionRisk(after,p,id);
  const others=allies(after).filter(unit=>unit.id!==id).map(unit=>exposure(after,pos(unit),unit));
  options.push({p,cost,...risk,threats:risk.threats.length,
   damage:action.chance.amount[0],crit:action.chance.F,enemyHp:after.units[targetId].hp,hpCost:action.secret?.cost||0,
   terrain:tile(pv.state,p),support:support(pv.state,pv.state.units[id]),
   allyLoss:others.reduce((sum,w)=>sum+w.loss,0),allyDanger:others.some(w=>w.lethal)});
 }
 if(!options.length)return null;
 options.sort((a,b)=>Number(a.lethal)-Number(b.lethal)||a.loss-b.loss||a.cost-b.cost||a.p.localeCompare(b.p));
 // 직접 고른 칸은 유지한다. 자동 추천은 제자리에서 쓰러질 때만 생존 가능한 칸으로 옮긴다.
 const best=options.find(o=>o.p===preferred)||options.find(o=>o.p===pos(u)&&!o.lethal)||options[0];
 const pv=preview(s,id,best.p),base=pv.actions.find(baseAction);
 return {preview:pv,choice:attackStyle(base,target,style)||base,attackStops:new Set(options.map(o=>o.p)),attackTarget:targetId,positions:options};
}
