// 보상은 엔진에서 즉시 확정하고, 완료된 작업만 차례로 재생한다.
export const FARM_MOTION_MS=1800;
export function queueFarmMotion(ui,event,now){
 ui.farmMotions??=[];
 ui.farmMotions.push({...event,at:now});
}
export function currentFarmMotion(ui,now){
 while(ui.farmMotions?.length&&ui.farmMotions[0].startedAt!=null&&now-ui.farmMotions[0].startedAt>=FARM_MOTION_MS)ui.farmMotions.shift();
 return ui.farmMotions?.[0]||null;
}
// 작업 공간→가운데 통로→다음 밭 앞. 프레임 속도와 무관한 이동, 도착 후 작업 시계를 시작한다.
export function farmMotionStep(ui,motion,now,target,aisle,reduced=false){
 const dt=Math.min(100,Math.max(0,now-(ui.farmMoveAt??now)));ui.farmMoveAt=now;
 ui.farmPosition??={x:aisle,y:24};
 // 회전·창 크기 변경은 보행으로 세지 않고 같은 통로로 옮긴다.
 const path=ui.farmTravel;
 const resize=aisle-(path?.aisle??aisle);
 if(resize)ui.farmPosition.x+=resize;
 // 스크롤 중 CSS 소수점 오차로 밭 앞까지 온 배우가 통로로 되돌아가지 않도록 한다.
 if(!path||resize||path.motion!==motion||Math.hypot(path.target.x-target.x,path.target.y-target.y)>.5){
  const atTarget=Math.hypot(target.x-ui.farmPosition.x,target.y-ui.farmPosition.y)<.1;
  ui.farmTravel={motion,aisle,target:{...target},points:atTarget?[]:[{x:aisle,y:ui.farmPosition.y},{x:aisle,y:target.y},{...target}]};
 }
 const points=ui.farmTravel.points;
 let remaining=dt*.14,facing='down';
 if(reduced){ui.farmPosition={...target};points.length=0;}
 while(points.length){
  const next=points[0],dx=next.x-ui.farmPosition.x,dy=next.y-ui.farmPosition.y,d=Math.hypot(dx,dy);
  if(d<.1){points.shift();continue;}
  facing=Math.abs(dx)>Math.abs(dy)?dx<0?'left':'right':dy<0?'up':'down';
  if(remaining<=0)break;
  const step=Math.min(d,remaining);ui.farmPosition.x+=dx/d*step;ui.farmPosition.y+=dy/d*step;remaining-=step;
  ui.farmWalkDistance=(ui.farmWalkDistance||0)+step;
  if(step===d)points.shift();
 }
 const walking=points.length>0;
 if(motion&&!walking&&motion.startedAt==null)motion.startedAt=now;
 return {walking,facing,distance:ui.farmWalkDistance||0,age:motion?.startedAt!=null?now-motion.startedAt:0};
}
