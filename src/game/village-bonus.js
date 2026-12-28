import {longStory} from './term.js';

export const VILLAGE_SCORE=550_000;
// 이전 정규 영업은 마감 원장의 기록만 쓴다. 접대료·팁·다른 사례금은 합산하지 않는다.
export function villageOffer(state,kind){
 if(!longStory(state))return null;
 const key='village:'+kind+':'+state.day;
 if(state.ledger.rewards[key])return {claimed:true};
 return {key,...recentSales(state)};
}

export function recentSales(state){
 const recent=Object.values(state.ledger.settlements||{}).filter(s=>Number.isFinite(s?.sales)&&s.sales>=0).slice(-3);
 const total=recent.reduce((sum,s)=>sum+s.sales,0);
 return {count:recent.length,average:recent.length?Math.floor(total/recent.length):0};
}

// 0.01% 단위. 공연은 55만~100만점, 방어는 레벨 1~20과 승리 시 남는 HP 1~6을 반영한다.
export function villageQuote(offer,kind,{score,level,gate}){
 if(!offer?.average)return null;
 let rate;
 if(kind==='performance'&&score>=VILLAGE_SCORE&&score<=1_000_000){
  rate=400+Math.round(400*(score-VILLAGE_SCORE)/(1_000_000-VILLAGE_SCORE));
 }else if(kind==='defense'&&level>=1&&level<=20&&gate>=1&&gate<=6){
  rate=400+Math.round(300*(level-1)/19)+20*(gate-1);
 }else return null;
 const {count,average}=offer;
 return {count,average,rate,amount:Math.floor(average*rate/10_000)};
}

// 정식 공연과 정식 방어는 같은 순에 각각 한 번 받을 수 있다. 재전송은 원래 게임 영수증을 돌려준다.
export function claimVillageBonus(state,kind,result){
 const offer=villageOffer(state,kind);
 const bonus=villageQuote(offer,kind,result);
 if(!bonus?.amount)return null;
 state.ledger.rewards[offer.key]=bonus;
 return bonus;
}
