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

// 판정 지연과 입력 보정은 안무에 적용하지 않는다. 홀드 꼬리와 놓친 음은 표본에서 제외한다.
export function timingReport(offsets,input){
  if(offsets.length<8)return '';
  const median=values=>{
    const sorted=values.slice().sort((a,b)=>a-b);
    return Math.round((sorted[(sorted.length-1)>>1]+sorted[sorted.length>>1])/2);
  };
  const delta=median(offsets);
  const spread=median(offsets.map(n=>Math.abs(n-delta)));
  const text='입력 중앙값 · '+(delta===0?'정박':Math.abs(delta)+' ms '+(delta>0?'늦음':'빠름'));
  if(spread>30)return text+' · 편차가 커요. 박자 측정으로 확인해 보세요.';
  if(Math.abs(delta)<20)return text;
  const suggested=Math.max(-240,Math.min(240,Math.round((input+delta)/5)*5));
  return text+' · 다음 연주에 입력 보정 '+(suggested>0?'+':'')+suggested+' ms를 시도해 보세요.';
}
