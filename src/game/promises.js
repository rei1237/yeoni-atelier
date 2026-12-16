import {emit} from './state.js';

// TEMP · 메뉴 가격과 무관한 손님 도장이다. 영업을 열기 전까지는 다시 고를 수 있다.
export const promises={
 friends:['단골 모임','서로 다른 손님 일행',4,'친구랑 따로 왔다가 한 테이블에 앉았어요. 다음엔 넷이 같이 올게요.'],
 shelf:['작은 시식회','서로 다른 메뉴',2,'옆자리에서 한입 얻어먹었어요. 다음에 시킬 메뉴도 정했답니다.'],
 warm:['따끈할 때','음식 점수 70 이상',3,'접시를 내려놓을 때 김이 모락모락 났어요. 저도 모르게 손을 녹였네요.']
};
export const promiseOf=s=>s.cafePromise?.day===s.day?s.cafePromise:null;
export const promiseTarget=(s,id)=>promises[id][2]+Math.min(id==='shelf'?1:4,s.guestStamps?.[id]||0);
export function choosePromise(s,id){
 if(s.mode!=='prep'||s.interior.draft||!s.stats.shiftsCompleted||!Object.hasOwn(promises,id))return {ok:false,reason:'첫 영업을 마친 뒤 준비 시간에 골라 주세요.'};
 const target=promiseTarget(s,id);
 s.cafePromise={id,day:s.day,target,served:[]};
 return {ok:true};
}
export function creditPromise(s,order){
 const q=promiseOf(s);
 if(!q||q.done||!Object.hasOwn(promises,q.id))return;
 if(q.id==='warm'&&!(order.foodScore>=70))return;
 const key=q.id==='friends'?order.visitId:q.id==='shelf'?order.menuId:order.id;
 if(!key||q.served.includes(key))return;
 q.served.push(key);
 if(q.served.length<q.target)return;
 q.done=true;
 const receipt='promise:'+s.day;
 if(s.ledger.rewards[receipt])return;
 s.ledger.rewards[receipt]={id:q.id,target:q.target};
 const stamps=s.guestStamps??={};
 stamps[q.id]=(stamps[q.id]||0)+1;
 emit('guestStamp',{text:promises[q.id][0]+' · 손님 도장 '+stamps[q.id]+'개'});
}
