import {allies} from './board.js';
import {district} from './road.js';

// 한 쌍이 주고받는 대사다. 사건을 겪은 시점에 둘 다 출전해 있어야 한다.
const local={
 garden:{
  signal:['luna','언니, 주문 종이 울려! 손님이 몇 분이야?','neo','두 귀에 한 명씩 세지 마라. 지원군이다.'],
  stop:['yeoni','종은 압수! 우리 카페에 달까?','neo','그걸 치면 청토끼가 온다.'],
  wave:['yeoni','단체 손님은 예약하랬잖아!','luna','언니, 저 사람들 의자도 들고 가!'],
  scout:['luna','밀가루 발자국이 뒷문까지 나 있어!','yeoni','쉿, 따라가 보자. 빵이 제 발로 걸어올 리는 없잖아.'],
  trap:['yeoni','꿀악! 반죽에 귀가 두 개 돋았어!','neo','반죽은 도망가지 않는다. 옆을 봐라.']
 },
 hill:{
  signal:['luna','바람개비가 자꾸 한쪽만 가리켜!','neo','바람은 반대로 분다. 신호다.'],
  wave:['yeoni','저렇게 뛰면 막차 탈 수 있을 텐데.','neo','일단 저들을 다음 차로 보내자.'],
  scout:['yeoni','구두 한 짝이 혼자 뛰어가네?','luna','남은 한 짝도 급히 따라오는데?']
 },
 river:{
  signal:['luna','영냥아, 배 한 척 더 온대!','neo','노 젓는 소리가 없다. 밧줄을 살펴라.'],
  stop:['yeoni','통행료로 빵 한 개? 잔돈은?','neo','부스러기로 준단다. 그러니 못 지나가지.'],
  wave:['yeoni','저 배에 몇 명이나 탔길래 저렇게 기울어?','luna','토끼는 둘인데 장부가 열두 권이야!'],
  trap:['luna','물에서 파란 귀가 솟았어!','yeoni','수영은 잘하네. 양심은 어디다 빠뜨렸대?']
 },
 marsh:{
  signal:['yeoni','갈대가 자꾸 내 쪽으로 인사하는데?','neo','한 줄만 허리를 굽힌다. 발소리를 들어라.'],
  scout:['luna','갈대 사이에 당근을 꽂아 놨어.','yeoni','표지판 취향이 한결같아.'],
  trap:['yeoni','늪에 발이 빠졌는데 누가 신발을 벗겨!','neo','잡아라. 반대쪽도 노리고 있다.']
 },
 mine:{
  signal:['yun','교대 종이 두 번 더 울렸네.','neo','쉬는 시간까지 훔치는군.'],
  scout:['luna','우리가 셋인데 그림자는 넷이야!','yun','넷째 양반은 먼저 퇴근시켰네.'],
  wave:['yun','이 골목은 한 줄로 와야 지나가네.','neo','친절하게 줄을 세워 주지 마라.']
 },
 hunt:{
  signal:['yun','호랑이 앞에서 피리를 불다니 배짱 한번 좋군.','neo','뒷발이 벌써 도망칠 자세다.'],
  wave:['luna','영냥아, 저 호랑이도 턱을 긁어 주면…','neo','안 된다. 나도 안 된다.'],
  trap:['yun','저쪽 바위가 조금 전엔 숨을 쉬었네.','luna','지금은 재채기까지 했어!']
 },
 keep:{
  signal:['luna','교대하러 왔다는데 문 열어 줄까?','neo','암호가 당근이라면 닫아라.'],
  scout:['yeoni','경비병이 투구에 귀 구멍을 두 개나 뚫었어.','luna','언니, 저건 변장이지? 우리도 귀가 있어서…'],
  wave:['yeoni','이 성엔 뒷문이 몇 개야?','neo','방금 하나 더 만들었군.']
 },
 eclipse:{
  signal:['luna','달력에 내일이 하나 더 생겼어!','neo','가짜다. 둘 다 월요일이다.'],
  seal:['yeoni','돌려받은 아침엔 일찍 일어나야겠지?','neo','너는 자라. 첫 물은 내가 올리겠다.'],
  wave:['luna','저 애들도 내일 아침이 무서운 걸까?','yeoni','그럼 같이 먹자고 하자. 일단 장부는 내려놓고!']
 }
};
const pairs=[
 ['luna_sis','괜찮아요. 밀대도 챙겨 왔어요.','luna','언니, 그건 왜 또 두 개야?'],
 ['moka','이 배달길은 별 반 개야.','yeoni','반 개는 나 마중 나왔다고 준 거지?'],
 ['solv','셋에 맞춰 가자. 하나, 둘…','neo','이미 지나갔다.'],
 ['bambi','조용히 갈게. 한 소절만.','luna','밤비야, 나도 모르게 박수 칠 뻔했어!'],
 ['lune','조명은 나한테 맡겨.','yeoni','내 그림자 다리 좀 길게 부탁해!'],
 ['museong','저 나무로 의자 두 개는 나오겠군.','yun','자네도 일할 생각부터 나는가?'],
 ['raven','한 마디 쉬어. 지금.','neo','좋다. 발소리가 들린다.'],
 ['seohanbi','발톱을 숨기고 걷는 연습부터 해 볼까요?','neo','나는 늘 그렇게 걷는다.'],
 ['luna','영냥아, 저쪽에 귀가 보여!','neo','그건 네 그림자다. 옆에 하나 더 있다.'],
 ['yeoni','작전 끝나면 뭐 먹을래?','neo','네가 반으로 자르고 큰 쪽을 내게 줘라.'],
 ['yun','자네 모자에 흙이 묻었네.','neo','전투가 끝나도 그 얘긴 비밀이다.']
];
const scenes={
 stop:['neo','신호는 끊었다.','luna','그럼 내가 대신 종 칠게. 아, 치면 안 되지!'],
 trap:['luna','발소리가 우리 쪽으로 오는데?','neo','그럼 우리가 먼저 얼굴을 보여 주자.'],
 scout:['neo','수풀 속에 귀가 두 쌍이다.','luna','한 쌍은 내 거야! 나머진 도망갔어.'],
 block:['yeoni','오늘은 만석이에요!','neo','골목도 빈자리가 없군.'],
 danger:['luna','문 열어 놓으라고 했는데 어떡해!','yeoni','손님한테만! 저 귀부터 내보내자.'],
 rescue:['luna','내 손 꼭 잡아. 같이 가자!','neo','내 꼬리는 손이 아니다.'],
 cargo:['yeoni','무거운 쪽은 내가 들게!','luna','언니, 왜 둘 다 가벼운 쪽만 남았지?'],
 firstAid:['yeoni','다 나았어! 이번엔 디저트로 부탁해.','luna','그건 처방전이 두 장 필요해!'],
 combo:['neo','내가 묶인 쪽을 맡겠다.','yeoni','역시 우리 호흡 별 다섯 개!'],
 bread:['luna','언니, 밀가루가 뒷문에서 뚝 끊겨!','neo','그 옆을 봐라. 재채기 참는 귀가 보인다.']
};
const fallback={
 signal:'신호가 간다. 다음 골목을 경계하자.',wave:'지원군이다. 옆길을 조심해!',trap:'숨어 있던 녀석이 나왔어!',
 stop:'신호가 끊겼어!',scout:'복병이 들켰어. 길이 비었어!',rescue:'집까지 함께 가자.',cargo:'짐을 찾았어!',danger:'입구를 되찾자!',block:'골목을 막았어!',seal:'봉인이 풀렸어!'
};
export function banter(s,events,key){
 const o=s.operation;
 if(!o||o.spoken.includes(key)||events.some(e=>e.kind==='talk'))return;
 const party=allies(s);
 if(party.length<2)return;
 const present=id=>party.some(v=>v.id===id);
 const suitable=line=>line&&present(line[0])&&present(line[2]);
 const line=[local[district(s.field)]?.[key],scenes[key]].find(suitable);
 const guests=pairs.find(p=>suitable(p)&&!o.spoken.includes(p[0]));
 if(!line&&!guests&&!fallback[key])return;
 const [id,a,other,b]=line||guests||[party[0].id,fallback[key],party[1].id,'좋아, 같이 가자!'];
 o.spoken.push(key);
 if(!line&&guests)o.spoken.push(id);
 events.push({kind:'talk',id,a,other,b,incident:key});
}
