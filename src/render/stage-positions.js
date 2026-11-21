// 외부 전용 무대 좌표(0~1). 실내 가구·계산대·손님 동선과 공유하지 않는다.
const POINTS=Object.freeze([{x:.5,y:.43},{x:.2,y:.43},{x:.8,y:.43},{x:.34,y:.80},{x:.66,y:.80}]);
export function outdoorStagePositions(ids){
 const order=[...ids].sort((a,b)=>Number(b==='neo')-Number(a==='neo'));
 return Object.fromEntries(order.map((id,i)=>[id,{...POINTS[i%POINTS.length]}]));
}
export function stagePositions(state){
 if(state.stage?.activeUntil==null)return null;
 return outdoorStagePositions(state.stage.performers.filter(id=>state.people[id]?.activity==='performing'));
}
