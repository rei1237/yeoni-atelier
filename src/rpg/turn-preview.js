import {allies} from './board.js';
import {step} from './battle.js';
import {fallen} from './operation.js';

// 턴 종료 확인과 결산이 같은 패배 사유를 읽는다.
export function defeatReason(s){
 if(s.result==='breach')return '두 턴 연속 입구를 내줬어요.';
 if(s.result==='unopposed')return '격파 목표 '+(s.operation.required||1)+'명 중 '+fallen(s)+'명을 쓰러뜨렸어요.';
 if(s.result==='wiped')return '동료가 모두 전투에서 이탈했어요.';
 if(s.result==='timeout')return '제한 턴 안에 목표를 달성하지 못했어요.';
 return '';
}

// 실제 종료 명령처럼 대기 방어, 재조준, 보호막 소진, 지형 회복까지 적용한다.
// step은 복사본만 변경한다. 확정 전에는 명령이나 전투 결과를 저장하지 않는다.
export function previewEnd(s){
 if(s.phase!=='player')return null;
 const {state:next,events}=step(s,{type:'end',revision:s.revision});
 const party=allies(s).map(u=>({id:u.id,hp:u.hp,after:next.units[u.id].hp,waiting:!u.acted}));
 const waiting=party.filter(u=>u.waiting).length;
 const out=party.filter(u=>!u.after).length;
 const breach=next.operation?.breach;
 const reinforcements=events.filter(e=>e.kind==='arrival').length;
 const lost=!!next.result&&next.result!=='win';
 let advice='';
 if(next.result==='breach')advice='입구를 점령한 적을 이번 턴에 물리쳐야 해요.';
 else if(next.result==='unopposed')advice='이번 턴에 적 '+((next.operation.required||1)-fallen(next))+'명을 더 물리쳐야 해요.';
 else if(next.result==='wiped')advice='적의 사거리에서 벗어나거나 동료를 회복해 보세요.';
 else if(lost)advice=defeatReason(next);
 else if(next.result==='win')advice='방어 목표를 달성해요.';
 else if(breach)advice='입구를 내줘요. 다음 턴에 되찾아야 해요.';
 else if(reinforcements)advice='다음 턴에 적 '+reinforcements+'명이 합류해요.';
 return {party,waiting,out,advice,lost,result:next.result};
}
