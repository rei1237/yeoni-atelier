import {allies} from './board.js';
import {step} from './battle.js';
import {blockade,fallen} from './operation.js';
import {phaseInfo} from './oath-phases.js';

export function retryAdvice(s){
 const o=s.operation;
 if(!o||s.result==='win'||s.result==='quit')return '';
 if(o.kind==='boss'&&phaseInfo(s,s.units[s.oath?.target])?.locked)
  return '월정서약으로 각 단계의 예고에 대응해야 결계를 넘을 수 있어요.';
 if(s.result==='wiped'&&o.exposed)
  return '호위할 동료를 두 칸 안에 두세요. 혼자 떨어지면 한 대에 피해를 '+o.exposed+' 더 받아요.';
 if(s.result==='timeout'&&blockade(s)==='closed')
  return o.pairedSeal?'두 지휘관에게 한 번씩 서약으로 대응해 귀환로를 여세요.':'한 지휘관에게 서약으로 두 번 대응하면 귀환로가 열려요.';
 if(s.result==='timeout'&&o.exposed&&s.prep?.relay===1)
  return '옆 칸에서 아직 행동하지 않은 동료에게 인계하면 같은 턴에 귀환 지점까지 더 갈 수 있어요.';
 return '';
}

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
 const responses=events.filter(e=>e.reaction);
 return {party,waiting,out,advice,lost,result:next.result,responses};
}
