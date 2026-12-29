import {fieldOrder,episode} from './episodes.js';
import {canDeploy,invitations} from './crew.js';

// 원정 외전. 첫 승리와 별개로 같은 전장에 다른 동료와 돌아와도 된다.
// 기존 승리에 행동을 추정해서 붙이지 않고, 되감기를 마친 현재 사건 목록만 읽는다.
const names={yeoni:'연이',neo:'영냥이',luna:'루나',yun:'윤달'};
export const heroName=id=>names[id]||invitations[id]?.name;
export const heroFace=id=>({yeoni:'yeoni_pig',neo:'neo_cat',bambi:'bambi_v2'})[id]||id;
const trial=(n,id,title,goal,opening,closing,check)=>({n,id,field:fieldOrder[n-1],title,goal,opening,closing,check});
const secret=e=>e.secret;
const groupHit=e=>e.secret?.hits.length>=2;
const swap=e=>e.action==='swap';
const aid=e=>(e.action==='heal'&&e.target!==e.id)||e.secret?.heals.length;
const relay=e=>e.action==='pass'||swap(e);
export const trials=[
 trial(1,'luna','문 앞의 작은 등','다친 동료 회복',
  '어제 마지막 손님이 등불을 두고 갔어. 오늘도 여기서 기다리자!',
  '다들 돌아왔네. 내일은 등불을 문 안쪽에도 하나 달자.',aid),
 trial(2,'yun','경첩 한 쌍','산하진명으로 아군 보호',
  '문이 떨어지면 빵이 식겠군. 자네들은 내 뒤에 서게.',
  '문을 한 뼘 낮춰 달았네. 이젠 루나도 까치발을 들 필요가 없겠어.',secret),
 trial(3,'luna_sis','두 사람 몫의 밀가루','동료와 자리 교대 또는 짐 전달',
  '루나가 늘 무거운 쪽을 집어요. 오늘은 제가 먼저 손을 내밀게요.',
  '반죽이 두 배로 부풀었네요. 내일은 이웃에게도 한 봉지 가져다줄까요?',relay),
 trial(5,'yeoni','주머니의 씨앗','만자천홍으로 한 번에 적 2명 이상 타격',
  '복숭아씨가 하나, 둘… 꿀악! 아까 센 것보다 많아졌어.',
  '계산대 밑에서 싹이 났어. 첫 열매는 씨앗을 가져온 손님 몫이야.',groupHit),
 trial(6,'moka','별 하나짜리 사과','금빛 여울로 한 번에 적 2명 이상 타격',
  '사과는 하나고 기다리는 사람은 셋이네. 일단 저 녀석들부터 치우자.',
  '세 조각으로 자르면 되잖아. 맛은… 내일도 배달할 만큼은 되네.',groupHit),
 trial(10,'solv','맨 뒤의 박자','백야의 포효로 아군 보호',
  '다리 끝에서 발소리가 하나 비어. 여기서 박자를 늦출게.',
  '한 걸음 늦게 온 친구 덕에 후렴이 생겼어. 내일 첫 곡으로 어때?',secret),
 trial(12,'neo','종소리가 멎기 전에','월하단영으로 적 격파',
  '종이 한 번 더 울리면 골목이 막힌다. 내가 먼저 끊겠다.',
  '카페 시계가 왜 늘 한 박자 늦는지 알겠군. 마지막 손님을 기다려 준 거다.',
  secret),
 trial(15,'bambi','갈대 사이의 화음','다친 동료 회복',
  '잠깐, 내 목소리 뒤에서 숨소리가 나. 무리해서 걷지 않아도 돼.',
  '첫 소절은 비워 뒀어. 돌아온 친구가 그 자리에 숨을 채우게.',aid),
 trial(21,'lune','마지막 줄의 리본','달빛의 화관 사용 후 전원 생존',
  '맨 뒤에서도 보이게 불을 켤게. 빈자리부터 확인하자.',
  '무대에서 제일 잘 보이는 건 맨 뒤의 리본이었어. 그 자리는 이제 비지 않아.',secret),
 trial(25,'museong','심지의 길이','천년의 뿌리 사용 후 전원 생존',
  '한 줄로 서. 맨 뒤의 불빛은 내가 들지.',
  '심지를 조금 남겨 뒀어. 가게 문을 닫고도 차 한 잔 마실 만큼은 돼.',secret),
 trial(28,'raven','지워지지 않는 한 줄','흑익절영으로 적 격파',
  '노트에 비어 있는 한 줄이 있다. 빗물이 닿기 전에 잡아야겠군.',
  '마지막 줄은 쉼표였어. 그래, 다음 곡을 쓸 자리는 남겨 둬야지.',secret),
 trial(33,'seohanbi','찻잔 안의 달','흑호일섬 사용 후 전원 생존',
  '달이 기울기 전에 찻잔을 돌려드리고 싶군요. 오늘은 제가 앞서겠습니다.',
  '손님으로 마실 때와는 향이 다르네요. 다음에는 제가 잔을 고르겠습니다.',secret)
];
// 초대보다 먼저 의뢰를 지나쳐도, 나중에 한 번 더 같은 동료의 임무를 만난다.
// 첫 의뢰와 다시 만난 전장은 한 사람의 목표·최단 기록을 공유한다.
function reunion(id,n,title,opening,closing){
 const {goal,check}=trials.find(t=>t.id===id);
 return trial(n,id,title,goal,opening,closing,check);
}
const reunions=[
 reunion('yun',8,'바람을 붙드는 나사',
  '바람개비 축이 헐거워졌네. 내가 바람을 막을 테니 지도를 걷어 주게.',
  '나사가 하나 남았네. 빵집 문에 달아 두었으니, 이번 겨울은 덜 삐걱거릴 걸세.'),
 reunion('solv',14,'수레바퀴의 박자',
  '손잡이를 잡아. 제일 뒤에서 발을 구르면 그때 다 같이 밀자.',
  '수레가 덜컹거릴 때마다 우리가 같이 웃었어. 이런 박자로 춤춰 본 건 처음이야.'),
 reunion('bambi',29,'우물이 답한 노래',
  '우물에 대고 첫 소절을 불러 볼래? 내가 그 아래에 화음을 포갤게.',
  '마지막 음이 세 번 울렸어. 내 목소리, 네 목소리, 그리고 무사히 돌아온 분의 목소리.'),
 reunion('lune',34,'세 갈래의 무대',
  '어느 길에 서든 불빛 하나는 보이게 할게. 천천히 돌아와.',
  '세 갈래 길에 같은 색 리본을 달았어. 길이 달라도 끝에는 우리 가게가 있잖아.'),
 reunion('seohanbi',43,'교대의 약속',
  '문을 맡긴 뒤에도 뒤돌아보는 마음을 압니다. 모두 무사한 걸 보여 드리지요.',
  '파수꾼이 장갑을 벗었습니다. 따뜻한 잔을 두 손 가득 쥘 수 있게 되셨군요.'),
 reunion('raven',49,'마지막 줄에 쓴 이름',
  '꺼지지 않는 저 불빛, 혼자 남은 사람의 신호다. 마감을 도우러 가자.',
  '마지막 줄은 지우지 않았다. 퇴근표에 우리 이름을 나란히 적었어.')
];
export function trialSites(t){return [t,...reunions.filter(r=>r.id===t.id)]}
const byField=new Map([...trials,...reunions].map(t=>[t.field,t]));
const requiresAll=new Set(['lune','museong','seohanbi']);
const requiresKill=new Set(['neo','raven']);
export function trialFor(field){return byField.get(field)}
export function trialState(s){
 if(!s?.prep?.secret||s.prep.practice)return null;
 const t=trialFor(s.field),hero=t&&s.units[t.id];
 if(!hero||hero.enemy)return null;
 const acted=s.history.some(({events})=>events.some(e=>e.kind==='action'&&e.id===t.id&&t.check(e)&&
  (!requiresKill.has(t.id)||events.some(hit=>hit.kind==='hit'&&hit.id===e.id&&hit.target===e.target&&hit.defeated))));
 const safe=hero.hp>0&&(!requiresAll.has(t.id)||Object.values(s.units).every(u=>u.enemy||u.hp>0));
 return {t,acted,safe,earned:s.result==='win'&&safe&&acted};
}
export function recordTrial(p,s){
 const state=trialState(s);
 if(!state?.earned||!canDeploy(p,state.t.id))return;
 const id=state.t.id,best=p.trials?.[id];
 if(best&&best<=s.round)return;
 (p.trials??={})[id]=s.round;
 // 옛 저장에는 첫 의뢰 편지만 있다. 두 번째 편지가 기록을 바꿀 때만 출처가 필요하다.
 if(reunions.includes(state.t))(p.trialLetters??={})[id]=state.t.field;
 else if(p.trialLetters)delete p.trialLetters[id];
}
export function trialTeam(team,field,p){
 const t=trialFor(field);
 if(!t||p.trials?.[t.id]||!canDeploy(p,t.id)||team.includes(t.id))return team;
 const slot=({yun:1,moka:1,solv:1,bambi:2,luna_sis:2,lune:1,museong:1,raven:0,seohanbi:0})[t.id]??1;
 return team.map((id,i)=>slot===i?t.id:id);
}
export function trialTitle(t){return t.n+'전 · '+episode(t.field).title}
