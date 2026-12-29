import {episode,fieldOrder} from './episodes.js';
import {nextBattle} from './road.js';
import {windowLetter,expeditionKey} from './bookmark.js';

// 카페 입구에서 보이는 귀환 풍경. 다음 장면의 첫 물건을 하나 남긴다.
const notes=[
 '꽃등 불빛이 창가까지 닿았다. 용역들이 건드린 오븐 문이 딸깍 소리를 낸다.',
 '오븐 문이 꼭 닫힌다. 문 아래 흰 발자국이 빵집까지 이어진다.',
 '루나 언니가 앞치마를 털자 방앗간 주문서가 떨어졌다.',
 '다시 도는 맷돌 소리에 맞춰 연이 주머니에서 복숭아씨가 달그락거린다.',
 '모카에게 보낼 복숭아를 싸던 루나가 빈 사과 상자를 발견했다.',
 '사과를 나눠 먹던 모카가 배달 지도를 폈다. 언덕 쪽 모서리가 없다.',
 '배달 지도에 그린 바람개비가 창밖 바람개비와 거꾸로 돈다.',
 '바람이 가리킨 다리 쪽에서 구두 한 짝이 문을 두드렸다.',
 '구두 밑창에 별이 새겨져 있다. 무대에서 별을 그리며 춤추던 솔브의 구두다.',
 '솔브가 다리 끝에서 주운 막차 표에는 목적지가 없다.',
 '표에 적힌 종소리를 세던 영냥이가 열한 번에서 귀를 세웠다.',
 '마지막 종이 울리자 부두 쪽에서 첫 배가 들어왔다.',
 '접힌 종이를 펴자 수레바퀴 자국이 물안개 속으로 이어졌다.',
 '배달 수레가 지나가고도 창밖 갈대에서 노랫소리가 난다.',
 '갈대가 노래를 마치자 강물 위로 찻집 의자가 떠내려온다.',
 '창가 의자를 고치려고 뗀 영수증에 푸른 도장이 찍혀 있다.',
 '통행세 고지서를 뒤집으니 나루의 수문이 그려져 있다.',
 '도장을 되찾아 달라던 청토끼가 정찰을 자청했다. 계산대에 젖은 장부가 남았다.',
 '루나 언니가 낮잠을 자는 사이 강 아래 객석에 불이 켜졌다.',
 '구출한 관객이 맨 뒷줄을 가리켰다. 분홍 리본 하나가 아직도 흔들린다.',
 '돌아온 손님이 분홍 리본을 창에 걸자 빗방울이 박자를 맞추기 시작했다.',
 '악보를 말리려고 창가에 세웠다. 건너편 창에도 똑같은 종이가 보인다.',
 '창을 닦으니 산길에 놓인 빵이 한 조각씩 보인다.',
 '돌계단 끝에서 광부들이 빈 빵 바구니를 흔든다.',
 '광부의 등불이 카페에 걸렸다. 심지 옆에 교대 시간이 적혀 있다.',
 '휴게실 의자를 하나 더 놓았다. 방석 밑에 검은 악보집이 있다.',
 '되찾은 쉼표 옆으로 연필 자국이 번져 나온다.',
 '레이븐이 남긴 두 잔짜리 주문을 우물이 세 번 따라 읽었다.',
 '우물에서 건진 잔에 발바닥 자국이 남았다. 눈밭에도 같은 자국이 있다.',
 '아이의 젖은 신발을 말리는 동안 산 위의 붉은 끈이 한 올 더 풀렸다.',
 '문지기 몫의 차를 보온병에 담았다. 비석 곁에 놓고 오자.',
 '루나가 문지기 몫의 차를 데운다. 공방에서 푸른 잔을 구워 뒀다는 기별이 왔다.',
 '푸른 잔에 차를 따르자 숲에서도 주전자가 울었다.',
 '주전자 밑에 눌린 꽃잎이 연이 손바닥에서 씨앗으로 돌아갔다.',
 '마지막 벌이 유리 온실 앞에 앉았다. 날개에 서리가 맺혀 있다.',
 '온실에서 적어 온 이름을 세어 보니 식탁에 자리가 하나 모자란다.',
 '다 같이 먹은 저녁의 접시 수와 역에 적힌 승객 수가 다르다.',
 '막차가 떠났다. 계산대에 글씨 없는 표 한 장이 남았다.',
 '표 뒷면에 주소가 떠올랐다. 정작 거리의 간판에선 글자가 떨어진다.',
 '간판의 이름을 읽은 손님이 네 시에 차를 부탁했다. 탑에는 시계가 없다.',
 '네 시에 주전자가 울렸다. 방금 나간 손님이 또 같은 문으로 들어온다.',
 '출구가 제자리로 돌아왔다. 문밖에는 파수꾼의 편지가 쌓여 있다.',
 '교대를 마친 파수꾼이 찻잔에 비친 달을 가리켰다. 우물에도 하나 더 있다.',
 '우물 아래에서 가져온 빈 잔 하나에 저울이 기운다.',
 '루나가 두 손으로 잔을 들었다. 받침에 분실물함 열쇠가 놓여 있다.',
 '찾아온 숟가락으로 잔을 두드리자 공연장에서 같은 소리가 났다.',
 '빈 객석 너머 문밖에 관객들이 남아 있다. 한 사람이 손을 들었다.',
 '마지막 박수가 끝났다. 마감한 홀에서 새 주문서가 팔랑인다.',
 '루나가 마감 팻말을 걸었다. 식탁에는 반으로 나눌 빵 하나가 남았다.',
 '빵을 두 접시에 나눠 놓자 창가 의자에 둥근 그늘이 졌다.',
 '창가에서 물러난 달이 달력의 마지막 칸을 물고 제단 위로 떠올랐다.',
 '달력에 아침이 돌아왔다. 창가에는 연꽃 잔과 반으로 나눈 빵이 놓였다.'
];
export const homeNote=id=>notes[episode(id)?.number-1];
const gardenTalk={
 camp:'루나　꽃등이 켜지니까 우리 카페가 보였어. 그런데 딸깍, 저 소리 들었어?',
 forge:'윤달　딸깍 소리가 났다고? 오븐 문을 살짝 들어 보게.',
 meal:'연이　빵을 꺼낼 때도 딸깍 소리가 났어. 다음엔 경첩부터 살펴야겠어.'
};
export function recollection(id,place){
 return id==='garden'&&gardenTalk[place]||homeNote(id);
}
const memory=expeditionKey+'.last-win';
export function rememberWin(store,id){
 try{if(episode(id))store.setItem(memory,id)}catch{}
}
export function lastWin(store,wins){
 try{
  const id=store.getItem(memory);
  if(episode(id)&&wins[id])return id;
 }catch{}
}
export function routeNote(id,wins){
 const previous=fieldOrder[fieldOrder.indexOf(id)-1];
 return previous&&wins[previous]?homeNote(previous):'';
}
export function livingLine(id,career,cafe){
 const [,farm,hunt,defense,stage]=career.points||[];
 switch(id){
 case 'road05':return farm?'농장에서 수확할 땐 몰랐는데… 내 주머니에 복숭아씨가 열일곱 개나 있어!':'주머니에 손만 넣으면 복숭아씨가 나와. 벌써 열일곱 개야.';
 case 'road06':return cafe?.meta?.devData&&cafe.ap?.shopped?'아까 산 건 잘 챙겼어? 내 뒤에 줄 선 녀석들이 납품할 사과까지 노리잖아!':'시식은 여기까지! 내일 납품할 마지막 사과야.';
 case 'road20':return stage?'공연이 끝나고도 박수 치던 분 기억나? 저게 바로 그 자리야!':'불이 깜빡일 때마다 누가 손뼉을 쳐. 아직 관객이 남았나 봐!';
 case 'road21':return stage?'카페 공연을 보러 오신 분이야. 내 리본을 드렸는데, 맨 뒤에서 손을 흔드셔!':'맨 뒤에서 손을 흔드는 분 보여? 공연장 앞에서 저분한테 내 리본을 드렸어.';
 case 'road22':return stage?'공연 때 들은 박자야! 지붕이 툭, 툭툭 하고 따라 해.':'지붕에 빗방울이 툭, 툭툭. 이 다음엔 꼭 한참씩 쉬네.';
 case 'hunt':return hunt?'영냥이가 쫓던 발자국이 여기서 멈췄어. 비석에서 내일 날짜가 사라졌어!':'비석에서 내일 날짜가 지워졌어. 너도 여기 남으면 어떡해!';
 case 'keep':return defense?'카페에 방어 의뢰를 들고 왔던 분 글씨야. 이번엔 파수꾼에게 교대를 약속했어.':'파수꾼한테 온 편지야. 내일 교대하러 올게, 맨날 같은 말이야.';
 }
}

export function doorStory(s){
 const letter=windowLetter(globalThis.localStorage,s.meta);
 let wins={};
 try{wins=JSON.parse(localStorage.getItem(expeditionKey))?.career?.wins||{}}catch{}
 const memory=homeNote(lastWin(globalThis.localStorage,wins));
 const destination=letter?.part==='journey'&&!wins.garden?'garden':wins.garden?nextBattle(wins):null;
 const trail=destination==='garden'?'상인회 의뢰 · 꽃등 마을':destination==='road02'?'윤달과 휘어진 경첩':destination?'다음 이야기 · '+episode(destination).title:'';
 return {trail,destination,memory};
}
