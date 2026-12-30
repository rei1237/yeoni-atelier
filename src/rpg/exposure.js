// 사용자가 선택한 도착 상태의 예고를 읽는다. 이동 중 가로막힌 적과 회피, 보호막을 반영한다.
export function exposure(state,p,ally){
 const threats=[];
 let total=0;
 for(const i of state.intents){
  const hit=i.hits.find(h=>h.p===p);
  if(!hit||hit.amount==null)continue;
  total+=hit.loss??hit.amount;
  threats.push(i.id);
 }
 const loss=state.prep?.retarget===1||state.prep?.pursuit===1||state.prep?.counter===1?total:Math.max(0,total-(ally.shield||0));
 const fallen=state.counter?.defeated&&state.counter.target===ally.id;
 return {threats,loss,remaining:Math.max(0,ally.hp-loss),lethal:fallen||loss>=ally.hp&&ally.hp>0};
}
export function compareArrival(state,p,ally){
 const {threats,remaining,lethal,loss}=exposure(state,p,ally);
 const names=threats.map(id=>state.units[id].name);
 const risk=lethal?'lethal':loss?'hit':'clear';
 const text=!names.length?'조준 밖 · HP '+remaining:
  names.slice(0,2).join(' · ')+(names.length>2?' 외 '+(names.length-2)+'명':'')+
  (lethal?' · 쓰러질 위험':loss?' · 피해 '+loss+' → HP '+remaining:' · 피해 없음');
 return {threats,risk,text};
}
