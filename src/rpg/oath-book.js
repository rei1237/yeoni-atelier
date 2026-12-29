// 출전한 덱은 바뀌지 않는다. 편성 창은 장부의 변경 명령만 보내고 출전 준비 상태는 그대로 둔다.
import {deckBook,deckGain,deckReward} from './oath-deck.js';
import {oathPortrait} from './oath-view.js';
import {commanderShield,yunWard} from './oath-patterns.js';
import {signs} from './oath.js';
import {episode} from './episodes.js';
import {assignment} from './operation.js';
import {heroName} from './companion-trials.js';
import {esc,morph} from '../ui/dom.js';
import {cue} from '../audio/score.js';

const jewel=kind=>`<i class="moon-jewel ${kind}" aria-hidden="true"></i>`;
const level=c=>c.level?' +'+c.level:'';
const byId=(book,id)=>book.cards.find(c=>c.id===id);

// 전투를 시작하지 않고 의뢰 종류와 보유 카드로만 비교 후보를 고른다.
const options={
 defend:['방어','ember','claw','porch','rest','lamp','curtain','wheat'],
 cargo:['수송','seal','ribbon','home','current','seed','reed','wheat'],
 rescue:['구출','claw','ember','bellcup','porch','curtain','lamp','wheat'],
 river:['수문','beat','wick','current','bellcup','crescent','wheat'],
 hunt:['낙인','ribbon','ember','rest','porch','lamp','wheat'],
 eclipse:['봉인','beat','seal','mist','home','crescent','curtain']
};
const advice={
 wick:'약점을 노려 화력을 더해요',ember:'가까이 붙은 적을 밀어붙여요',
 beat:'양끝을 홍련으로 맞춰 공격해요',ribbon:'접근하기 전부터 피해를 더해요',
 claw:'약해진 지휘관을 집중 공격해요',seal:'동료 셋으로 공격과 보호를 함께 챙겨요',
 bellcup:'잎새로 마무리하며 일행을 지켜요',porch:'앞줄 동료부터 골라 전원을 지켜요',
 current:'적과 떨어져 움직일 때 전원을 지켜요',mist:'달꽃만개에 화력을 보태요',
 rest:'한 동료의 패가 겹쳐도 보호를 얻어요',home:'약점을 포기해도 보호를 얻어요',
 crescent:'세 문양으로 달빛을 더 모아요',wheat:'달물로 마쳐 보호와 달빛을 챙겨요',
 reed:'홍련으로 마쳐 길목의 적을 노려요',lamp:'다친 동료로 시작해 반격에 대비해요',
 seed:'한 동료로 시작과 끝을 맡겨 달빛을 모아요',curtain:'위기에 몰린 동료로 시작해 전원을 지켜요'
};
export function deckAlternative(book,kind,field,opening=book.slots){
 const stage=episode(field);
 if(!stage)return null;
 const [task,...priority]=options[field]||options[assignment(field)];
 const choices=book.cards.filter(c=>c.owned&&c.kind===kind&&!opening.includes(c.id));
 // 방금 획득할 수 있었던 카드도 직접 비교할 기회를 준다.
 const latest=choices.find(c=>c.field&&episode(c.field).number===stage.number-1);
 const card=latest||priority.map(id=>choices.find(c=>c.id===id)).find(Boolean)||choices[0];
 if(!card)return null;
 return {card,mission:stage.number+'전 '+task,reason:advice[card.id]||card.when};
}
function compareButton(plan,c,current,opening){
 if(!plan)return '';
 const {card,mission,reason}=plan;
 const viewing=c.id===card.id,applied=current.id===card.id;
 const target=viewing?(applied?opening:current.id):card.id;
 const action=viewing?(applied?'이전 카드':'현재 카드'):'비교하기';
 return `<button type="button" class="oath-compare" data-compare="${target}">
  <strong>${mission} · ${card.name}${level(card)}</strong><span>${reason}</span><b>${action} ›</b>
 </button>`;
}
function art(c){
 if(!c.owned)return '<i class="oath-back" aria-hidden="true"></i>';
 const src=oathPortrait(c.actor,c.kind);
 const portrait=src.includes('@')||c.actor==='bambi'?'portrait costume':'portrait';
 return src.includes('/cast/')?`<i class="moon-player" style="background-image:url(${src})"></i>`:
  `<img class="${src.includes('/portraits/')?portrait:'painting'}" alt="" src="${src}" draggable="false">`;
}

