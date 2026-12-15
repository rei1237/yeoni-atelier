import {btn} from './dom.js';
const badge=file=>'<img alt="" src="assets/illustrated/'+file+'.webp">';

export function activityBoard(visit=false,shift=false){
 if(visit){
  const stop=(action,sheet,file,label,title)=>btn({action,args:sheet?{sheet}:{},title,
   label:'<img alt="" src="assets/illustrated/'+file+'.webp"><span>'+label+'</span>'});
  return '<nav class="activity-board visit-stops" aria-label="카페 활동">'+
   stop('sheet.open','tea','icons/yeoni_moon_latte','티타임','동료와 티타임')+
   stop('sheet.open','requests','badges/luna','의뢰','마을 의뢰 · 턴제 전투')+
   stop('activities.defense',null,'objects/moon_lamp','방어전','거점 방어전 · 실시간 배치')+
   stop('sheet.open','visit-neo','badges/neo_cat','사냥','영냥이 사냥')+
   stop('activities.performance',null,'badges/moka','공연','리듬 공연')+'</nav>';
 }
 return '<nav class="activity-board" aria-label="카페 의뢰판과 무대">'+
   (shift?'':btn({action:'sheet.open',args:{sheet:'companions'},title:'동료와 인연 · 방어대 합류 조건',label:badge('badges/luna')+'<span>동료</span>'}))+
   btn({action:'activities.defense',label:badge('objects/moon_lamp')+'<span>방어전</span>'})+
   btn({action:'activities.performance',label:badge('badges/moka')+'<span>공연</span>'})+'</nav>';
}

export function wallNotices(view,visit=false){
 const width=100, left=Math.round(view.ox+7.5*(view.pitch||view.tile)-width/2);
 const top=Math.max(4,Math.round(view.oy-2.45*view.tile));
 // 표지판이 벽 밖으로 나가면 하단 의뢰판으로 계속 접근할 수 있다.
 if(top+44>view.oy || left<0 || left+width>view.w)return '';
 return `<nav class="cafe-wall-notices" aria-label="카페 벽 게시판" style="left:${left}px;top:${top}px">
 ${btn({action:visit?'sheet.open':'activities.wall',args:visit?{sheet:'requests'}:{kind:'defense'},title:'벽에 걸린 방어 의뢰판 열기',label:'<span>'+(visit?'마을 의뢰':'방어 의뢰')+'</span>'})}
 ${btn({action:'activities.wall',args:{kind:'performance'},title:'벽에 걸린 공연 포스터 열기',label:'<span>공연</span>'})}</nav>`;
}
