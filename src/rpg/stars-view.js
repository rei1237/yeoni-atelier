import {starCard,starResult} from './stars.js';

export function starIcons(count){
 return '<span class="star-icons" role="img" aria-label="별 세 개 중 '+count+'개">'+
  '<span aria-hidden="true">'+'★'.repeat(count)+'<i>'+'☆'.repeat(3-count)+'</i></span></span>';
}

// 이번 전투에서 이룬 목표와 이전에 모아 둔 별을 구분한다.
export function starPanel(career,id,state=null,prior=null){
 const card=starCard(career,id);
 const run=state?.result==='win'&&card.best?starResult(state):null;
 const improved=run&&prior&&(!prior.best||card.best<prior.best);
 let message='목표는 여러 번에 나눠 달성해도 돼요.';
 if(run){
  const added=prior?card.count-prior.count:0;
  message=(added>0?'새 별 '+added+'개 · ':'')+'이번 전투에서 목표 '+run.count+'개 달성';
 }else if(card.count===3)message='별을 모두 모았어요. 최단 턴에 도전해 보세요.';
 return '<section class="star-panel" aria-label="전장별 도전"><div><strong>별 도전 '+starIcons(card.count)+'</strong>'+
  (card.best?'<b>'+(improved?'신기록 ':'최단 ')+card.best+'턴</b>':'')+'</div><ul>'+
  card.goals.map(({label,done},i)=>'<li class="'+(done?'earned':'')+'"><span aria-hidden="true">'+(done?'★':'☆')+'</span>'+
   '<span>'+label+'</span><small>'+(run?.goals[i].done?'이번 전투':done?'달성':'도전 중')+'</small></li>').join('')+
  '</ul><div class="star-note">'+message+'</div></section>';
}
