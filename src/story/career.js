import {riverStory} from './riverside.js';
import { MONTH_STORIES } from './months.js';
import { BONDS } from '../data/bonds.js';
import { creditorView,interestDue } from '../game/creditor.js';
import {TEMP} from '../config/balance.temp.js';
import {longStory,quarterly} from '../game/term.js';
import {companionChapter} from '../data/companion-seasons.js';
import { totalMonths, totalTurns, turnsPerMonth } from '../game/calendar.js';
const SEASONS = [
  ['다시 피는 간판','새 꽃을 심기 전에 지난봄의 뿌리가 살아 있는지 살폈다.','올해는 손님 이름을 더 많이 기억하고 싶어.'],
  ['이름을 기억하는 자리','단골이 늘자 주문서 가장자리에 작은 메모가 쌓였다.','늘 같은 걸 드셔도 먼저 물어보자. 오늘 마음은 다를 수 있잖아.'],
  ['커피보다 따뜻한 대화','개업 기념일, 손님들이 작은 편지를 한 장씩 두고 갔다.','따뜻한 네오는 여전히 메뉴에 없지만, 따뜻한 인사는 있어.'],
  ['빗소리와 박자','지붕의 빗소리에 맞춰 주방에서 접시를 정리했다.','비 오는 날엔 서두르지 말자. 미끄러운 바닥부터 닦고.'],
  ['창가의 빈자리','연이는 예약표에 쉬어 가는 시간을 직접 적었다.','오늘 창가 한 자리는 우리 차례야. 쉬는 것도 약속이지.'],
  ['작은 여름 무대','가게 앞 축제에 맞춰 동선을 넓히고 테이블을 옮겼다.','춤추는 자리랑 차 놓는 자리는 꼭 나눠야 해. 지난번 기억하지?'],
  ['함께 거둔 달빛','농장의 수확 바구니가 주방 문 앞에 나란히 놓였다.','직접 키운 재료라 그런가. 오늘 냄새는 조금 더 자랑스럽네.'],
  ['노래가 끝난 뒤','마지막 손님이 떠난 뒤에도 함께 정리하는 손길은 남았다.','앙코르보다 고마운 건 설거지 한 번이더라. 별 다섯.'],
  ['불이 꺼져도','전등을 쉬게 한 저녁, 작은 램프 하나로 마감 장부를 읽었다.','밝은 무대가 아니어도 네 이야기는 잘 들려.'],
  ['지우지 않는 한 줄','연이는 실수한 장부를 버리지 않고 옆에 고친 방법을 적었다.','틀린 숫자도 남겨 둘래. 다음 사람은 같은 데서 안 넘어지게.'],
  ['한 해를 나누는 차','새해 첫 찻잔은 주문을 받기 전에 동료들에게 건넸다.','계획표에 쉬는 날도 적었어. 이번엔 진짜 지킬 거야.'],
  ['오래 머무는 가게','서가에 한 해의 장부를 꽂자 다음 권을 놓을 자리가 보였다.','다음 봄에도 같이 문을 열자. 그 약속부터 적어 둘게.'],
];
// 연차 제목: 2년 운영은 앞의 둘만 쓴다. 3~5년차는 옛 180순 저장용이다.
const YEARS = ['처음 연 문','두 해의 약속','함께 만든 무대','머물고 싶은 자리','다섯 해의 약속'];
const SPAN = {2:'두 해',5:'다섯 해'};
const FOCUS = ['yun','yun','neo','moka','seohanbi','solv','museong','bambi','lune','raven','luna','luna_sis'];
// 첫해에 초대장을 열지 않았어도 같은 대사가 반복되지 않도록 매달 창업 동료의 목소리를 남긴다.
const secondYear=[
 ['luna','연이 언니, 저기 봐! 작년에 내가 심고 잊어버린 봉선화야.'],
 ['luna_sis','잊어버릴까 봐 잔에 적어 뒀어요. 오늘은 이름 끝에 작은 꽃도 그려 봤고요.'],
 ['neo','그런 메뉴가 있었어? 네 앞치마에 붙은 주문표부터 확인해야겠는데.'],
 ['luna','접시 밑에 수건 한 장씩 깔았어. 오늘은 빗소리만 들린다!'],
 ['neo','그래. 벨 한 번만 더 듣고 앉을게.'],
 ['luna_sis','무대 가장자리에 흰 밀가루로 선을 그었어요. 이 선을 넘는 분은 설거지 당번이에요.'],
 ['luna','제일 작은 열매는 남겨 놨어. 내년에 또 키우자!'],
 ['neo','컵은 내가 씻을게. 마지막 노래 한 번만 더 들려줄래?'],
 ['luna','불빛이 장부 위에 동그랗게 보여. 나도 저 동그라미 안에 이름 쓸래.'],
 ['neo','그럼 여기 빈 줄은 내 몫이네. 내가 틀리고도 말 안 한 거, 사실 두 개 더 있어.'],
 ['luna_sis','그날엔 알람을 안 맞출 거예요. 해가 중천에 뜨도록 푹 잘래요.'],
 ['luna','언니, 맨 아래 칸도 비워 줘. 문 앞에 굴러다니던 편지들을 모아 뒀거든.']
];
const secondCameos={
 12:['yun','창문 경첩도 손봤어. 이번엔 화분 안 옮기고 활짝 열 수 있을 거야.'],
 15:['moka','수건은 마른 걸로 자주 갈아. 미끄러져서 깨 먹으면 내 접시니까.'],
 17:['solv','세 걸음째에 멈추는 건 자신 있어. 근데 네 번째까지 가 보고 싶어지는 규칙이네.'],
 19:['solv','오늘은 움직임만 보고도 누가 다음 접시를 받을지 알겠더라.'],
 22:['museong','그날 노래는 비워 두지. 쉴 때에도 박자가 필요하니까.']
};
const secondNotes=[
 '연이가 새로 가져온 모종은 그 옆에 심었다. 작년의 꽃과 올해의 꽃 사이로 작은 길이 났다.',
 '그날 첫 손님이 찻잔에 그린 꽃을 알아보고는 연이의 이름을 먼저 불러 주었다.',
 '주문표에는 뜨거운 물 한 잔과, 뒷면에 조그맣게 축하 인사가 적혀 있었다.',
 '둘은 접시를 세는 대신 빗방울이 그친 사이를 세어 보았다.',
 '창가에 둔 차는 끝내 식었다.',
 '흰 선 위로 작은 구두 자국이 하나 더 찍혔다.',
 '루나가 종이봉투에 열매를 넣고 다음 봄이라고 써 두었다.',
 '접시를 건네는 손이 멜로디를 따라 조금 빨라졌다.',
 '장부 귀퉁이에 둥근 귀 두 개가 달린 이름이 하나 더 생겼다.',
 '네오는 틀린 숫자 두 개 아래로 고치는 법을 또박또박 적었다.',
 '그날 아침 가게 문에는 늦게 만나요, 라고 적은 작은 팻말이 걸렸다.',
 '편지에는 하나같이 받는 사람의 이름만 남아 있었다. 그중 어느 것도 연이 앞으로 온 편지는 아니었다.'
];
export function careerMonthStory(index, state) {
  const story=monthStory(index,state);
  const event=longStory(state)&&companionChapter(index);
  // 이전 판에서 먼저 합류한 인물에게 다시 초대장을 보내지 않는다. 회상은 당시 기준으로 유지한다.
  if(!story||!event||state.roster[event.id]?.usableFrom<index*turnsPerMonth(state)+1)return story;
  const lead=[{s:'nar',t:event.scene},{s:'yeoni',l:'yeoni:normal',t:event.line},
    {s:'sys',t:'[ 동료 초대장 · 「'+event.title+'」의 만남 조건을 확인해 보세요 ]'}];
  const end=story.findIndex(beat=>beat.s==='sys');
  story.splice(end<0?story.length:end,0,...lead);
  return story;
}
function monthStory(index,state){
  const five=longStory(state),years=totalMonths(state)===60;
  const standard=()=>MONTH_STORIES[index].map(b=>{
    if(!b.t)return b;
    const t=b.t.replace('행동력 2가','기본 행동력 '+TEMP.CALENDAR.AP_PER_TURN+'이');
    return {...b,t:years?t.replaceAll('두 해','다섯 해'):turnsPerMonth(state)===4?t.replace('여섯 번','여덟 번').replace('세 순','네 번의 영업'):t};
  });
  if(!Number.isInteger(index)||index<0||index>=totalMonths(state))return null;
  if(index===0 && quarterly(state)){
    const amount=state.calendar.openingTerms?.amount??creditorView(state)?.milestone?.need??0;
    const gold=n=>n.toLocaleString('ko-KR')+'골드';
    const lines=standard();
    lines.splice(2,0,
      {s:'yeoni',t:five?'다섯 해 동안 석 달마다 한 칸씩. 이 도장 스무 개가 상환일이야?':'잠깐, 이 도장 여덟 개가 전부 상환일이야?'},
      {s:'rab',t:'석 달마다 하나씩이요. 이번에 갚으실 '+gold(amount)+' 중에 남은 만큼만 매달 이자를 받죠.'},
      {s:'luna',t:'언니, 그럼 이번 달에 하나도 못 갚으면?'},
      {s:'yeoni',t:gold(state.calendar.openingTerms?.due??interestDue(state))+'야. 오늘 재료값부터 빼고, 남는 건 마감할 때마다 조금씩 갚자.'});
    if(five)lines.splice(6,0,{s:'sys',t:'[ 분기 말에는 재료비를 남기고 목표액까지 갚아요. 부족한 금액은 이월하고 마지막 영업에서 전액 정산해요 ]'});
    return lines;
  }
  if(index < 12) return standard();
  const months = totalMonths(state);
  if(five&&index>=24)return riverStory(index,state);
  const year = 1 + Math.floor(index / 12), month = (index + 2) % 12 + 1, season = index % 12;
  const [title,scene,line] = SEASONS[season];
  if(five){
    const [speaker,reply]=secondYear[season],cameo=secondCameos[index];
    const page=[
      {chapter:[`운영 2년차 ${month}월 · ${YEARS[1]}`,title],bg:season>7?'atelier_dark':'atelier_lit',l:'yeoni:normal',c:speaker+':normal',r:null},
      {s:'nar',t:scene},{s:'yeoni',t:line},{s:speaker,t:reply},
    ];
    if(cameo&&state.roster[cameo[0]]?.usableFrom<=index*turnsPerMonth(state)+1)
      page.push({s:cameo[0],t:cameo[1],r:cameo[0]+':normal'});
    if(page.length===4)page.push({s:'nar',t:secondNotes[season]});
    return page;
  }
  const candidate = FOCUS[season];
  const joined=state.roster[candidate]?.usableFrom;
  const who = BONDS[candidate]?.requiresRecruit && (!joined||joined>index*turnsPerMonth(state)+1) ? 'luna' : candidate;
  const b = BONDS[who];
  const last = index === months - 1, span = SPAN[months / 12] || `${months / 12}년`;
  return [
    {chapter:[`운영 ${year}년차 ${month}월 · ${YEARS[year-1]}`,last?`${span}의 마지막 장부`:title],bg:season>7?'atelier_dark':'atelier_lit',l:'yeoni:normal',c:`${b.speaker}:normal`,r:null},
    {s:'nar',t:scene},
    {s:'yeoni',t:last?`${span}를 채웠네. 이번 ${turnsPerMonth(state)===4?'네 번의 영업':'세 순'}을 마치면 우리 가게의 이야기를 결산하자.`:line},
    {s:b.speaker,t:b.talk[(year-2)%b.talk.length][1]},
    {s:'sys',t:last?`[ ${totalTurns(state)}번째 영업을 마치면 운영 엔딩을 봅니다. 이후에도 자유 영업과 인연은 이어집니다 ]`:`[ ${YEARS[year-1]} · 동료와 대화하고 함께 일하면 인연 스킬이 열립니다 ]`},
  ];
}
export {authoredCastBondStory as castBondStory} from './cast-bond-scenes.js';
