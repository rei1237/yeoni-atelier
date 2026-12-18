import {pos,dist,damage,reach} from './board.js';
import {chapterOf} from './road.js';

// 행동 전에 정하는 우선순위다. 공격할 수 있는 상대를 놓고 멀리 있는 상대를 쫓지는 않는다.
export function canCollect(s,u,p,v){
 return dist(p,pos(v))<=reach(s,u,p)&&damage(s,u,v,p)>0;
}
export function collectionTarget(s,u,party,options){
 const carrier=s.operation?.carrier;
 const source=s.operation?.waves.find(w=>w.status==='waiting'&&s.units[w.source].hp)?.source;
 const post=source?pos(s.units[source]):s.operation?.site;
 const rank=v=>{
  switch(u.raid){
   case 'runner':return Number(v.id!==carrier);
   case 'bat':return party.filter(w=>v!==w&&dist(pos(v),pos(w))===1).length;
   case 'guard':return post?dist(pos(v),post):0;
   case 'lurker':return v.hp/v.maxHp;
   case 'porter':return dist(pos(v),pos(u));
   default:return 0;
  }
 };
 // 우선순위가 같으면 기존의 거리·측면 전술을 따른다.
 const list=party.slice().sort((a,b)=>rank(a)-rank(b));
 return list.find(v=>options.some(({p})=>canCollect(s,u,p,v)))||list[0];
}
export function strikeOrder(u,goal,a,b){
 const difference=dist(a.p,goal)-dist(b.p,goal);
 if(u.raid==='porter')return difference;
 if(u.raid==='signal')return -difference;
 return 0;
}

// TEMP · 카페 인수 빚과 의뢰가 얽힌 외전 대사. 전투 난수와 저장을 쓰지 않는다.
const calls={
 runner:['길목 선점','독촉장이 배달보다 빨라요!','빚 독촉도 당일 배송!','상환일이 먼저 도착했어요!','수금하러 지름길로 왔죠!','장부에 발도장 꾹!','잔금 받으러 달려왔어요!'],
 porter:['짐짝 내려치기','밀린 장부가 이만큼입니다!','한 짐 가득, 전부 독촉장이죠!','영수증은 이쪽 짐칸에!'],
 guard:['장부 호위','장부는 못 가져가요!','완납 도장부터 보여 주세요!','이 선 안쪽은 청토끼 금융입니다!','방패 뒤에 장부가 있죠!'],
 signal:['피리 신호','수금반, 피리 소리 들리죠?','청토끼 금융에서 나왔어요!','삐익! 상환 창구 열어요!'],
 bat:['낙오자 추적','혼자 남은 발소리, 딸랑!','동전 소리 따라, 파닥!','찍! 빈 주머니도 들리지!'],
 lurker:['약점 기습','숨이 찰 때가 수금할 때죠!','독촉장은 풀숲에도 있어요!','잠깐, 도장이 하나 빠졌네요!'],
 clock:['마감 종','땡! 오늘치 장부 닫습니다!','상환일을 알립니다, 땡!','마감 종이 울렸습니다!'],
 cheongtokki:['장부 봉인','어머~ 수문 열쇠는 챙기셨나요?','어머~ 장부 한 장 더 넘길게요.','최약체랍니다~ 장부는 꽤 두껍지만요.'],
 seohanbi_tiger:['고갯마루 포효','빚을 갚느라 동료를 놓치진 마세요.','장부보다 무거운 게 있지요.','함께 돌아갈 힘을 보여 주세요.'],
 heukwol_fragment:['십자 파동','갚지 못한 밤이 돌아왔다.','검은 장부에 그늘을 긋겠다.','네 그림자도 빚을 기억한다.']
};
const regionCalls={
 runner:['꽃등 골목으로 독촉장 왔어요!','강 건너도 수금하러 갑니다!','고갯길도 단숨에!','변경까지 달려왔어요!'],
 porter:['빵 상자보다 무겁죠?','나룻배에 독촉장 실었어요!','광석보다 묵직한 장부요!','달빛 아래 짐 좀 풉시다!'],
 guard:['꽃등 아래 장부는 제가 지킵니다!','나루 장부에 물 한 방울 안 돼요!','고갯길은 제가 막죠!','어두워도 도장은 보여요!'],
 signal:['꽃등 골목에 모이세요!','수금반은 나루에 집합!','산 너머까지 들리죠?','마지막 초소, 응답하세요!'],
 bat:['빵집 처마 밑에 동전 하나!','물소리 틈에 딸랑딸랑!','갱도에 울리는 동전 소리!','달빛에 반짝이는 금화다!'],
 lurker:['꽃등 뒤에도 눈이 있죠!','갈대 사이로 장부가 보이네요!','바위 뒤로 숨으셨나요?','달이 져도 독촉은 계속돼요!'],
 clock:['꽃등 장터 마감입니다!','막배 뜰 시간입니다!','갱도 장부 닫습니다!','변경의 밤을 알립니다!']
};
export function collectionNote(s,u){
 if(s.prep?.collection!==1||!u?.enemy||!u.hp||!calls[u.raid])return null;
 const n=s.operation?.n||1;
 const [title,...lines]=calls[u.raid];
 const peers=Object.values(s.units).filter(v=>v.raid===u.raid);
 const index=peers.findIndex(v=>v.id===u.id);
 if(regionCalls[u.raid])lines.push(regionCalls[u.raid][chapterOf(n)]);
 let name=title;
 if(u.raid==='runner'&&s.operation?.carrier)name='운반자 추격';
 if(u.raid==='signal'&&u.move)name='거리 벌리기';
 if(s.operation?.kind==='defend'&&u.role==='rush')name='입구 돌파';
 if(u.id==='eclipse'&&s.round%2===0)name='그림자 추적';
 return {name,line:lines[(n+s.round+index)%lines.length]};
}
