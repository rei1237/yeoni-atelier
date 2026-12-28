// 전장 좌표 100이 한 칸이다. 애니메이션 속도와 무관하게 같은 거리에서는 같은 발이 닿는다.
const profiles={
 neo_cat:      {pace:240,step:48,rise:4.6,kind:'cat'},
 yeoni_pig:    {pace:302,step:36,rise:3.6,kind:'pig'},
 luna:         {pace:268,step:45,rise:6.4,kind:'rabbit'},
 shade_blob:   {pace:235,step:100,rise:18,kind:'gel'},
 shade_bat:    {pace:174,step:87,rise:5,kind:'wing'},
 clock:        {pace:214,step:94,rise:3,kind:'wing'},
 shade_hand:   {pace:204,step:67,rise:3,kind:'hand'},
 blue_rabbit:  {pace:230,step:61,rise:8,kind:'scout'},
 seohanbi_tiger:{pace:207,step:56,rise:5,kind:'tiger'}
};
// 방향 전환에도 거리 기반 발 디딤을 유지한다.
Object.assign(profiles,{
 seohanbi:profiles.seohanbi_tiger,
 'yun@yun_garden':{pace:267,step:51,rise:3,kind:'walk'},
 museong:{pace:246,step:48,rise:2,kind:'walk'},
 moka:{pace:232,step:39,rise:5,kind:'walk'},
 luna_sis:{pace:264,step:38,rise:4,kind:'walk'},
 solv:{pace:238,step:54,rise:4,kind:'walk'},
 bambi:{pace:258,step:45,rise:3,kind:'walk'},
 lune:{pace:268,step:48,rise:2,kind:'walk'},
 raven:{pace:224,step:52,rise:2,kind:'walk'}
});
const ordinary={pace:257,step:47,rise:3.1,kind:'walk'};
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
export const facing=([x,y],[a,b])=>Math.abs(a-x)>Math.abs(b-y)?a<x?1:2:b<y?3:0;
const mix=(x,y,t)=>x+(y-x)*t;

// 양발은 한 걸음 차이로 교대한다. 지지하는 동안 발의 월드 좌표는 고정된다.
// 발끝이 떨어지면 다음 디딤점으로 넘어간다. 반환값의 높이는 지면 기준이다.
export function paw(phase,stride){
 const f=phase%2,air=clamp((f-.76)/1.24);
 return {offset:(.38-f+2*smooth(air))*stride,lift:Math.sin(Math.PI*air)**2};
}

// 출발·마지막 칸에서만 가감속하고 모퉁이에서는 잠깐 속도를 줄인다.
// 직선의 중간 칸은 등속으로 통과한다. 모서리를 비스듬히 잘라 가지 않는다.
function travel(t,edge){
 if(t<edge)return t*t/(2*edge*(1-edge));
 if(t>1-edge)return 1-travel(1-t,edge);
 return (t-edge/2)/(1-edge);
}
export function stridePlan(form,points){
 const style=profiles[form]||ordinary,n=points.length-1;
 const dirs=points.slice(1).map((p,i)=>facing(points[i],p));
 const turns=dirs.map((dir,i)=>i&&dir!==dirs[i-1]?1:0);
 const {kind,step,pace,rise}=style;
 const lead=kind==='wing'?36:62,tail=kind==='wing'?46:84;
 const duration=pace*n+turns.reduce((a,b)=>a+b,0)*38+54;
 const ms=lead+duration+tail;
 function at(t){
  const clock=clamp(t)*ms;
  const start=smooth(clock/lead),stop=smooth((clock-lead-duration)/tail);
  const raw=n*travel(clamp((clock-lead)/duration),Math.min(.25,92/duration));
  const i=Math.min(n-1,Math.floor(raw)),a=points[i],b=points[i+1];
  const part=raw-i,dir=dirs[i];
  const corner=part<.5?turns[i]:turns[i+1];
  const gap=part<.5?part:1-part;
  const braking=corner ? .48*(1-smooth(gap/.46)) : 0;
  const along=part+(part<.5?-1:1)*gap*braking;
  const distance=(i+along)*100;
  const point=[mix(a[0],b[0],along),mix(a[1],b[1],along)];
  const phase=distance/step,beat=phase%1;
  const push=smooth(distance/18)*smooth((n*100-distance)/20);
  const action=push*(1-braking);
  const ready=Math.sin(start*Math.PI),land=Math.sin(stop*Math.PI);
  const moving=start*(1-stop);
  const load=ready*2.7+land*2.2+braking*3;
  const arc=Math.sin(Math.PI*beat);
  const lift=rise*action*(kind==='gel'?arc:arc*arc);
  const contacts=kind==='wing'?0:Math.floor(phase);
  const stepFrame=Math.floor((phase*2+.5)%4);
  const frame=action<.24?(kind==='walk'||kind==='tiger'?0:1):stepFrame;
  return {point,dir,frame,kind,moving,phase,beat,step,action,load,lift,contacts,ready,land,
   direction:[Math.sign(b[0]-a[0]),Math.sign(b[1]-a[1])]};
 }
 return {ms,at};
}

// 두 사람의 보폭은 유지하되 같은 순간 서로의 칸에 닿도록 맞춘다.
export function swapPlan(u,v,a,b){
 const first=stridePlan(u.form,[a,b]),second=stridePlan(v.form,[b,a]);
 function sideStep(id,plan,start,t){
  const stride=plan.at(t),point=stride.point;
  const distance=Math.hypot(point[0]-start[0],point[1]-start[1]);
  const arc=distance<100?45*Math.sin(Math.PI*distance/100):0;
  point[0]-=stride.direction[1]*arc;
  point[1]+=stride.direction[0]*arc;
  return {move:id,stride,point};
 }
 return {ms:Math.max(first.ms,second.ms),at:t=>({
  ...sideStep(u.id,first,a,t),partner:sideStep(v.id,second,b,t)
 })};
}
