// 게임 내 카페 매출로 하는 영냥이 훈련. TEMP, 윤달 공방 연구와 별도다.
export const sessions=[
 [10,1800],[45,3000],[90,4500],[140,5500],[200,7000],[300,8500],
 [420,11000],[560,14000],[720,17000],[900,20000]
];
export function training(s){
 let level=0;
 while(level<sessions.length&&s.ledger.rewards['training:neo:'+(level+1)])level++;
 const [orders,cost]=sessions[level]||[0,0];
 const left=Math.max(0,orders-s.stats.served);
 const reason=level===sessions.length?'훈련 완료':s.mode!=='prep'||s.interior.draft?'영업 준비 중에 훈련할 수 있어요':
  !s.huntUnlocked?'사냥터를 먼저 열어 주세요':left?'손님 '+left+'명 더 응대':s.gold<cost?'골드가 부족해요':'';
 return {level,cost,left,reason,hp:level*24,dmg:level*.12};
}
export function train(s,level){
 const t=training(s);
 if(t.reason||t.level!==level)return {ok:false,reason:t.reason||'훈련 단계를 다시 확인해 주세요'};
 s.gold-=t.cost;
 s.ledger.rewards['training:neo:'+(level+1)]={day:s.day,cost:t.cost};
 return {ok:true,cost:t.cost};
}
