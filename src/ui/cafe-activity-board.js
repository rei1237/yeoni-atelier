import {btn} from './dom.js';

export function activityBoard(visit=false,shift=false){
 const stop=(sheet,file,label,title)=>btn({action:'sheet.open',args:{sheet},title,
  label:'<img alt="" src="assets/illustrated/'+file+'.webp"><span>'+label+'</span>'});
 if(visit)return '<nav class="activity-board visit-stops" aria-label="카페 활동">'+
  stop('tea','icons/yeoni_moon_latte','티타임','동료와 티타임')+
  stop('visit-door','objects/moon_lamp','외출','마을 의뢰 · 방어전 · 공연')+
  stop('visit-neo','portraits/neo_cat','사냥','영냥이 사냥')+'</nav>';
 return '<nav class="activity-board" aria-label="동료와 마을 활동">'+
  (shift?'':stop('companions','portraits/luna_sis','동료','동료와 인연 · 방어대 합류 조건'))+
  stop('outings','objects/moon_lamp','마을 활동','방어전 · 공연')+'</nav>';
}
