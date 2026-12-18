import {reachable,reach,dist,pos,damage,units} from './board.js';
import {preview,project} from './battle.js';
import {attackStyle} from './raiders.js';
import {exposure} from './exposure.js';

// 거리와 지형을 먼저 거른 뒤, 엔진의 실제 이동·행동 후보로 확정한다.
function inRange(s,u,target,p){
 return dist(p,pos(target))<=reach(s,u,p)&&damage(s,u,target,p)>0;
}
export function attackable(s,id,stops){
 const u=s.units[id],cells=Object.keys(stops);
 return units(s).filter(v=>v.enemy&&cells.some(p=>inRange(s,u,v,p))).map(pos);
}

export function attackPlan(s,id,targetId,preferred,style='attack'){
 const u=s.units[id],target=s.units[targetId];
 if(!u?.hp||u.enemy||u.acted||!target?.enemy||!target.hp||s.phase!=='player')return null;
 const sample={...s,history:[],commandLog:[]},options=[];
 for(const {p,cost} of Object.values(reachable(s,u).stops)){
  if(!inRange(s,u,target,p))continue;
  const pv=preview(sample,id,p);
  const base=pv?.actions.find(a=>a.action==='attack'&&a.target===targetId);
  if(!base)continue;
  const action=attackStyle(base,target,style)||base;
  const after=project(pv,id,action);
  const {loss}=exposure(after,p,after.units[id]);
  options.push({p,cost,loss});
 }
 if(!options.length)return null;
 options.sort((a,b)=>a.loss-b.loss||a.cost-b.cost||a.p.localeCompare(b.p));
 const best=options.find(o=>o.p===preferred)||options.find(o=>o.p===pos(u))||options[0];
 const pv=preview(s,id,best.p),base=pv.actions.find(a=>a.action==='attack'&&a.target===targetId);
 return {preview:pv,choice:attackStyle(base,target,style)||base,attackStops:new Set(options.map(o=>o.p)),attackTarget:targetId};
}
