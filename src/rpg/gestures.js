export function gestures(el,pan,zoom,tap,revision=()=>0){
 const points=new Map();
 let dragged=false,start,rev;
 const distance=()=>{const [a,b]=points.values();return b?Math.hypot(a.x-b.x,a.y-b.y):0};
 el.onpointerdown=e=>{
  if(!points.size){rev=revision();dragged=false;start=[e.clientX,e.clientY]}else dragged=true;
  points.set(e.pointerId,{x:e.clientX,y:e.clientY});el.setPointerCapture(e.pointerId);
 };
 el.onpointermove=e=>{
  const p=points.get(e.pointerId);if(!p||rev===null||rev!==revision())return;
  const before=distance(),dx=e.clientX-p.x,dy=e.clientY-p.y;
  p.x=e.clientX;p.y=e.clientY;
  dragged||=Math.hypot(p.x-start[0],p.y-start[1])>6;
  if(before>5)zoom(distance()/before);else if(dragged)pan(dx,dy);
 };
 el.onpointercancel=e=>points.delete(e.pointerId);
 el.onpointerup=e=>{
  if(points.delete(e.pointerId)&&!dragged&&rev!==null&&rev===revision())tap(e.clientX,e.clientY);
 };
 el.onwheel=e=>{e.preventDefault();if(revision()!==null)zoom(e.deltaY>0?.9:1.11)};
}
