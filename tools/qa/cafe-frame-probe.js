// 개발 브라우저에서만 명시적으로 주입하는 측정기. 제품 코드에서 import하지 않는다.
export function installFrameProbe(){
 if(window.__perfMeasure)return;
 const rows=[],long=[],changes=[],timer=[],orig=requestAnimationFrame.bind(window);
 let active=false,frame=null;
 const draw=CanvasRenderingContext2D.prototype.drawImage;
 CanvasRenderingContext2D.prototype.drawImage=function(...args){if(frame)frame.images++;return draw.apply(this,args);};
 const write=Storage.prototype.setItem;
 Storage.prototype.setItem=function(...args){const t=performance.now();try{return write.apply(this,args);}finally{if(active&&frame)frame.save+=performance.now()-t;}};
 const timeout=window.setTimeout.bind(window);
 window.setTimeout=(fn,ms,...args)=>{
  if(fn?.name!=='cafeFrameWatch')return timeout(fn,ms,...args);
  return timeout(function(){if(!active)return fn();const s=performance.now(),r={ts:s,start:s,images:0,save:0,timer:true},prev=window.__yeoni?.state?.shift?.elapsedMs;frame=r;
   try{return fn();}finally{r.end=performance.now();r.sim=window.__yeoni?.state?.shift?.elapsedMs;if(r.sim!==prev)rows.push(r);frame=null;}
  },ms,...args);
 };
 window.requestAnimationFrame=fn=>orig(ts=>{
  if(fn.name!=='tick'||!active)return fn(ts);const s=performance.now(),r={ts,start:s,images:0,save:0};frame=r;
  try{return fn(ts);}finally{r.end=performance.now();r.sim=window.__yeoni?.state?.shift?.elapsedMs;rows.push(r);frame=null;}
 });
 new PerformanceObserver(obs=>{if(active)for(const e of obs.getEntries())long.push([e.startTime,e.duration]);}).observe({type:'longtask',buffered:false});
 document.addEventListener('visibilitychange',()=>{if(active)changes.push([performance.now(),document.visibilityState]);});
 window.__perfMeasure=(ms=7600)=>new Promise(resolve=>{
  const from=performance.now(),initial=window.__yeoni?.state?.shift?.elapsedMs,intervals=[];let previous=0;
  active=true;
  const id=setInterval(()=>timer.push(performance.now()),50);
  function sample(ts){if(!active)return;if(previous)intervals.push([ts,ts-previous,document.visibilityState]);previous=ts;orig(sample);}orig(sample);
  setTimeout(()=>{active=false;clearInterval(id);const s=window.__yeoni?.state;
   resolve({initial,from,to:performance.now(),rows,long,timer,changes,intervals,focus:document.hasFocus(),view:[innerWidth,innerHeight,devicePixelRatio],coarse:matchMedia('(pointer:coarse)').matches,mode:s?.mode,elapsed:s?.shift?.elapsedMs,people:Object.keys(s?.customers||{}).length,stage:s?.stage?.activeUntil!=null,sheet:window.__yeoni?.ui?.sheet?.kind,ua:navigator.userAgent});
  },ms);
 });
}
