import {promises,promiseOf,promiseTarget} from '../game/promises.js';
import {treats,special,servedTreat} from '../game/garden-life.js';
import {btn} from './dom.js';

export function todayNote(s){
 const q=promiseOf(s),id=special(s);
 return [q&&promises[q.id][0]+' '+(q.done?'✓':q.served.length+'/'+q.target),id&&treats[id][0]+(servedTreat(s)?' ✓':' 시식')].filter(Boolean).join(' · ');
}
export function guestBook(s){
 if(!s.stats.shiftsCompleted)return '';
 const q=promiseOf(s);
 return '<section class="guest-book"><h3>오늘의 약속</h3><p>한 가지를 골라 손님 도장을 모아 보세요. 영업 전에는 다시 고를 수 있어요.</p>'+
  Object.entries(promises).map(([id,[title,goal]])=>btn({action:'cafe.promise',args:{id},pressed:q?.id===id,
   label:'<b>'+title+'</b><span>'+goal+' × '+promiseTarget(s,id)+'</span><small>도장 '+(s.guestStamps?.[id]||0)+'</small>'})).join('')+
  '<p role="status">'+(todayNote(s)||'오늘은 약속 없이 영업해도 좋아요.')+'</p></section>';
}
export function closingNotes(s,day){
 const q=s.cafePromise?.day===day?s.cafePromise:null;
 const card=s.ledger?.rewards['tasting:'+day];
 if(!q&&!card)return '';
 return '<div class="closing-notes">'+(q?'<p><b>'+promises[q.id][0]+' · '+q.served.length+'/'+q.target+'</b> '+(q.done?'도장 한 개를 받았어요. '+promises[q.id][3]:'다음 영업에 다시 도전해 보세요.')+'</p>':'')+
 (card?'<p><b>'+treats[card.id][0]+' · 농장 경험치 +10</b> '+treats[card.id][3]+'</p>':'')+'</div>';
}
