// 미디어가 재생된 시각이 원점이다. 음원은 공식 스트림을 직접 재생한다.
export function eventTime(stamp,origin=performance.timeOrigin,now=performance.now()){
  if(!Number.isFinite(stamp)||stamp<=0)return now;
  return stamp>1e12?stamp-origin:stamp;
}
export function audibleTime(media,now=performance.now(),context=null){
  let delay=0;
  const output=context?.getOutputTimestamp?.();
  if(output?.performanceTime>0&&context.state==='running'){
    const renderedAt=output.contextTime+(now-output.performanceTime)/1000;
    delay=Math.min(.4,Math.max(0,context.currentTime-renderedAt));
  }
  return Math.max(0,(media.currentTime-delay)*1000);
}
export function inputTime(media,event,offset,context=null){
  const now=performance.now();
  const sinceEvent=Math.max(0,now-eventTime(event.timeStamp,performance.timeOrigin,now));
  return Math.max(0,audibleTime(media,now,context)-sinceEvent-offset);
}
