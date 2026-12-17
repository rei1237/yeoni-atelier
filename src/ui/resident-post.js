import {zoneOf} from '../rpg/access.js';
import {districts} from '../game/route-gifts.js';

// 정산된 편지에서만 여는 후일담. 대화는 다시 읽어도 보상이나 전투 기록을 바꾸지 않는다.
const afterwords={
 garden:[
  ['첫 꽃등은 누가 달았어요?', '빵집 막내가 까치발로 달았어요. 그래서 제일 낮은 등이 제일 먼저 켜져요.'],
  ['우리 창문에서도 보여요!', '아까 그 창문에서 하얀 귀 두 개가 흔들렸지요? 저도 손을 흔들었답니다.']],
 road02:[
  ['오븐 소리는 좀 어때요?', '끼익 소리가 사라져서 다들 늦잠을 잤지 뭐예요. 내일부턴 빵 냄새로 깨워야겠어요.'],
  ['루나가 빵을 꼭 안고 갔어요.', '안에 작은 딸기 두 알을 넣었어요. 자매가 어느 쪽으로 잘라도 하나씩 먹을 수 있게요.']],
 road06:[
  ['별 다섯이면 만점이지?', '한 칸은 비워 두려고 했는데 말이야. 네가 사과에 씌운 그 작은 모자, 좀 귀엽더라.'],
  ['어디서 노랫소리가 나던데?', '그건… 사과 닦는 박자야. 후렴만 한 번 더 들려줄까?']],
 road10:[
  ['아이가 따라올 수 있었어?', '내가 너무 빨랐더라. 이번 곡은 그 애가 첫 박을 셌어.'],
  ['다리 위에서 춤춰도 돼?', '살금살금, 발끝으로만. 물고기들도 구경하러 올라왔어.']],
 road12:[
  ['마지막 종은 왜 작게 울렸어요?', '종탑에 새가 둥지를 틀었거든요. 막내가 오늘 처음으로 고개를 내밀었어요.'],
  ['배에서 뭐라고 답했나요?', '긴 불빛 하나, 짧은 불빛 하나. 무사히 건너면 차 한잔하자는 약속이지요.']],
 river:[
  ['배 맨 앞에 앉아도 돼요?', '그럼요. 나루에 닿을 때까지 발아래로 별이 쏟아질 거예요.'],
  ['종지기한테도 안부 전해 주세요.', '마침 기슭에 나와 있네요. 찻잔 두 개를 들고 손을 흔드는 게 보이세요?']],
 road24:[
  ['광부들이 좋아했어요?', '다들 뜨거운 빵을 장갑처럼 쥐고 있더라고요. 한참을 먹지도 않고요.'],
  ['빈 바구니가 무거워 보여요.', '다들 고맙다고 돌멩이를 하나씩 넣어 줬어요. 빛에 비추면 반짝반짝해요.']],
 road28:[
  ['마지막 줄에는 뭐라고 썼어?', '다녀왔어. 그 한마디에 음을 여섯 개나 붙였더군.'],
  ['노트 구석의 고양이는 뭐야?', '젖은 잉크가 번져서 귀만 그려 봤다. 영냥이한텐 아직 비밀이다.']],
 hunt:[
  ['첫 교대는 누가 맡았어요?', '제가 손을 들었는데 커다란 앞발에 가렸어요. 오늘은 둘이 같이 서기로 했지요.'],
  ['산길에도 꽃등을 달까요?', '낮은 가지에 하나만 부탁해요. 길을 잃은 아이 눈높이에 맞춰서요.']],
 road38:[
  ['몇 명이 탔는지 세셨어요?', '한 명이 자꾸 모자랐는데 제가 저를 빼먹었더군요. 이제 출발합니다!'],
  ['마지막 칸에 뭐가 있어요?', '집에 가져갈 꽃등이 가득해요. 터널을 지나면 별이 열차 안으로 들어오지요.']],
 road45:[
  ['그날 누구랑 오셨어요?', '혼자 왔는데 나갈 때는 셋이었어요. 길을 알려 준다며 토끼 자매가 따라나왔지요.'],
  ['이제 어떤 맛이었는지 기억나요?', '살짝 짰어요. 처음 혼자 가게를 연 날이라 울면서 마셨거든요.']],
 eclipse:[
  ['첫 주문은 뭘로 할까요?', '따뜻한 차 한 주전자요. 이번에는 계산대에 있던 분까지 다 같이 앉아 마셔요.'],
  ['꽃등은 이제 꺼도 될까요?', '가장 낮은 꽃등 하나만 남겨 주세요. 야근한 이웃도 집에 오는 길을 찾도록요.']]
};

export function residentPost(state,board){
 const letters=board.lettersFor(state),{paid,total}=board.requestProgress(state);
 if(!letters.length)return '';
 function entry(q){
  const receipt=state.ledger.rewards[board.receiptKey(q.id)];
  const amount=Number.isSafeInteger(receipt.gold)?' · '+board.money(receipt.gold)+' 수령':'';
  const talk=(afterwords[q.id]||[]).map(([ask,answer])=>
   `<details class="afterword" name="ask-${q.id}"><summary>${ask}</summary><p>${answer}</p></details>`).join('');
  return `<article data-key="${q.id}">${board.portrait(q.face)}<div><b>${q.client}</b><small>${q.number}. ${q.title}${amount}</small><p>${q.thanks}</p>${talk}</div></article>`;
 }
 const zones=[...new Set(letters.map(q=>zoneOf(q.id)))];
 const groups=zones.map(zone=>{
  const entries=letters.filter(q=>zoneOf(q.id)===zone);
  return `<details data-key="zone-${zone}" class="district-mail"><summary>${districts[zone]} · ${entries.length}통</summary>${entries.map(entry).join('')}</details>`;
 });
 return `<details class="resident-post"><summary>주민의 답장　${paid} / ${total}</summary>${zones.length>1?groups.join(''):letters.map(entry).join('')}</details>`;
}