export function deckLoot(field){
 const {ink,card}=deckReward(field);
 return `<br>달잉크 +${ink}${card?' · 서약 카드 〈'+card.name+'〉':''}`;
}
// 전장별 첫 승리와 별 셋이 따로 달성돼도 실제 늘어난 수량만 표시한다.
export function oathSpoils(career,field,previousCareer){
 const {ink,card,star}=deckGain(previousCareer,career,field);
 if(!ink&&!card)return '';
 const url='lab.html?dev=1&amp;stage=world&amp;at='+field+'&amp;open=deck'+(card?'&amp;card='+card.id:'');
 const bonus=star&&ink===1?'별 셋 보상 · 달잉크 +1':'달잉크 +'+ink+(star?' (별 셋 +1 포함)':'');
 return `<a class="oath-spoils" href="${url}">${jewel(card?.kind||'lotus')}<span>${card?'<b>새 카드 · '+card.name+'</b> ':''}${bonus}</span><strong>서약 덱 ›</strong></a>`;
}

function tab(book,c,selected){
 const group=book.cards.filter(v=>v.kind===c.kind);
 return `<button type="button" class="${c.kind}" data-kind="${c.kind}" aria-pressed="${selected.kind===c.kind}">
  ${jewel(c.kind)}<span><b>${signs[c.kind].name}</b> <small>${group.filter(v=>v.owned).length}/${group.length}</small><strong>${c.name}${level(c)}</strong></span>
 </button>`;
}
function entry(c,picked,equipped,recommended){
 return `<button type="button" data-card="${c.id}" class="${c.owned?'owned':'sealed'}" aria-pressed="${picked}">
  ${art(c)}${equipped?'<b class="oath-ribbon">편성 중</b>':recommended?'<b class="oath-ribbon oath-pick">추천</b>':''}
  <span class="oath-caption"><b>${c.name}${level(c)}</b><small>${c.owned?c.bonus:c.source}</small></span>
 </button>`;
}
function wardHint(upgrade){
 if(!upgrade)return '';
 // 달물 기본 보호는 짝수다. 윤달의 비취 성벽만 반올림 경계를 바꾼다.
 const gain=bonus=>commanderShield(upgrade.to+bonus)-commanderShield(upgrade.from+bonus);
 return '<small class="oath-ward">부대장전 보호 증가량 · 기본 +'+gain(0)+' / 윤달 근접 기술 +'+gain(yunWard(true))+'</small>';
}
function controls(book,c,equipped,confirm){
 if(!c.owned)return `<p class="oath-source">${c.source} 시 수집할 수 있어요.</p>`;
 if(confirm)return `<p>이 카드의 강화를 모두 되돌릴까요?</p><div class="oath-actions">
  <button type="button" data-do="cancel">취소</button>
  <button type="button" data-do="restore">달잉크 ${c.refund} 돌려받기</button></div>`;
 return `<div class="oath-next">
  ${c.cost?'다음 강화 <b>'+c.nextBonus+'</b>':'마지막 단계까지 강화했어요.'}
 </div>${wardHint(c.shieldUpgrade)}
 <div class="oath-actions">
  <button type="button" data-do="swap" ${equipped?'disabled':''}>${equipped?'편성 중':signs[c.kind].name+'에 편성'}</button>
  <button type="button" data-do="upgrade" ${!c.cost||book.ink<c.cost?'disabled':''}>${c.cost?'강화 · 달잉크 '+c.cost:'강화 완료'}</button>
 </div>
 ${c.refund?`<button type="button" data-do="reset">강화 되돌리기 · 달잉크 +${c.refund}</button>`:''}`;
}

