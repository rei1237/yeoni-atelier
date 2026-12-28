import {fiveYearCast} from '../data/companion-seasons.js';
import {chapterLock} from '../game/recruitment.js';
import {longStory} from '../game/term.js';

// 게임 오리지널 외전. 저장 호환용 이야기 키는 유지하고, 실제 본편 15·19·23·27·30단계에 연결한다.
// 본편 30단계 결전 전까지는 이름·사람 모습을 드러내지 않는다(검은 실루엣과 ??? 만).
export const HANBI_STORIES = Object.freeze({
  30: [
    { chapter: ['달그늘 15단계', '검은 발자국'], bg: 'river_night', bgm: 'boss', l: null, c: 'neo_cat:serious', r: null },
    { s: 'nar', t: '보스가 쓰러지고 안개가 걷혔다. 강 건너편 바위 위에서 붉은 눈 두 개가 영냥이를 내려다보고 있었다.' },
    { s: 'neo_cat', t: '…누구냐. 검은 손은 아니군.' },
    { s: 'shadow_tiger', t: '아직이다.', r: 'seohanbi_tiger:shadow' },
    { s: 'nar', t: '바람이 한 번 불자 그림자는 사라졌다. 젖은 모래 위에 사람 손바닥보다 큰 검은 발자국만 남았다.', r: null },
    { chapter: ['같은 밤 · 아틀리에', '발자국의 크기'], bg: 'atelier_lit', l: 'yeoni:surprised', c: 'neo:serious', r: null },
    { s: 'yeoni', t: '호랑이? 달그늘에 호랑이도 살아?'  },
      { s: 'yeoni', t: '그럼 월정석 시세가 또 바뀌는 거 아니야?' },
    { s: 'neo', t: '걱정하는 방향이 이상하잖아. …공격은 안 했어.'  },
      { s: 'neo', t: '지켜보기만 했지.' },
    { s: 'yeoni', t: '(무서운 손님 별 하나. 그래도 아무도 다치지 않았으니 별 셋.)', l: 'yeoni:smile' },
  ],
  40: [
    { chapter: ['달그늘 19단계', '빌려준 적 없는 등'], bg: 'river_night', bgm: 'boss', l: null, c: 'neo_cat:surprised', r: null },
    { s: 'nar', t: '검은 손 무리가 사방을 막았다. 영냥이가 지팡이를 고쳐 쥐는 순간, 검은 그림자가 무리 한가운데를 가로질렀다.', fx: 'shake' },
    { s: 'shadow_tiger', t: '등 뒤를 비우고 싸우는군.', r: 'seohanbi_tiger:shadow' },
    { s: 'neo_cat', t: '도와 달라고 한 적 없다.' },
    { s: 'shadow_tiger', t: '빚을 졌다고 생각하지 마라. 나는 내 길을 막는 것을 치웠을 뿐이다.' },
    { s: 'nar', t: '그림자는 다시 어둠으로 녹아들었다. 영냥이의 망토 끝에 붉은 실 한 올이 걸려 있었다.', r: null },
    { chapter: ['같은 밤 · 아틀리에', '붉은 실'], bg: 'atelier_lit', l: 'yeoni:normal', c: 'neo:normal', r: null },
    { s: 'yeoni', t: '빚을 졌다고 생각하지 말라고? 그 말, 청토끼한테 꼭 들려주고 싶다.' },
    { s: 'neo', t: '…그 실, 버리지 말고 둬. 다시 만날 것 같으니까.' },
  ],
  50: [
    { chapter: ['달그늘 23단계', '붉은 봉인의 편지'], bg: 'atelier_lit', bgm: 'boss', l: 'yeoni:surprised', c: 'neo:serious', r: null },
    { s: 'nar', t: '사냥에서 돌아온 밤, 장부 사이에 편지 한 통이 끼워져 있었다. 붉은 밀랍 위에 호랑이 발톱 자국이 찍혀 있었다.', fx: 'glow' },
    { s: 'yeoni', t: '문은 잠가 뒀는데… 누가 넣었지? 우편 요금도 안 붙어 있어.' },
    { s: 'sys', t: '[ 서른 번째 밤, 달그늘 가장 깊은 곳에서. 지켜 온 것을 넘겨줄 사람인지 보겠다. ]' },
    { s: 'neo', t: '서명이 없어. 그런데 글씨가… 떨리고 있어.'  },
      { s: 'neo', t: '쓰는 사람이 꽤 오래 버텨 온 것 같아.' },
    { s: 'yeoni', t: '그럼 답장은 직접 전해야겠네. 차 한 잔 값은 내가 낼게.', l: 'yeoni:determined' },
  ],
  70: [
    { chapter: ['달그늘 27단계', '혼자 지키는 문'], bg: 'river_night', bgm: 'boss', l: null, c: 'neo_cat:serious', r: null },
    { s: 'nar', t: '흑월의 파편들이 한 방향으로 흘러가고 있었다. 그 끝에서 검은 그림자가 홀로 파편을 막아서고 있었다.' },
    { s: 'shadow_tiger', t: '돌아가라. 이 아래에는 흑월의 핵이 잠들어 있다.', r: 'seohanbi_tiger:shadow'  },
      { s: 'shadow_tiger', t: '봉인이 약해지면 네 가게의 불빛까지 삼킨다.' },
    { s: 'neo_cat', t: '그래서 혼자 막고 있었나. 언제부터.' },
    { s: 'shadow_tiger', t: '셀 수 없을 만큼. …서른 번째 밤에 와라.'  },
      { s: 'shadow_tiger', t: '그때 네가 이기면, 이 문을 맡기겠다.' },
    { s: 'nar', t: '붉은 눈이 잠시 흔들렸다. 그것은 경고라기보다 오래 참은 부탁처럼 들렸다.', r: null },
    { chapter: ['같은 밤 · 아틀리에', '빈자리 하나'], bg: 'atelier_lit', l: 'yeoni:normal', c: 'neo:serious', r: null },
    { s: 'neo', t: '혼자서 문을 지키고 있었어. 아무도 모르게.' },
    { s: 'yeoni', t: '그럼 이기고 와. 그리고 돌아올 때는 둘이야.', l: 'yeoni:smile'  },
      { s: 'yeoni', t: '자리 하나 비워 둘게.' },
  ],
  100: [
    { chapter: ['달그늘 30단계', '붉은 봉인이 풀리는 밤'], bg: 'river_night', bgm: 'boss', l: null, c: 'neo_cat:serious', r: 'seohanbi_tiger:shadow' },
    { s: 'nar', t: '마지막 일격 뒤, 거대한 검은 호랑이가 무릎을 꿇었다. 이마의 붉은 봉인에 금이 가고, 빛이 새어 나왔다.', fx: 'shake' },
    { s: 'shadow_tiger', t: '…됐다. 이제 이 문을 맡길 수 있겠군.' },
    { s: 'nar', t: '봉인이 부서지며 검은 털이 밤안개처럼 흩어졌다. 그 자리에 검은 드레스를 입은 여인이 숨을 고르며 서 있었다.', r: 'seohanbi:normal', fx: 'glow' },
    { s: 'seohanbi', t: '서한비라고 합니다. 흑월의 핵을 홀로 지켜 왔지요.'  },
      { s: 'seohanbi', t: '지켜 줄 사람을 찾느라, 꽤 거칠게 시험했습니다.' },
    { s: 'neo_cat', t: '시험 치고는 발톱이 진심이었다.' },
    { s: 'seohanbi', t: '진심이 아니면 맡길 수 없으니까요. 이제 봉인은 둘이 지키면 됩니다.'  },
      { s: 'seohanbi', t: '…아니, 셋인가요.' },
    { chapter: ['같은 밤 · 아틀리에', '빈자리의 주인'], bg: 'atelier_lit', l: 'yeoni:surprised', c: 'neo:normal', r: 'seohanbi:normal' },
    { s: 'yeoni', t: '그 편지 쓴 사람이 당신이구나! 우편 요금은 안 받을게.'  },
      { s: 'yeoni', t: '대신 차는 따뜻할 때 마셔.' },
    { s: 'seohanbi', t: '우산을 접을 자리가 있다니 다행입니다. 오래 서 있었더니 앉는 법을 잊을 뻔했어요.' },
    { s: 'neo', t: '이제 혼자 버티지 마. 여긴 그런 가게가 아니니까.' },
    { s: 'sys', t: '[ 봉인된 초대장이 도착했어요. 수첩 → 동료에서 열면 서한비가 합류합니다 ]' },
  ],
});

// 검은 호랑이를 일찍 만난 경우, 결투 직후에는 신분을 밝히고 나루가 열릴 때 초대한다.
export function hanbiStory(state,id){
 const beats=HANBI_STORIES[id];
 if(Number(id)!==100||!longStory(state))return beats;
 const wait=chapterLock(state,fiveYearCast.find(c=>c.id==='seohanbi').condition);
 if(!wait)return beats;
 return [...beats.slice(0,-1),
  {s:'seohanbi',t:'아직 강 건너편에 불을 켜야 하는 집이 남아 있어요. 그곳의 손님들도 돌아올 길을 찾아야 하니까요.'},
  {s:'yeoni',t:'그럼 이 자리는 그대로 둘게. 두 집에 불이 다 들어오면 그땐 같이 차를 내자.'},
  {s:'sys',t:'[ 봉인을 풀었어요. '+wait+' 동료 초대장에서 다시 만날 수 있어요 ]'}];
}
