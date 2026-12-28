import {charmFor,charmToday} from '../game/fortune-charm.js';
import {MENUS} from '../data/menus.js';
import {routeAccess} from '../rpg/access.js';
import {btn,esc} from './dom.js';

const preparing=s=>s?.mode==='prep'&&!s.activity&&!s.paused&&!s.interior?.draft;
export function visitMoon(state){
 const link=preparing(state)&&routeAccess(state).open?'<a href="lab.html?dev=1&amp;stage=world&amp;open=lookout">바람 전망대에서 축복 고르기 〉</a>':'';
 return `<aside class="visit-moon"><b>영냥이</b> 같은 날, 같은 생일이면 카드도 같다. 원정 축복은 별도로 고르면 부적과 함께 쓸 수 있다.${link}</aside>`;
}

// 마감 보정으로 계산서에 더해진 주문은 실제로 건넨 접시에 포함하지 않는다.
function farewell(state){
 const last=state.lastSettlement;
 if(!last)return '';
 const growth=last.growth,menu=MENUS[growth?.unlocked?.[0]];
 const supply=last.shiftId&&Object.entries(state.ledger.rewards).some(([k,r])=>k.startsWith('defense-request:')&&r?.used===last.shiftId);
 let reply;
 if(menu)reply=['luna_sis','루나 언니','돌아오면 뭐부터 맛볼까요?',`지난 영업을 마치고 메뉴판에 새 이름을 적었어요. 돌아오시면 ${menu.name} 한 번 맛봐 주세요!`];
 else if(supply)reply=['luna','루나','지난번 보급 상자 기억나?', '그날은 주문을 조금 더 기다려 주시더라! 연이 언니, 이번에도 조심해서 다녀와.'];
 else if(last.hostings?.some(h=>h.nominee==='neo'))reply=['neo','네오','지난번 지명 손님 얘기야?', '내 운세도 봐 주겠대서 손을 내밀었어. 고양이 발바닥은 다음번에 봐 주겠대.'];
 else if(growth?.level>growth?.from)reply=['yeoni_pig','연이','장부에 별을 그렸어?',`지난 영업을 마치고 내가 ${growth.level}레벨이 됐거든. 꿀악, 이건 나한테 주는 별이야!`];
 else if(growth?.delivered>0)reply=['luna','루나','지난 영업은 어땠어?',`마감 종이 울리기 전에 주문 ${growth.delivered}건을 건넸어! 마지막 접시를 내려놓고 나서야 어깨에 힘이 스르르 풀리더라.`];
 else if(growth?.delivered===0)reply=['luna_sis','루나 언니','다음 영업은 어떻게 할까요?', '괜찮아요, 지난번엔 마감 종이 먼저 울렸네요. 다음엔 첫 주문이 들어오면 같이 소리 내서 읽어 봐요.'];
 if(!reply)return '';
 const [portrait,name,question,line]=reply;
 return `<details class="fortune-farewell"><summary><img src="assets/illustrated/portraits/${portrait}.webp" alt="" width="48" height="48"><span><b>${name}</b> ${question}</span></summary><p>${esc(line)}</p></details>`;
}

export function fortunePlay(state,{dateKey,card,birth},open,invalid){
 if(!state?.meta?.devData||!state.ledger.story['ev:fortune'])return '';
 const chosen=charmToday(state,dateKey);
 if(!chosen&&!open)return '<p class="fortune-invite">한 장을 뒤집으면 오늘의 출전 부적 효과를 볼 수 있어요.</p>';
 const effect=chosen||charmFor(card.index);
 const ready=preparing(state),gate=routeAccess(state);
 const hint=chosen?(effect.bright?'오늘 새로 시작하는 영업과 전투에 적용돼요.':'오늘 새로 시작하는 전투에 적용돼요.')+' 생일을 바꿔도 부적은 그대로예요.':
  invalid?'생년월일을 확인하거나 비운 뒤 부적을 정해 주세요.':
  !ready?'영업 준비 화면에서 수첩을 다시 열어 부적을 정해 주세요.':
  '하루에 한 번만 부적을 정할 수 있어요.'+(!birth?' 생일로 보려면 아래에 먼저 입력해 주세요.':'');
 let action='';
 if(ready&&chosen&&gate.open)action=btn({action:'sheet.open',args:{sheet:'requests'},label:'주민 방어 의뢰 보기'});
 if(ready&&!chosen&&!invalid)action=btn({action:'fortune.charm',label:'오늘의 부적 달기'});
 return `<div class="fortune-charm${chosen?' bound':''}">
  <div role="status"><strong>${chosen?'출전 부적 등록 완료':'이 카드의 출전 효과'}</strong>
   <span>${effect.bright?'길운 · ':''}${esc(effect.label)}</span>${effect.bright?'<span>카페 음식 대기 +8초 · 월정서약 시작 달빛 +2</span>':''}<p>${hint}</p></div>
  ${!gate.open?`<p class="fortune-lock">첫 출전 조건 · ${esc(gate.hint)}</p>`:''}${action}
 </div>${chosen?farewell(state):''}`;
}
