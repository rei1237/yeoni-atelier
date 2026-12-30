// 생명력 감소와 막은 양은 엔진이 기록한 수치만 사용한다.
export function impactText(e){
 if(e.kind==='miss')return {text:e.dodge?'회피 · 피해 0':'빗나감'};
 const blocked=[];
 if(e.guarded)blocked.push('방어 '+e.guarded);
 if(e.absorbed)blocked.push('보호막 '+e.absorbed);
 return {text:(e.reaction?'반격 ':'피해 ')+e.amount,blocked:blocked.join(' · ')};
}

// 아군의 마지막 행동과 적 차례가 한 명령에 함께 들어간다.
// 연출을 생략하거나 되감더라도 현재 전투 기록만 읽는다.
export function enemyReport(s){
 const row=s.history.findLast(h=>h.events.some(e=>e.kind==='enemy'));
 if(!row)return '';
 const moved=new Set();
 let counters=0,returned=0,strikes=0,loss=0,shield=0,guard=0,dodges=0,arrivals=0;
 for(const e of row.events.slice(row.events.findLastIndex(e=>e.kind==='enemy')+1)){
  if(e.kind==='round'||e.kind==='result')break;
  if(e.kind==='move')moved.add(e.id);
  if(e.kind==='arrival')arrivals++;
  if(e.kind==='miss'){strikes++;if(e.dodge)dodges++}
  if(e.kind==='hit'){
   if(e.reaction){counters++;returned+=e.amount;continue}
   strikes++;loss+=e.amount;shield+=e.absorbed||0;guard+=e.guarded||0;
  }
 }
 const actions=[];
 if(moved.size)actions.push(moved.size+'명 이동');
 if(strikes)actions.push(strikes+'회 공격');
 if(!actions.length)actions.push('대기');
 actions.push('피해 '+loss);
 if(guard)actions.push('방어 '+guard);
 if(shield)actions.push('보호막 '+shield);
 if(dodges)actions.push('회피 '+dodges+'회');
 if(counters)actions.push('아군 반격 '+counters+'회 · 준 피해 '+returned);
 if(arrivals)actions.push('증원 '+arrivals+'명');
 return '적 '+actions.join(' · ');
}
