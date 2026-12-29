import {at,cost,tile,xy,pos} from './board.js';
import {terrainNames,explain} from './terrain-guide.js';
import {weakness} from './raiders.js';

export function relative(from,to){
 const a=xy(from),b=xy(to),x=b.x-a.x,y=b.y-a.y;
 return [(y<0?'↑':'↓')+Math.abs(y),(x<0?'←':'→')+Math.abs(x)].filter((_,i)=>i?x:y).join(' ')||'제자리';
}
export function side(s,p){
 const {x,y}=xy(p);
 return ((y<s.height/3?'북':y>=2*s.height/3?'남':'')+(x<s.width/3?'서':x>=2*s.width/3?'동':'')||'중앙').replace(/^([동서남북]+)$/,'$1쪽');
}
// 장부에는 원래 사건을 유지하고 예전 기록을 표시할 때만 칸 번호를 풀어 쓴다.
export function narrative(s,t){
 return t.replace(/\b[A-Z][1-9]\d?\b/g,p=>s.board[p]?side(s,p):p);
}
// 적부터 고를 때만 공격 자리를 추천한다. 이동한 뒤에는 고른 칸을 지킨다.
export function canStrikeHere(ui,id){
 const action=ui.style==='secret'?'secret':'attack';
 return !ui.preview||ui.preview.actions.some(a=>a.action===action&&a.target===id);
}
export function probe(s,ui,p){
 const state=ui.preview?.state||s,w=at(state,p),u=state.units[ui.id];
 const kind=tile(state,p),price=cost(state,p),ground=p===state.objective.ground?'열쇠':terrainNames[kind];
 const step=ui.stops?.[p],title=w?w.name+' · HP '+w.hp+'/'+w.maxHp:ground;
 const blocked=reason=>({title,blocked:true,body:'이동 불가 · '+reason});
 if(ui.targets?.includes(p))return {title,body:s.pendingLink?'추가 이동':w?.enemy?weakness(w)||'공격 가능':'대상 선택'};
 if(!isFinite(price))return blocked(({'#':'길이 막혀 있어요.','~':'다리를 이용하세요.',x:'덩굴길이 필요해요.',g:'열쇠로 수문을 여세요.'})[kind]);
 if(w?.enemy){
  const reachable=ui.style==='secret'?ui.reachableSecrets:ui.reachableEnemies;
  const hint=!canStrikeHere(ui,w.id)?'이 자리에서는 닿지 않아요. 누르면 적의 사거리가 보여요.':
   reachable?.includes(p)?'눌러서 공격 위치와 피해 확인':'선택하면 공격 범위가 보여요.';
  return {title,body:[weakness(w),hint].filter(Boolean).join(' · ')};
 }
 if(w&&u&&w.id!==u.id){
  if(!ui.preview&&!s.pendingLink)return {title,body:w.acted?'행동 완료 · 눌러서 상태 확인':'선택 전환 · 이동 '+w.move+' · 사거리 '+w.range};
  return blocked('동료가 서 있어요. 지나갈 수는 있어요.');
 }
 if(u?.acted)return blocked('이번 턴 행동을 마쳤어요.');
 if(ui.stops&&!step)return blocked('이동력 '+u.move+' 안에 닿는 길이 없어요.');
 const info=step?(step.cost?'이동 '+step.cost+' · 잔여 '+(u.move-step.cost):'제자리 행동'):w?(w.acted?'행동 완료':'이동 '+w.move+' · 사거리 '+w.range):'이동 비용 '+price;
 return {title,body:[info,explain(state,p,u,step)].filter(Boolean).join(' · ')};
}
