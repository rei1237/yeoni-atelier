import {zoneOf,fieldLock,trained} from './access.js';
import {defenseOpen} from '../game/interference.js';
import {episode,fieldOrder} from './episodes.js';
import {canVisit,nextBattle} from './road.js';
import {expeditionKey} from './bookmark.js';
import {replay} from './battle.js';
import {resident} from './residents.js';
export {portrait} from './residents.js';

// 게임 외전. 실제 의뢰 순서와 의뢰인의 사정은 지도와 카페에서 함께 읽는다.
export const lettersFor=s=>fieldOrder.filter(id=>s.ledger.rewards[receiptKey(id)]).reverse().map(request);
const cases={
 road04:'청토끼가 주문서를 맷돌에 쑤셔 넣었습니다. 맷돌을 고칠 동안 문간을 부탁해요.',
 road05:'어젯밤에 복숭아가 몽땅 사라졌어요. 씨앗이 떨어진 길을 따라가서 한 바구니만 찾아 주세요.',
 road06:'식재료점 앞 시식대까지 뒤지러 왔어! 내일 카페에 보낼 사과 한 알만 같이 지켜 주라.',
 road08:'풍차 날개에 배달 지도가 걸렸어요. 제가 날개를 멈출 테니 지도 좀 가져와 주세요.',
 road09:'마지막 구두 한 짝을 깁다가 작업실에 갇혔어요. 다리 건너 빨간 지붕 아래예요!',
 road10:'구두 찾아 줘서 고마워. 그런데 다리에서 발소리가 하나 줄었어. 맨 뒤에 걷던 아이를 찾아 줘.',
 road11:'정류장을 막고 막차 표를 되팔고 있어요. 손님들을 태울 수 있게 길을 터 주세요.',
 road12:'열두 시 종을 울려야 배가 떠납니다. 청토끼가 훔쳐 간 종추를 찾아 주세요.',
 road13:'밧줄이 풀려서 배가 부두에서 멀어져요. 먼저 내린 손님이 혼자 남았어요!',
 road15:'갈대숲에 친구가 갇혔어요. 우리 노래에 답하는 목소리를 따라가 주세요.',
 road16:'외상값 대신 창가 의자를 내놓으래요. 강가에 실려 간 의자를 찾아 주세요.',
 road17:'도장 한 번이면 공짜로 건너게 해 준댔는데 귀갓길이 사라졌어요. 계약서를 찾아 주세요.',
 road19:'도둑맞은 도장으로 우리끼리 빌려 준 시간까지 빚으로 올렸어요. 젖은 장부를 건져 주세요.',
 road20:'객석에 물이 차올라요. 비상등 아래 웅크린 관객을 데리고 나와 주세요.',
 road21:'루네에게 분홍 리본을 받은 손님이 아직 안 나왔어요. 맨 뒷줄을 확인해 주실래요?',
 road22:'비가 새는 지붕 아래 악보가 남았어요. 용역들이 다시 오기 전에 가져다주세요.',
 road23:'건너편에 카페 간판을 베껴 예약금을 가로채는 자들이 있어요. 손님들을 데려와 주세요.',
 road24:'광산으로 가던 빵이 계단에 쏟아졌어요. 아직 따뜻할 때 담아 올 수 있을까요?',
 road26:'쉬는 시간까지 담보로 잡혔습니다. 원래 근무표를 붙일 때까지 지켜 주세요.',
 road27:'누가 악보에서 쉼표만 오려 가요. 산길에 떨어진 악보집부터 챙겨 주세요.',
 road28:'빗물에 지웠던 가사가 떠올랐어. 종이가 다 젖기 전에 내 노트를 찾아 줘.',
 road29:'우물 아래서 제 목소리로 차를 주문하네요. 누가 진짜인지 보여 줄 테니 좀 꺼내 주세요!',
 road30:'아이가 용역을 피해 산으로 갔어요. 큰 짐승 발자국 옆 작은 발자국을 따라가 주세요.',
 road31:'놈들이 봉인 끈을 끊어 팔고 있어요. 마지막 매듭을 지켜 주세요.',
 road33:'가마 앞에 문지기 몫의 푸른 잔을 놓았어요. 흑월의 그림자가 삼키기 전에 가져가 주세요.',
 road34:'팻말이 밤새 제멋대로 돌아갔어요. 주전자를 두드릴 테니 소리를 따라 저를 찾아 주세요.',
 road35:'달이 기울 때마다 꽃이 씨앗으로 돌아가요. 벌들이 길을 잃기 전에 꽃씨를 모아 주세요.',
 road36:'유리벽에 새긴 예약 명단을 지우러 왔어요. 내일 오실 분들의 이름을 지켜 주세요.',
 road37:'의자 하나만 더 있으면 다 같이 먹을 수 있어요. 산길에 두고 온 의자를 부탁해요.',
 road38:'마지막 승객이 아직 승강장 끝에 있어요. 기적이 두 번 울리기 전에 데려와 주세요.',
 road39:'표 뒷면에 작은 글씨로 살려 달라고 쓰여 있어요. 검표소에 갇힌 동료의 글씨예요.',
 road40:'수리비를 받겠다며 멀쩡한 간판을 뜯어 갔어요. 골목에 흩어진 글자를 찾아 주세요.',
 road41:'탑의 시계를 압수해 놓고 연체료를 매겨요. 바늘을 되찾게 도와주세요.',
 road42:'문을 나서도 같은 방으로 돌아와요. 복도 끝에서 손님이 계속 문을 두드리고 있어요.',
 road44:'달이 뜨기도 전에 우물에서 그림자가 올라와요. 양동이를 끌어올릴 때까지 막아 주세요.',
 road45:'처음 마신 차의 맛이 기억나지 않아요. 그날 썼던 작은 찻잔을 찾아 줄래요?',
 road46:'청토끼들이 분실물을 경매에 넘긴답니다. 주인이 찾으러 오기 전에 되찾아 주세요.',
 road47:'첫 곡이 끝나도 객석 문이 열리지 않아요. 문 안쪽의 관객을 데리고 나와 주세요.',
 road48:'공연이 끝났는데 연주자가 못 나와요. 무대 뒤를 지키는 녀석들을 쫓아 주세요.',
 road49:'흑월이 마감 시간을 삼켰어요. 불이 켜진 마지막 창문 아래서 기다릴게요.',
 road50:'이웃에게 나눠 줄 빵 바구니가 사라졌어요. 갓 구운 빵 냄새를 따라가 볼래요?',
 road51:'창가에 둘이 앉기로 했는데 흑월이 예약표를 삼켰어요. 꽃잎을 꽂아 둔 표를 찾아 주세요.',

 garden:'청토끼 용역들이 영업 중인 가게마다 휴업 딱지를 붙입니다. 카페 앞에서 막아 주세요.',
 road02:'용역들이 오븐 문을 뜯어 가려다 경첩을 휘어 놨어요. 수리하는 동안 뒷문을 지켜 주세요.',
 road03:'파란 귀가 밀가루 자루 밑으로 보였어요. 아침에 쓸 밀가루를 되찾아 주세요.',
 hill:'청토끼들이 배달 지도를 찢어 흩뿌렸어요. 언덕에 갇힌 우편배달부를 도와주세요.',
 marsh:'가게로 갈 짐이 갈대밭에서 사라져요. 청토끼 짐꾼들이 수레를 빼돌리는 곳을 찾아 주세요.',
 river:'청토끼 금융의 주인이 수문을 잠갔어요. 빚을 갚은 사람에게도 통행료를 받는 저 배를 멈춰 주세요.',
 mine:'교대 종이 사라져 광부들이 길을 잃었어요. 무성이 등불을 켜면 그 빛을 따라 데려와 주세요.',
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
 return {id,title:e.title,...resident(id),reason:cases[id],boss,
  gold:boss?bosses[id]:100000+25000*(e.number-1)};
}
export const money=n=>n.toLocaleString('ko-KR')+'G';
let cachedRaw,cachedData;
function readBoard(store){
 try{
  const raw=store.getItem(expeditionKey);
  if(cachedRaw!==raw){
   const parsed=JSON.parse(raw);
   if(parsed?.run){
    const run=replay(parsed.run);
    if(!run.result)parsed.resume=run.field;
   }
   cachedData=parsed;cachedRaw=raw;
  }
  return cachedData;
 }catch{return}
}
export function cafeCareer(store){
 const career=readBoard(store)?.career;
 return career?.wins?career:{wins:{}};
}
export function cafeBoard(s,store){
 const data=readBoard(store);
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
// 승리창은 현재 열린 카페와 출전 당시의 의뢰인을 대조한다. 정산은 귀환 시 기록을 재생해 별도로 검증한다.
export function requestPayout(s,battle){
 const prep=battle?.prep;
 if(battle?.result!=='win'||prep?.practice===1)return '';
 if(prep?.requestOwner&&(!s?.meta?.devData||s.meta.createdAt!==prep.requestOwner))return 'detached';
 if(s?.ledger?.rewards?.[receiptKey(battle.field)])return 'paid';
 if(!prep?.requestOwner||prep.raid!==1)return '';
 if(s.mode!=='prep'||s.activity||s.paused||s.interior?.draft||
   (prep.growth===1&&!defenseOpen(s))||(prep.moonRank!=null&&!trained(s,zoneOf(battle.field))))return 'waiting';
 return 'ready';
}
export function verifiedReward(s,proof){
 if(proof?.prep?.practice===1)return;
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
