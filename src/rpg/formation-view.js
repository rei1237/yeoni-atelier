import {pos,tile} from './board.js';
import {exposure} from './exposure.js';
import {terrainNames} from './terrain-guide.js';
import {relative} from './pointer.js';
import {names} from './actions.js';

// 공격 직후 바뀐 조준까지 반영한다. 회심이나 후속 행동은 아직 발생하지 않았다.
export function comparePositions(state,ui,face){
 const actor=state.units[ui.id],target=state.units[ui.attackTarget];
 const rows=ui.positions.map(row=>{
  const current=row.p===ui.preview.p;
  const pressure=row.allyDanger?'동료 이탈 위험':row.allyLoss?'다른 동료 −'+row.allyLoss:'동료 피해 없음';
  const danger=row.lethal?'이탈 위험':row.loss?'내 피해 −'+row.loss:'내 피해 없음';
  return '<button class="stance-row" data-op="stance:'+row.p+'" aria-pressed="'+current+'">'+
   '<span class="stance-tile"><b>'+relative(pos(actor),row.p)+'</b><small>'+terrainNames[row.terrain]+' · 이동 '+row.cost+'</small></span>'+
   '<span class="stance-hit"><b>'+(row.enemyHp?'피해 '+row.damage:'격파')+'</b><small>'+(row.hpCost?'HP −'+row.hpCost:(row.support?'인연 '+row.support+' · ':'')+'회심 '+row.crit+'%')+'</small></span>'+
   '<span class="stance-loss '+(row.lethal||row.allyDanger?'fatal':row.loss||row.allyLoss?'hurt':'clear')+'"><b>'+danger+'</b>'+
   (row.counter?'<small>반격 '+row.counter.amount+' · 적 턴 '+(row.loss-row.counter.amount)+'</small>':'')+'<small>'+pressure+'</small></span></button>';
 }).join('');
 return '<div class="stance-head">'+face(actor)+'<div><b>'+actor.name+' · '+(ui.choice.secret?.name||names[ui.choice.action])+'</b><h2>공격할 자리 고르기</h2></div>'+face(target)+'</div>'+
  '<p class="stance-note">'+target.name+' HP '+target.hp+' · '+(ui.choice.secret?'HP 소모 후':'회심을 제외한')+' 피해와 적의 다음 공격 예고예요. 자리를 고른 뒤 공격을 확정하세요.</p>'+
  '<div class="stance-list" role="group" aria-label="공격 위치별 예상 피해">'+rows+'</div>';
}

export function swapLine(after,id,target){
 const status=k=>{
  const w=after.units[k],p=pos(w);
  const risk=exposure(after,p,w);
  return '<span class="'+(risk.lethal?'fatal':'')+'"><b>'+w.name+'</b> '+terrainNames[tile(after,p)]+
   ' · '+(risk.lethal?'이탈 위험':'HP '+w.hp+(risk.loss?' → '+risk.remaining:''))+'</span>';
 };
 return '<div class="swap-line">'+status(id)+status(target)+'</div><small>교대 후 '+after.units[target].name+' 행동 가능 · 대기 방어 없음</small>';
}
