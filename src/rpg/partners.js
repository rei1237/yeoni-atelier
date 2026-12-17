import {allies} from './board.js';
import {district} from './road.js';

// 한 쌍이 주고받는 대사다. 사건을 겪은 시점에 둘 다 출전해 있어야 한다.
const local={
 garden:{
  signal:['luna','영냥아, 저 애가 손을 흔들면 한 명씩 더 와!','neo','지원 신호다. 넌 내 옆에 꼭 붙어 있어라.'],
  stop:['yeoni','신호는 끊었어. 나 방금 꽤 빨랐지?','neo','인정한다. 칭찬을 기다리는 시간만 줄이면 되겠군.'],
  wave:['yeoni','꿀악! 저쪽 골목에서도 나와!','luna','연이 언니, 등 좀 빌릴게. 서로 뒤를 봐 주자!'],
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
  trap:['luna','물 위에 뽀글뽀글 방울이 올라와!','yeoni','꿀악! 청토끼가 저기서 숨 참고 있었어?']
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
  scout:['yeoni','저 경비병, 투구가 자꾸 들썩거려.','luna','쉿, 언니! 청토끼가 까치발로 걷고 있어.'],
  wave:['yeoni','이 성엔 뒷문이 몇 개야?','neo','방금 하나 더 만들었군.']
 },
 eclipse:{
  signal:['luna','달력에 내일이 하나 더 생겼어!','neo','가짜다. 둘 다 월요일이다.'],
  seal:['yeoni','돌려받은 아침엔 일찍 일어나야겠지?','neo','너는 자라. 첫 물은 내가 올리겠다.'],
  wave:['luna','저 애들도 내일 아침이 무서운 걸까?','yeoni','그럼 같이 먹자고 하자. 일단 장부는 내려놓고!']
 }
};
// 실제로 돌봄을 주고받은 두 사람의 대사만 기록한다.
function afterAction(events,key){
 if(key==='firstAid'){
  const e=events.find(e=>e.kind==='heal'&&!e.terrain&&e.target!==e.id);
  if(!e)return;
  const answer={neo:'그만 묶어도 된다. 꼬리는 멀쩡하다.',yeoni:'다 나았다니까. 이제 손 놔도 돼.',yun:'허, 자네 손이 약손이구먼.',solv:'이제 다시 박자 맞출 수 있겠어.',museong:'고맙다. 이제 내 뒤에 서라.',seohanbi:'제 손을 이렇게 오래 잡아 준 사람은 드문데요.'};
  const care={luna:'잠깐만, 아까도 두 걸음 만에 휘청했잖아.',luna_sis:'붕대 끝만 묶고요. 풀리면 또 넘어져요.',bambi:'내가 한 소절 부를 동안만 더 쉬어.'};
  return [e.target,answer[e.target]||'이제 괜찮아. 혼자 걸을 수 있어.',e.id,care[e.id]];
 }
 if(key==='combo'){
  const e=events.find(e=>e.kind==='hit'&&!e.splash);
  if(e?.id==='neo')return ['neo','매듭을 조금만 늦게 풀어라.','yeoni','네 꼬리도 같이 묶였는데 괜찮겠어?'];
  if(e?.id==='raven')return ['raven','딱 한 박자만 더 잡아 줘.','yeoni','너랑은 작전 짜는 것도 꼭 노래 같아.'];
 }
}
const scenes={
 stop:['neo','신호는 끊었다.','luna','그럼 내가 대신 종 칠게. 아, 치면 안 되지!'],
 trap:['luna','발소리가 우리 쪽으로 오는데?','neo','그럼 우리가 먼저 얼굴을 보여 주자.'],
 scout:['neo','수풀 속에 귀가 두 쌍이다.','luna','한 쌍은 내 거야! 나머진 도망갔어.'],
 block:['yeoni','오늘은 만석이에요!','neo','골목도 빈자리가 없군.'],
 danger:['luna','언니, 저러다 손님들이 못 들어와!','yeoni','입구부터 지키자! 루나야, 내 손 잡아.'],
 bread:['luna','언니, 밀가루 자국이 뒷문에서 뚝 끊겨!','neo','빵 바구니를 봐라. 방금 재채기를 했다.']
};
const fallback={
 signal:'신호가 간다. 다음 골목을 경계하자.',wave:'지원군이다. 옆길을 조심해!',trap:'숨어 있던 녀석이 나왔어!',
 stop:'신호가 끊겼어!',scout:'복병이 들켰어. 길이 비었어!',danger:'입구를 되찾자!',block:'골목을 막았어!',seal:'봉인이 풀렸어!'
};
export function banter(s,events,key){
 const o=s.operation;
 if(!o||o.spoken.includes(key)||events.some(e=>e.kind==='talk'))return;
 const party=allies(s);
 if(party.length<2)return;
 const present=id=>party.some(v=>v.id===id);
 const suitable=line=>line&&present(line[0])&&present(line[2]);
 // 사건과 무관한 농담이 증원이나 구출 안내를 대신하지 않게 한다.
 const place=district(s.field);
 const specific=place==='garden'&&o.n!==2&&['scout','trap'].includes(key)?null:local[place]?.[key];
 const escort=key==='cargo'||key==='rescue';
 const escortLines={
  3:['luna','언니, 손 여기! 가루 묻어도 돼.','yeoni','늦었어. 우리 둘 다 눈사람이야!'],
  7:['yeoni','배달부 아저씨는 잡았는데… 나도 좀 잡아 줄래?','neo','잡았다. 이제야 다들 땅을 밟는군.'],
  14:['luna','수레가 갑자기 가벼워졌어!','neo','기뻐하기 전에 고삐부터 잡아라. 내리막이다.'],
  17:['neo','계약서는 내가 맡겠다.','yeoni','왼쪽 모서리만 조심해. 거기 네 이빨 자국 있어.'],
  25:['yun','자네, 업을 수 있겠나?','museong','이미 업었다. 등불을 부탁하지.'],
  30:['luna','내 손 꼭 잡아. 같이 가자!','neo','내 꼬리는 손이 아니다.'],
  41:['luna','영냥아, 긴바늘이 자꾸 네 쪽을 가리켜.','neo','그쪽이 집이다. 계속 걸어라.'],
  50:['yeoni','무거운 쪽은 내가 들게!','luna','언니, 왜 내 쪽이 더 크지?']
 };
 const line=[afterAction(events,key),specific,escort?escortLines[o.n]:scenes[key]].find(suitable);
 // 반복 임무는 확보 안내가 따로 있다. 같은 농담으로 매번 동행을 끊지 않는다.
 if(escort&&!line)return;
 if(!line&&!fallback[key])return;
 const reply={signal:'신호를 보낸 쪽을 볼게.',wave:'등은 맡겨!',trap:'내 쪽으로 끌어낼게.',stop:'이제 앞에만 집중하자.',scout:'지금이야, 지나가!',danger:'옆으로 돌아갈게!',block:'여기서 버티자.',seal:'저 빛이 약해졌어!'};
 const lead=party.find(v=>v.id===o.carrier)||party[0],mate=party.find(v=>v!==lead);
 const [id,a,other,b]=line||[lead.id,fallback[key],mate.id,reply[key]];
 o.spoken.push(key);
 events.push({kind:'talk',id,a,other,b,incident:key});
}
