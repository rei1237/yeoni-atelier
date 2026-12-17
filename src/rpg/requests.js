import {zoneOf,fieldLock,trained} from './access.js';
import {defenseOpen} from '../game/interference.js';
import {episode,fieldOrder} from './episodes.js';
import {canVisit,nextBattle} from './road.js';
import {expeditionKey} from './bookmark.js';
import {replay} from './battle.js';

// 게임 외전. 실제 의뢰 순서와 의뢰인의 사정은 지도와 카페에서 함께 읽는다.
const clients=[
 '꽃등 상인회','빵집 주인','밀가루 배달원','방앗간 주인','과수원지기','모카',
 '언덕 우편배달부','풍차 수리공','구두 수선공','솔브','막차 차장','시계탑 종지기',
 '나루 뱃사공','배달 조합','갈대밭 합창단','강가 찻집 주인','나루 상인회','연화 나루 뱃사공',
 '외상 장부의 단골','소극장 주인','객석 안내원','악보 필사자','건너편 가게 주인','광산 배달원',
 '광부 조합','야간 교대반','악보점 주인','레이븐','우물지기','아이를 찾는 가족','봉인을 지키는 마을','산길 순찰대',
 '찻잔 공방','숲길 안내인','양봉장 주인','온실지기','산장 주인','막차 기관사','역무원','간판장이','시계 수리공','여관 주인',
 '성문 교대조','우물가 주민','찻집 단골','분실물 보관소','무대 감독','마지막 관객','야간 근무자','이웃 빵집','창가를 찾는 손님','마을 상인 연합'
];
const cases={
 road04:'청토끼가 주문서를 맷돌에 쑤셔 넣었습니다. 맷돌을 고칠 동안 문간을 부탁해요.',
 road05:'복숭아를 몽땅 뺏기고 씨만 남았어요. 과수원으로 가는 길을 열어 주세요.',
 road06:'시식대까지 뒤지러 왔어! 내일 카페에 보낼 사과 한 알만 같이 지켜 주라.',
 road08:'용역들이 네 풍차 밑에 지도를 나눠 숨겼어요. 날개를 멈출 동안 저들을 막아 주세요.',
 road09:'한 짝씩만 내주고 나머지는 돈을 달래요. 다리 건너 작업실을 되찾아 주세요.',
 road10:'뒤처진 아이가 있어요. 다들 건널 때까지 다리 입구를 맡아 줄래요?',
 road11:'정류장을 막고 막차 표를 되팔고 있어요. 손님들을 태울 수 있게 길을 터 주세요.',
 road12:'열두 시 종을 울려야 배가 떠납니다. 청토끼가 훔쳐 간 종추를 찾아 주세요.',
 road13:'청토끼들이 밧줄을 당겨 부두를 접고 있어요. 손님들이 내릴 때까지만 막아 주세요.',
 road15:'갈대숲에 친구가 갇혔어요. 노랫소리를 따라 수색할 동안 곁을 지켜 주세요.',
 road16:'외상값이라며 의자까지 강에 던졌어요. 남은 창가 자리라도 지켜 주세요.',
 road17:'도장 한 번이면 공짜로 건너게 해 준댔는데 귀갓길이 사라졌어요. 계약서를 찾아 주세요.',
 road19:'도둑맞은 도장으로 우리끼리 빌려 준 시간까지 빚으로 올렸어요. 젖은 장부를 건져 주세요.',
 road20:'용역들이 객석에 물을 들였어요. 다들 빠져나올 때까지 등불을 지켜 주세요.',
 road21:'뒷줄에 리본을 묶어 둔 손님이 아직 안 나왔어요. 같이 찾아 주실래요?',
 road22:'비가 새는 지붕 아래 악보가 남았어요. 용역들이 다시 오기 전에 가져다주세요.',
 road23:'건너편에 카페 간판을 베껴 예약금을 가로채는 자들이 있어요. 손님들을 데려와 주세요.',
 road24:'광산에 올려 보낸 빵이 조각조각 흩어졌어요. 계단에 매복한 놈들을 쫓아 주세요.',
 road26:'쉬는 시간까지 담보로 잡혔습니다. 원래 근무표를 붙일 때까지 지켜 주세요.',
 road27:'악보에서 쉼표만 오려 가는 무리가 있어요. 산길에서 다음 배달을 맞아 주세요.',
 road28:'빗물에 계약서 밑글씨가 보인다. 저들이 노트를 가져가기 전에 읽을 시간을 벌어 줘.',
 road29:'우물에 대고 주문하면 한 잔이 더 청구돼요. 아래서 대답하는 녀석을 찾아 주세요.',
 road30:'아이가 용역을 피해 산으로 갔어요. 큰 짐승 발자국 옆 작은 발자국을 따라가 주세요.',
 road31:'놈들이 봉인 끈을 끊어 팔고 있어요. 마지막 매듭을 지켜 주세요.',
 road33:'흑월의 그림자가 가마를 덮었어요. 주문받은 푸른 찻잔이 다 식기 전에 길을 열어 주세요.',
 road34:'청토끼들이 세 갈래 길에 전부 통행료 팻말을 세웠어요. 주전자 소리가 나는 길을 되찾아 주세요.',
 road35:'달이 기울 때마다 꽃이 씨앗으로 돌아가요. 벌들이 집에 올 때까지 꽃밭을 지켜 주세요.',
 road36:'유리벽에 새긴 예약 명단을 지우러 왔어요. 내일 오실 분들의 이름을 지켜 주세요.',
 road37:'산장 문 앞에서 자릿세를 걷네요. 식탁을 차리는 동안 손님들을 들여보내 주세요.',
 road38:'용역이 승객 명부를 들고 달아났어요. 막차를 출발시킬 수 있게 승강장을 비워 주세요.',
 road39:'표 뒷면에 구조 요청이 있어요. 검표소에 갇힌 손님을 구해 주세요.',
 road40:'수리비를 뜯으려고 간판 글자를 떼 가네요. 골목에 불을 켤 때까지 지켜 주세요.',
 road41:'탑의 시계를 압수해 놓고 연체료를 매겨요. 바늘을 되찾게 도와주세요.',
 road42:'문을 나서도 같은 방으로 돌아옵니다. 출구에 붙은 푸른 부적을 떼어 주세요.',
 road44:'달이 뜨기도 전에 우물에서 그림자가 올라와요. 물을 길을 동안 막아 주세요.',
 road45:'첫 방문의 기억까지 저울에 달아 가져간대요. 처음 차를 마신 날을 돌려주세요.',
 road46:'청토끼들이 맡겨 둔 물건을 경매에 넘긴답니다. 주인들이 올 때까지 지켜 주세요.',
 road47:'객석 입구를 막고 표를 두 번 팔아요. 첫 곡이 끝나기 전에 문을 열어 주세요.',
 road48:'공연이 끝났는데 연주자가 못 나와요. 무대 뒤를 지키는 녀석들을 쫓아 주세요.',
 road49:'흑월이 마감 시간을 삼켰어요. 마지막 근무자가 나올 때까지 문을 잡아 주세요.',
 road50:'반나절밖에 남지 않았어요. 이웃에게 나눌 빵을 굽는 동안 오븐을 지켜 주세요.',
 road51:'예약한 자리를 검은 달이 차지했어요. 아침에 둘이 앉을 창가를 되찾아 주세요.',

 garden:'청토끼 용역들이 영업 중인 가게마다 휴업 딱지를 붙입니다. 카페 앞에서 막아 주세요.',
 road02:'용역들이 오븐 문을 뜯어 가려다 경첩을 휘어 놨어요. 수리하는 동안 뒷문을 지켜 주세요.',
 road03:'파란 귀가 밀가루 자루 밑으로 보였어요. 아침에 쓸 밀가루를 되찾아 주세요.',
 hill:'청토끼들이 배달 지도를 찢어 흩뿌렸어요. 언덕에 갇힌 우편배달부를 도와주세요.',
 marsh:'가게로 갈 짐이 갈대밭에서 사라져요. 청토끼 짐꾼들이 수레를 빼돌리는 곳을 찾아 주세요.',
 river:'청토끼 금융의 주인이 수문을 잠갔어요. 빚을 갚은 사람에게도 통행료를 받는 저 배를 멈춰 주세요.',
 mine:'용역들이 교대 종을 훔쳐 광부들이 나오지 못해요. 무성이 등불을 켜면 갱도 입구를 지켜 주세요.',
 hunt:'청토끼들이 봉인을 훼손한 뒤 검은 호랑이가 아무도 통과시키지 않아요. 함께 문을 지킬 힘이 있다는 걸 보여 주세요.',
 keep:'청토끼들이 교대 편지를 가로챘어요. 성문을 막은 용역들을 몰아내고 파수꾼을 집에 보내 주세요.',
 eclipse:'용역들이 빼앗은 영업 시간이 흑월을 키웠어요. 마지막 달력까지 삼키기 전에 멈춰 주세요.'
};
const bosses={river:2000000,hunt:4000000,eclipse:10000000};
export const specialRequests=()=>Object.keys(bosses).map(request);
export const receiptKey=id=>'defense-request:'+id;
export function requestProgress(s){
 const receipts=fieldOrder.map(id=>s.ledger.rewards[receiptKey(id)]).filter(Boolean);
 return {paid:receipts.length,total:fieldOrder.length,
  gold:receipts.reduce((sum,r)=>sum+(Number.isSafeInteger(r.gold)?r.gold:0),0)};
}
export function request(id){
 const e=episode(id);if(!e)return;
 const boss=Object.hasOwn(bosses,id);
 return {id,title:e.title,client:clients[e.number-1],reason:cases[id],boss,
  gold:boss?bosses[id]:100000+25000*(e.number-1)};
}
export const money=n=>n.toLocaleString('ko-KR')+'G';
let cachedRaw,cachedData;
export function cafeBoard(s,store){
 let data;try{
  const raw=store.getItem(expeditionKey);
  if(cachedRaw!==raw){
   const parsed=JSON.parse(raw);
   if(parsed?.run){
    const run=replay(parsed.run);
    if(!run.result)parsed.resume=run.field;
   }
   cachedData=parsed;cachedRaw=raw;
  }
  data=cachedData;
 }catch{return}
 const wins=data?.career?.wins||{};
 const id=data?.resume||nextBattle(wins)||fieldOrder.find(k=>!s.ledger.rewards[receiptKey(k)]);
 const q=request(id);if(!q)return;
 const paid=!!s.ledger.rewards[receiptKey(id)];
 return {...q,lock:data?.resume?'':fieldLock(s,wins,id),resume:!!data?.resume,paid,attached:!data?.resume||data.run.prep?.requestOwner===s.meta.createdAt};
}
export function eligible(s,id,wins){
 return defenseOpen(s)&&!!s?.meta?.devData&&s.meta.createdAt&&s.mode==='prep'&&!s.activity&&!s.paused&&
  !s.interior?.draft&&episode(id)&&trained(s,zoneOf(id))&&!fieldLock(s,wins,id)&&canVisit(id,wins)&&!s.ledger.rewards[receiptKey(id)];
}
export function verifiedReward(s,proof){
 // 기존 승리의 미정산 영수증은 유지하고 새 출전은 사건을 본 카페에서만 정산한다.
 if(proof?.prep?.growth===1&&!defenseOpen(s))return;
 if(!s?.meta?.devData||!s.meta.createdAt||s.mode!=='prep'||s.activity||s.paused||s.interior?.draft||
   proof?.prep?.requestOwner!==s.meta.createdAt||proof?.prep?.raid!==1||proof?.rulesVersion!==4)return;
 try{
  const battle=replay(proof);
  if(battle.result!=='win'||(proof.prep.moonRank!=null&&!trained(s,zoneOf(battle.field))))return;
  const q=request(battle.field);
  return q&&{key:receiptKey(q.id),gold:q.gold,zone:zoneOf(q.id)};
 }catch{}
}
export function pendingRequests(s,store){
 let entries;
 try{entries=JSON.parse(store.getItem(expeditionKey))?.requests}catch{}
 if(!entries)return [];
 return fieldOrder.filter(id=>!s.ledger.rewards[receiptKey(id)]&&entries[id]?.mapId==='EXP/'+id&&
  entries[id]?.prep?.requestOwner===s.meta.createdAt).map(id=>entries[id]);
}
