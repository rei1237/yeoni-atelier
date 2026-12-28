// 수치 표시는 천천히 따라오는 잔상과 분리한다. 스크린 리더에는 현재 값만 읽힌다.
export function lifeMeter(value,max,low=false,still=false){
 const hp=Math.max(0,Math.min(max,value));
 return '<span class="skirmish-life'+(low?' danger':'')+(still?' still':'')+'" style="--life:'+hp/max+'">'+
  '<meter min="0" max="'+max+'" value="'+hp+'" low="'+max*.25+'" optimum="'+max+'" aria-label="체력 '+hp+' / '+max+'"></meter>'+
  '<i aria-hidden="true"></i><i aria-hidden="true"></i></span>';
}
