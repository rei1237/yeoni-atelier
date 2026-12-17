// 짧은 대사. 기획서 p.21의 개그 대사를 쓴다. 대사는 규칙과 능력치를 바꾸지 않는다.

export const GAG_HOSTBAR = Object.freeze([
  { who: '손님', text: '여기가 소문난 호스트 카페예요?' },
  { who: '연이', text: '네, 맞아요! 혹시 얘기 나누고 싶은 분 있으세요?' },
]);

export const GAG_NEO_FUN = Object.freeze([
  { who: '연이', text: '네오야, 농담 하나만 해 봐.' },
  { who: '네오', text: '준비한 건 있었는데, 네가 시키니까 다 까먹었어.' },
  { who: '연이', text: '아, 방금 건 좀 웃겼어.' },
]);

export const HELP_KINDS = Object.freeze({
  topic: { id: 'topic', label: '대화 주제 고르기' },
  listen: { id: 'listen', label: '이야기 들어주기' },
  photo: { id: 'photo', label: '사진 요청', special: true },
  refill: { id: 'refill', label: '음료 리필' },
  trouble: { id: 'trouble', label: '곤란한 요청' },
  compliment: { id: 'compliment', label: '칭찬 받아치기' },
});

// 주제 고르기 선택지: 손님의 가장 높은 선호와 맞으면 '좋음'
export const TOPICS = Object.freeze({
  empathy: '요즘 고민 이야기',
  talk: '재치 있는 말장난',
  fun: '웃긴 에피소드',
  looks: '오늘의 코디 이야기',
});

// ── 개그 대사 풀(게임 오리지널). 화면 연출용 말풍선일 뿐, 골드·시간·규칙을 바꾸지 않는다.
// 말투: 모카 = 별점 매기는 퉁명 반말, 루나 = 잘 우는 밝은 반말, 루나 언니 = 지친 존댓말, 청토끼 = "어머~" 상냥한 금융 말투.

// 영업 시작할 때 하나
export const GAG_SHIFT_START = Object.freeze([
  [{ who: '연이', text: '오늘은 거스름돈까지 다 세 놨지.' }, { who: '네오', text: '그래? 그럼 문 열게.' }],
  [{ who: '루나', text: '언니, 오늘은 빵이 몇 개나 나갈까?' }, { who: '루나 언니', text: '글쎄요. 일단 루나 몫은 하나 빼 뒀어요.' }],
  [{ who: '네오', text: '오늘도 홀은 내가 볼게.' }, { who: '연이', text: '(네오 보려고 단골 된 사람이 몇이더라.)' }],
  [{ who: '연이', text: '루나 언니, 오븐 잘 부탁해! 나는 계산기를 지킬게.' }, { who: '루나 언니', text: '괜찮아요… 늘 제가 굽는걸요.' }],
]);

// 자동 조리·서빙 중 가끔
export const GAG_KITCHEN = Object.freeze([
  [{ who: '연이', text: '거스름돈 300G, 정확! 계산 실력 별 다섯.' }, { who: '루나', text: '그럼 내 쟁반은? 물 한 방울도 안 흘렸어!' }],
  [{ who: '연이', text: '(손님이 웃었다. 오늘 서비스 별 하나 추가.)' }],
  [{ who: '루나', text: '언니! 빵 냄새 맡고 손님이 줄 섰어!' }, { who: '루나 언니', text: '루나야, 먼저 오신 분부터 안내해 줘.' }],
  [{ who: '네오', text: '운세 라테요? 이름이 좀 특이하죠.' }, { who: '손님', text: '네, 운세도 같이 나오는 줄 알았어요.' }, { who: '네오', text: '이름 보면 그럴 것 같죠?' }],
  [{ who: '네오', text: '설탕 두 스푼이면 충분할 것 같아.' }],
]);

// 모카 식재료점
export const GAG_MOKA_BUY = Object.freeze([
  { who: '모카', text: '원두 고르는 눈은 별 셋. 아직 멀었어.' },
  { who: '모카', text: '밀가루는 이쪽이야. 무슨 빵 구울 건데?' },
  { who: '모카', text: '딸기랑 우유? 그 둘은 내가 별 다섯 줬어.' },
  { who: '모카', text: '사 간 거 떨어지면 또 와. 단골한텐 원두 고르는 법도 알려 줄게.' },
]);
export const GAG_MOKA_DELIVERY = Object.freeze([
  { who: '모카', text: '재료 여기 있어. 다음엔 다 떨어지기 전에 불러.' },
  { who: '모카', text: '배달 속도 별 다섯. 내 앞발 좀 봐, 아직도 바빠.' },
  { who: '모카', text: '강 건너서 뛰어왔다고. 다음엔 좀 일찍 불러!' },
]);

// 청토끼 금융 센터(월정석 환전소)
export const GAG_LUNA_EXCHANGE = Object.freeze([
  [{ who: '청토끼', text: '어머~ 돌이 돈이 되는 순간이네요. 환산 내역도 꼭 챙기세요.' }],
  [{ who: '청토끼', text: '반짝이는 월정석은 반가워요. 이자 납부일도 잊지 마시고요.' }],
  [{ who: '연이', text: '환율 확인, 개수 확인. 이번엔 내가 장부를 봐!' }],
]);

// 윤달의 무기 공방
export const GAG_GEAR_STALL = Object.freeze([
  { who: '윤달', text: '손에 맞는지부터 봐. 쥐기 불편하면 다시 다듬어 줄게.' },
  { who: '윤달', text: '장비는 준비됐어. 돌아올 힘도 남겨 두고 가.' },
  { who: '영냥이', text: '…잔소리까지 묶음 상품인가.' },
]);

// 빚 상환할 때 청토끼
export const GAG_CHEONGTOKKI_REPAY = Object.freeze([
  { who: '청토끼', text: '후후, 저는 최약체랍니다~ 그래도 받은 돈은 꼬박꼬박 적어 두죠.' },
  { who: '연이', text: '영수증부터 줘! 1골드까지 장부랑 맞춰 볼 거야.' },
  { who: '청토끼', text: '어머~ 성실하셔라! 이자는 아주아주 조금 더 줄었어요~' },
  { who: '청토끼', text: '총총~ 다음 상환일도 기대할게요!' },
  { who: '루나', text: '연이 언니, 빚이 또 줄었어! 나 한 번만 폴짝 뛰어도 돼?' },
]);

// 월정석 사냥 끝
export const GAG_HUNT_RETURN = Object.freeze([
  [{ who: '영냥이', text: '월정석이다. 검은 손이 물고 있던 걸 빼앗았다.' }, { who: '연이', text: '영냥이 오늘 사냥 별 다섯!' }],
  [{ who: '영냥이', text: '츄르 값은 따로 받겠다.' }],
]);

export const pickLine = pool => pool[Math.floor((globalThis.performance?.now() || 0)/1200) % pool.length];
