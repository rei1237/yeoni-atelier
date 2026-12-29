// TEMP · 체력 경계와 공격 범위. 지난 원정에는 덱 버전이 없어 기존 규칙을 쓴다.
const stages={
 river:[
  ['장부 봉인','인접한 칸 공격',1],
  ['역류','두세 칸 공격 · 붙어서 회피',3],
  ['수문 쇄도','십자 네 칸 공격',4]
 ],
 hunt:[
  ['첫 발자국','두 칸 안에 포효',2],
  ['그림자 사냥','가장 먼 동료의 자리와 인접 칸 추적',64],
  ['범의 귀환','한 칸과 세 칸 공격 · 두 칸은 안전',3]
 ],
 eclipse:[
  ['보름 거울','십자 세 칸 공격',3],
  ['그믐 분광','동료가 있던 자리와 인접 칸 추적',64],
  ['개기월식','인접 칸과 홀수 턴 십자 · 짝수 턴 대각선',6]
 ],
 rush:[['돌진','가까운 동료 추격'],['돌파','인접 공격 피해 +2']],
 porter:[['겹짐','수송로 차단'],['짐 풀기','방어하지 않은 동료에게 피해 +2']],
 guard:[['방패벽','거점 경계'],['철벽','두 칸 이상 떨어진 공격의 피해 −2']],
 bat:[['밤울림','약한 동료 추적'],['밤사냥','HP가 절반 이하인 동료에게 피해 +3']],
 bell:[['종소리','인접한 칸 공격',1],['겹울림','두 칸 안에 울림',2]]
};

// 결계 해제는 대응한 구간에서만 유효하다. 다음 체력 경계로 넘어가는 즉시 새 결계가 생긴다.
export function phaseInfo(s,boss){
 if(s.prep?.deck?.version!==1||!s.oath||!boss?.enemy||!boss.hp)return null;
 if(!boss.commander&&(s.oath.target!==boss.id||s.operation?.kind!=='boss'))return null;
 const phases=stages[boss.commander||s.field];
 if(!phases)return null;
 const total=phases.length;
 const number=total+1-Math.ceil(boss.hp*total/boss.maxHp);
 const [name,rule,range]=phases[number-1];
 const threshold=Math.floor(boss.maxHp*(total-number)/total);
 const next=phases[number]?'HP '+threshold+' · '+phases[number][0]+' · '+phases[number][1]:'';
 const locked=!boss.commander&&(s.oath.broken!==s.round||s.oath.brokenPhase!==number);
 return {number,total,name,rule,range,next,threshold,locked};
}

// TEMP · 새 고난도 최종전에서만 2단계부터 방패대장의 호위가 붙는다.
export function eclipseGuard(s,includeFirst=false){
 return s.prep?.eclipseGuard===1&&s.field==='eclipse'&&s.difficulty===2&&!s.prep.practice&&
  s.prep.court===1&&s.prep.oath===2&&s.operation?.n===52&&!s.operation.guardBroken&&
  s.units.hand?.commander==='guard'&&s.units.hand.hp>0&&phaseInfo(s,s.units.eclipse)?.number>=(includeFirst?1:2);
}
// 서약 피해에는 관여하지 않는다. 회심·기술 배율까지 계산한 뒤 대상별로 한 번만 줄인다.
export const guardDamage=(amount,guarded)=>guarded?Math.ceil(amount/2):amount;
export const fieldHit=(s,v,amount)=>limitHit(s,v,guardDamage(amount,v.id==='eclipse'&&eclipseGuard(s)));

// 대응 전에는 경계 바로 앞에서, 성공해도 다음 경계에서 멈춘다. 수문과 봉인 조건은 끝까지 지킨다.
export function wardHint(s,v){
 const phase=phaseInfo(s,v);
 if(!phase||v.commander||limitHit(s,v,1))return '';
 if(phase.locked&&s.round===s.limit&&s.oath.round===s.round)
  return '마지막 턴의 서약을 이미 썼어요. 이대로는 결계를 풀 수 없어요.';
 if(v.hp===1&&s.field==='river'&&!s.boardChanges.gate)return '수문을 열어야 마무리할 수 있어요.';
 if(v.hp===1&&s.field==='eclipse'&&!s.operation.unsealed)return '봉인을 먼저 풀어 주세요.';
 return (s.oath.round===s.round?'다음 턴 ':'')+'월정서약에서 이 보스의 예고에 맞춰 주세요.';
}

export function limitHit(s,v,amount,answered=false){
 if(!v||v.commander)return amount;
 const phase=phaseInfo(s,v);
 if(!phase)return amount;
 const objective=s.field==='river'&&!s.boardChanges.gate||s.field==='eclipse'&&!s.operation.unsealed;
 const floor=Math.max(Number(objective),phase.threshold+Number(phase.locked&&!answered));
 return Math.max(0,Math.min(amount,v.hp-floor));
}
