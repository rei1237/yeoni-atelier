// 보이는 동료를 고르면 시점을 고정하고, 잘린 축만 한 칸 여유를 두고 드러낸다.
export function revealAlly(cam,rect,[x,y]){
 for(const [axis,span,point] of [['x',rect.width,x],['y',rect.height,y]]){
  const half=span*50/cam.size,delta=point-cam[axis];
  if(Math.abs(delta)>half-60)cam[axis]=point-Math.sign(delta)*Math.max(0,half-140);
 }
}

// 확대 한계와 지도의 가장자리는 각각 여기와 그리기 단계에서 맞춘다.
export function zoomCamera(cam,rect,f,x,y){
 const next=Math.min(2.3,Math.max(.44,cam.zoom*f));
 if(cam.size&&Number.isFinite(x)&&Number.isFinite(y)){
  const delta=100*(1-cam.zoom/next)/cam.size;
  cam.x+=(x-rect.left-rect.width/2)*delta;
  cam.y+=(y-rect.top-rect.height/2)*delta;
 }
 cam.zoom=next;
}
// 공격 예측이 뜨며 카메라가 움직여도 같은 자리의 더블클릭은 한 번만 받는다.
export function singleClick(tap){
 let last;
 return (x,y,e)=>{
  if(e.pointerType==='mouse'){
   if(last&&e.timeStamp-last.time<200&&Math.hypot(x-last.x,y-last.y)<=6)return;
   last={x,y,time:e.timeStamp};
  }else last=null;
  tap(x,y);
 };
}
export function gestures(el,pan,zoom,tap,revision=()=>0,hold,afterDrag){
 const points=new Map();
 let dragged=false,start,rev,timer;
 const cancel=()=>{clearTimeout(timer);dragged=true};
 const active=()=>rev!==null&&rev===revision();
 const distance=()=>{const [a,b]=points.values();return b?Math.hypot(a.x-b.x,a.y-b.y):0};
 el.onpointerdown=e=>{
  if(e.button!==0)return;
  if(!points.size){
   rev=revision();dragged=false;start=[e.clientX,e.clientY];
   if(hold&&active())timer=setTimeout(()=>{
    if(!dragged&&active()){cancel();hold(...start)}
   },490);
  }else cancel();
  points.set(e.pointerId,{x:e.clientX,y:e.clientY});el.setPointerCapture(e.pointerId);
 };
 el.onpointermove=e=>{
  const p=points.get(e.pointerId);if(!p||!active())return;
  const before=distance(),dx=e.clientX-p.x,dy=e.clientY-p.y;
  p.x=e.clientX;p.y=e.clientY;
  if(!dragged&&Math.hypot(p.x-start[0],p.y-start[1])>6)cancel();
  if(before>5){
   const [a,b]=points.values();
   zoom(distance()/before,(a.x+b.x)/2,(a.y+b.y)/2);
  }else if(dragged)pan(dx,dy);
 };
 el.onpointercancel=el.onlostpointercapture=e=>{if(points.delete(e.pointerId))cancel()};
 el.onpointerup=e=>{
  if(!points.delete(e.pointerId))return;
  clearTimeout(timer);
  if(!active())return;
  if(!dragged&&Math.hypot(e.clientX-start[0],e.clientY-start[1])<=6)tap(e.clientX,e.clientY,e);
  else if(!points.size&&e.pointerType==='mouse')afterDrag?.(e.clientX,e.clientY);
 };
 if(hold)el.oncontextmenu=e=>e.preventDefault();
 el.onwheel=e=>{
  if(e.ctrlKey||e.metaKey||!e.deltaY||revision()===null)return;
  e.preventDefault();
  if(points.size)cancel();
  const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?120:1);
  zoom(Math.exp(-Math.max(-120,Math.min(120,pixels))*.0011),e.clientX,e.clientY,true);
 };
}
