// 발 위치의 최소 간격. 난수·렌더링과 독립된 결정론적 보행 회피.
export const ACTOR_GAP=.64;
// 똑바로 선 두 배우가 한 줄에 설 때 머리부터 발까지 차지하는 칸 수.
const WALK_WIDTH=.98,WALK_HEIGHT=1.75;
const bodyDistance=(dx,dy)=>Math.max(Math.abs(dx)/WALK_WIDTH,Math.abs(dy)/WALK_HEIGHT);
export function entranceBusy(state,entrance,guest){
 const x=entrance.x+.5,y=entrance.y+.5;
 return cafeActors(state).some(a=>{
  if(a===guest)return false;
  const dx=a.x-x,dy=a.y-y;
  // 입구를 향해 오는 퇴장 손님이 먼저 문턱을 건넌다.
  if(a.state==='leaving'&&a.path?.length<=4)return true;
  if(a.state==='checkout'&&a.payAt!=null&&Math.abs(dx)+Math.abs(dy)<4)return true;
  // 앞서 들어간 손님은 이미 같은 방향으로 걷는다. 좁은 입구의 정상 입장 속도를 유지한다.
  return a.state==='entering'?Math.hypot(dx,dy)<ACTOR_GAP:bodyDistance(dx,dy)<1;
 });
}
export const cafeActors=s=>[...Object.values(s.staff||{}),...Object.values(s.customers||{})].filter(a=>!a.enterWaiting);
// 예약만 한 채 걸어가는 손님과 의자에 실제로 도착한 손님을 구분한다.
export function guestOnChair(table,c){
 const seat=table?.chair;
 return !!(seat&&c&&table.customerId===c.id&&!c.enterWaiting&&!c.path?.length&&Math.abs(c.x-seat.x-.5)<.08&&Math.abs(c.y-seat.y-.5)<.08);
}
export function trafficStep(e,target,distance,actors,walkable,clearSight=false){
 const dx=target.x-e.x,dy=target.y-e.y,d=Math.hypot(dx,dy);if(d<1e-6)return {x:target.x,y:target.y};
 const step=Math.min(distance,d),ux=dx/d,uy=dy/d;
 const others=actors.filter(a=>a!==e&&Math.hypot(a.x-e.x,a.y-e.y)<(clearSight?2.2:1.5));
 // 입장 손님과 통행 중인 다른 배우가 엇갈릴 때 발뿐 아니라 몸통 폭도 확보한다.
 const walkers=clearSight?others.filter(a=>
   e.state==='entering'&&(a.state==='leaving'||a.state==='checkout'||a.tableNo===0||a.job?.kind==='host'||a.job?.kind==='home')||
   a.state==='entering'&&(e.state==='leaving'||e.state==='checkout'||e.tableNo===0||e.job?.kind==='host'||e.job?.kind==='home')):[];
 // 서로 마주치면 각자 진행 방향의 오른쪽으로 비킨다.
 for(const angle of [0,Math.PI/4,Math.PI/2,-Math.PI/4,-Math.PI/2,Math.PI*3/4]){
  const cos=Math.cos(angle),sin=Math.sin(angle),x=e.x+(ux*cos-uy*sin)*step,y=e.y+(ux*sin+uy*cos)*step;
  if(!walkable(x,y))continue;
  if(walkers.some(a=>bodyDistance(x-a.x,y-a.y)<Math.min(1,bodyDistance(e.x-a.x,e.y-a.y))-.00001))continue;
  if(others.some(a=>{const before=Math.hypot(e.x-a.x,e.y-a.y),after=Math.hypot(x-a.x,y-a.y);if(before<ACTOR_GAP-.001)return after<before+.0001;const vx=x-e.x,vy=y-e.y,t=Math.max(0,Math.min(1,((a.x-e.x)*vx+(a.y-e.y)*vy)/(step*step)));return Math.hypot(e.x+vx*t-a.x,e.y+vy*t-a.y)<ACTOR_GAP-.001;}))continue;
  return {x,y};
 }
 return null;
}
