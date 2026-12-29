// 모든 거리 단위는 한 칸을 100으로 둔다. 판정·방향·난수는 손대지 않고 재생용 자세만 반환한다.
export function restPose(u,flow,selected){
 const airborne=u.form==='shade_bat'||u.form==='clock';
 if(!flow||u.acted)return {turn:0,lift:0,breath:0,clip:'idle',progress:0};
 // 같은 줄에 서 있는 동료끼리 동시에 숨을 쉬거나 눈을 감지 않도록 주기를 달리한다.
 const key=[...u.id].reduce((n,ch)=>n+ch.charCodeAt(0),0);
 const t=flow*18,offset=key*.174;
 const wave=Math.sin(t*Math.PI*2/(1860+key%9*103)+offset);
 const inhale=(1+wave)*.5;
 const calm=selected?1.25:1;
 return {
  turn:Math.sin(t*.0024+offset)*calm*(airborne?.049:.026),
  lift:airborne?4+5.6*wave:0,
  breath:airborne?0:.046*calm*inhale,
  clip:u.form==='shade_bat'?'walk':'idle',
  progress:u.form==='shade_bat'?(t/505+key*.37)%1:(t/(2650+key%5*212)+key*.37)%1
 };
}
// 화면 밖에서 출발하는 배우에게 시선을 옮길 때만 첫 140ms를 쓴다.
// 직선 이동 중에는 좌표를 매 프레임 그대로 따라가야 발과 타일이 어긋나지 않는다.
export function panToActor(camera,point,rect,size,origin=camera,elapsed=140){
 const f=Math.min(1,Math.max(0,elapsed/140)),mix=f*f*(3-2*f);
 for(const [axis,p,span] of [['x',point[0],rect.width],['y',point[1],rect.height]]){
  const margin=Math.max(0,span/size/2-1.7)*100;
  const d=p-camera[axis],goal=camera[axis]+Math.sign(d)*Math.max(0,Math.abs(d)-margin);
  camera[axis]=origin[axis]+mix*(goal-origin[axis]);
 }
}
export function advancePose(stride){
 // 어깨는 먼저 나가고 착지 때 무게가 뒤에 남는다. 발판과 카메라는 stride.point를 그대로 따른다.
 const dx=stride.direction[0],turn=dx*(.054*stride.action-.059*stride.ready+.035*stride.land);
 return {turn,lift:stride.lift-stride.load,breath:0};
}
export function strikePose(a,b,t){
 const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.max(1,Math.hypot(dx,dy));
 // 준비 때 한 발 물러나고 60% 지점에 체중을 싣는다. 타격 후에는 감속하며 제자리로 돌아온다.
 const anticipation=Math.sin(Math.min(1,t/.33)*Math.PI);
 const landing=Math.sin(Math.PI*Math.max(0,Math.min(1,(t-.26)/.72)))**2;
 const stride=landing*(length<=143?20:10)-anticipation*6;
 return {dx:dx/length*stride,dy:dy/length*stride-landing*4,turn:dx/length*(.10*landing-.044*anticipation)};
}
export function placeBody(c,pose){
 c.translate(pose.dx||0,32+(pose.dy||0)-(pose.lift||0));
 c.rotate(pose.turn);
 if(pose.breath)c.scale(1-pose.breath*.32,1+pose.breath);
 c.translate(0,-32);
}
