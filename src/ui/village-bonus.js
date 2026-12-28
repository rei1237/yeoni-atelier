import {villageOffer,villageQuote,VILLAGE_SCORE} from '../game/village-bonus.js';

const money=n=>Number(n).toLocaleString('ko-KR')+'G';
const sales=o=>'최근 영업 '+Number(o.count)+'회 평균 매출 '+money(o.average);
export function villagePreview(state,kind,level){
 const offer=villageOffer(state,kind);
 if(!offer)return '';
 const show=kind==='performance';
 if(offer.claimed)return '마을 사례금 · 이번 순 '+(show?'공연':'방어')+' 몫을 받았어요.';
 const goal=show?'처음 '+VILLAGE_SCORE/10_000+'만 점 이상 달성':'첫 방어 승리';
 const title='<b>마을 사례금 · 이번 순 '+goal+'</b>';
 if(!offer.average)return title+'<br>카페 매출이 생기면 다음 순부터 받을 수 있어요.';
 const min=villageQuote(offer,kind,show?{score:VILLAGE_SCORE}:{level,gate:1});
 const max=villageQuote(offer,kind,show?{score:1_000_000}:{level,gate:6});
 if(!min||!max)return '';
 return title+'<br>'+sales(offer)+'의 '+min.rate/100+'~'+max.rate/100+'%'+
  '<br>'+(show?'점수':'방어 레벨과 남은 HP')+'에 따라 +'+money(min.amount)+'~'+money(max.amount);
}
export function villageBreakdown(v){
 return v?'<b>마을 사례금 +'+money(v.amount)+' 포함</b><br>'+sales(v)+' × '+Number(v.rate)/100+'%':'';
}
