export function gestures(el,pan,zoom,tap,revision=()=>0,hold){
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
  if(before>5)zoom(distance()/before);else if(dragged)pan(dx,dy);
 };
 el.onpointercancel=el.onlostpointercapture=e=>{if(points.delete(e.pointerId))cancel()};
 el.onpointerup=e=>{
  if(!points.delete(e.pointerId))return;
  clearTimeout(timer);
  if(!dragged&&active()&&Math.hypot(e.clientX-start[0],e.clientY-start[1])<=6)tap(e.clientX,e.clientY);
 };
 if(hold)el.oncontextmenu=e=>e.preventDefault();
 el.onwheel=e=>{e.preventDefault();if(revision()!==null)zoom(e.deltaY>0?.9:1.11)};
}