export function oathAlbum(book,id,{confirm=false,resume=false,message='',field,opening=book.slots}={}){
 const equipped=book.slots.map(key=>byId(book,key));
 const c=byId(book,id)||equipped[0],sign=signs[c.kind].name;
 const current=equipped.find(v=>v.kind===c.kind);
 const plan=deckAlternative(book,c.kind,field,opening);
 const owned=book.cards.filter(v=>v.owned).length;
 const note=resume?'변경 사항은 새로 출전할 때 적용돼요.':c.id!==current.id?
  '편성 중인 '+current.name+level(current)+' · '+current.text:
  '전장마다 첫 승리로 달잉크를 얻어요. 별 셋을 모으면 하나 더 받아요.';
 return `<div class="oath-binding">
  <div class="oath-mast">
   ${jewel('lotus')}<h2 id="oath-book-title">월정서약</h2>
   <span>수집 <b>${owned} / ${book.cards.length}</b></span><span>달잉크 <b>${book.ink}</b></span>
   <button type="button" data-do="close" aria-label="서약 덱 닫기">×</button>
  </div>
  <div class="oath-pages">
   <div class="oath-shelf">
    <div class="oath-loadout" role="group" aria-label="내 덱 · 문양별 카드 보기">${equipped.map(v=>tab(book,v,c)).join('')}</div>
    <div class="oath-guide"><p>첫 장과 같은 문양의 서약을 써요. 카드 속 동료가 출전하지 않아도 돼요.</p>
     ${compareButton(plan,c,current,opening[book.slots.indexOf(current.id)])}
    </div>
    <div class="oath-folio ${c.kind}" role="group" aria-label="${sign} 카드">${book.cards.filter(v=>v.kind===c.kind).map(v=>entry(v,v.id===c.id,v.id===current.id,v.id===plan?.card.id)).join('')}</div>
   </div>
   <div class="oath-details ${c.kind}">
    <div class="oath-cover ${c.kind} ${c.owned?'':'sealed'}" data-key="${c.id}-${c.level}">
     ${art(c)}<div><small>${sign}　·　${c.owned?heroName(c.actor):'미수집'}</small><h3>${c.name}${level(c)}</h3></div>
    </div>
    <div class="oath-writing">
     <div class="oath-summary"><b>${jewel(c.kind)}${sign} 시작</b>${c.owned?'<small>'+c.source+'</small>':''}</div>
     <p>${c.when}</p><strong>${c.bonus}</strong>
     ${controls(book,c,current.id===c.id,confirm)}
     <div role="status" class="oath-note">${esc(message)||note}</div>
    </div>
   </div>
  </div>
 </div>`;
}

export function openOathBook(read,update,{id,resume,reduce,field}={}){
 if(document.getElementById('oath-book')?.open)return;
 const dialog=document.createElement('dialog');
 dialog.id='oath-book';
 dialog.setAttribute('aria-labelledby','oath-book-title');
 if(reduce)dialog.dataset.still='1';
 let book=deckBook(read()),selected=byId(book,id)||byId(book,book.slots[0]),confirm=false;
 // 수첩을 열어 둔 동안에는 편성 직후 다른 카드를 재추천하지 않는다.
 const opening=book.slots;
 function draw(message=''){
  morph(dialog,oathAlbum(book,selected.id,{confirm,resume,message,field,opening}));
 }
 function pick(card){
  selected=card;confirm=false;draw();
 }
 function edit(action){
  const {id,level,kind,name,refund}=selected;
  const slot=book.slots.findIndex(key=>byId(book,key).kind===kind);
  const cmd=action==='swap'?{type:'deck.swap',id,slot}:{type:'deck.'+action,id,level};
  confirm=false;
  try{
   update(cmd);
   book=deckBook(read());selected=byId(book,id);
   const result={swap:name+' 편성을 저장했어요.',upgrade:name+' +'+selected.level+' 강화 완료',restore:'달잉크 '+refund+'개를 돌려받았어요.'};
   draw(result[action]+(resume?' 새 출전부터 적용돼요.':''));
   cue(action==='upgrade'?'charge':'paper');
  }catch(err){draw(err.message)}
  if(!dialog.contains(document.activeElement)||document.activeElement.disabled)
   dialog.querySelector('[data-card][aria-pressed=true]').focus({preventScroll:true});
 }
 dialog.onclick=e=>{
  const button=e.target.closest('button');
  if(!button||button.disabled)return;
  const {kind,card,compare,do:action}=button.dataset;
  if(compare)return pick(byId(book,compare));
  if(card)return pick(byId(book,card));
  if(kind)return pick(book.slots.map(key=>byId(book,key)).find(c=>c.kind===kind));
  if(action==='close')return dialog.close();
  if(action==='reset'||action==='cancel'){
   confirm=action==='reset';draw();
   dialog.querySelector(confirm?'[data-do=cancel]':'[data-do=reset]').focus({preventScroll:true});
   return;
  }
  edit(action);
 };
 dialog.onkeydown=e=>{
  if(!e.target.matches('[data-card],[data-kind]'))return;
  const onCard=e.target.hasAttribute('data-card');
  const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:onCard?-3:0,ArrowDown:onCard?3:0}[e.key];
  if(!delta)return;
  e.preventDefault();
  const items=[...dialog.querySelectorAll(onCard?'[data-card]':'[data-kind]')];
  const next=items[(items.indexOf(e.target)+delta+items.length)%items.length];
  next.focus();next.click();
 };
 dialog.oncancel=e=>{
  if(confirm){e.preventDefault();dialog.querySelector('[data-do=cancel]').click()}
 };
 dialog.onclose=()=>dialog.remove();
 draw();document.body.appendChild(dialog);dialog.showModal();
 dialog.querySelector('[data-card][aria-pressed=true]').focus({preventScroll:true});
}
