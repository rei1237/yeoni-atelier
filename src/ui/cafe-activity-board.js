import {btn} from './dom.js';
import {uiIcon,inkIcon} from './moonlight-ui.js';
import {expeditionLink} from './expedition-link.js';
export function activityBoard(visit=false){
 if(visit)return '<nav class="activity-board visit-stops" aria-label="원정과 카페 게시판">'+
  expeditionLink()+
  btn({action:'activities.defense',label:inkIcon('book')+'<span>방어 의뢰</span>'})+
  btn({action:'activities.performance',label:inkIcon('music')+'<span>공연</span>'})+'</nav>';
 return '<nav class="activity-board" aria-label="카페 의뢰판과 무대">'+
   btn({action:'activities.defense',label:uiIcon('book')+'<span>방어 의뢰판</span>'})+
   btn({action:'activities.performance',label:uiIcon('music')+'<span>공연 포스터</span>'})+'</nav>';
}

export function wallNotices(view){
 const width=100, left=Math.round(view.ox+7.5*(view.pitch||view.tile)-width/2);
 const top=Math.max(4,Math.round(view.oy-2.45*view.tile));
 // 표지판이 벽 밖으로 나가면 하단 의뢰판으로 계속 접근할 수 있다.
 if(top+44>view.oy || left<0 || left+width>view.w)return '';
 return `<nav class="cafe-wall-notices" aria-label="카페 벽 게시판" style="left:${left}px;top:${top}px">
 ${btn({action:'activities.wall',args:{kind:'defense'},title:'벽에 걸린 방어 의뢰판 열기',label:'<span>방어 의뢰</span>'})}
 ${btn({action:'activities.wall',args:{kind:'performance'},title:'벽에 걸린 공연 포스터 열기',label:'<span>공연</span>'})}</nav>`;
}
