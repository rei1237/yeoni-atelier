import {dealOath,readChain,signs} from './oath.js';
import {blockade,sealPreview,sealProgress} from './operation.js';
import {cardFor} from './oath-deck.js';
import {phaseInfo,eclipseGuard} from './oath-phases.js';
import {oathArt,usesLeafStep} from './oath-patterns.js';
import {pos} from './board.js';
import {cue} from '../audio/score.js';

const base={neo:'neo_cat',yeoni:'yeoni_pig',bambi:'bambi_v2'};
const scene={river:'연화 나루',hunt:'달빛 사냥터',eclipse:'흑월의 제단'};
const jewel=kind=>'<i class="moon-jewel '+kind+'" aria-hidden="true"></i>';
const illustration=(type,key)=>'assets/illustrated/'+type+'/'+key+'.webp';
// 동료의 문양별로 배경이 없는 원본 초상과 전투 시트의 대기 동작을 쓴다.
export function oathPortrait(id,kind){
 const key=base[id]||id;
 if(id==='bambi')return illustration('portraits',({flame:'bambi_v2',tide:'bambi_moon_v2',leaf:'bambi_garden_v2'})[kind]);
 if(['solv','museong','lune','raven','yun'].includes(id))
  return illustration('portraits',id+'@'+id+'_'+({flame:'formal',tide:'moon',leaf:'garden'})[kind]);
 // 일부 카페 초상은 아래쪽에 이웃 프레임이 있어, 온전한 정면·좌우 대기 동작을 사용한다.
 if(['luna','luna_sis','neo'].includes(id)){
  const front=id==='luna'?'tide':'leaf';
  return 'art/operations/cast/'+key+'-'+(kind===front?0:kind==='flame'?1:2)+'.webp';
 }
 const portrait={yeoni:'flame',seohanbi:'leaf',moka:'tide'}[id];
 if(kind===portrait)return illustration('portraits',key);
 const side=kind===({yeoni:'leaf',seohanbi:'tide',moka:'leaf'})[id];
 return 'art/operations/cast/'+key+(side?'-2.webp':'-0.webp');
}
function foePic(s,boss){
 if(!boss.commander&&s.field==='hunt')return '<i class="moon-tiger"></i>';
 const key=boss.commander?illustration('enemies',boss.form):s.field==='river'?
  illustration('portraits','cheongtokki'):illustration('enemies','heukwol_fragment');
 return boss.commander||s.field==='eclipse'?'<i class="moon-sprite" style="background-image:url('+key+')"></i>':'<img alt="" src="'+key+'">';
}
function paintedCard(c){
 const src=oathPortrait(c.id,c.kind);
 return `<span class="moon-art">${src.includes('/cast/')?'<i class="moon-player" style="background-image:url('+src+')"></i>':'<img src="'+src+'" class="'+(src.includes('portraits')?'cameo':'')+'" draggable="false" alt="">'}</span>`;
}
function cardHtml(s,c,k,deal){
 const sign=signs[c.kind],u=s.units[c.id];
 const skill=deal.pattern&&oathArt(s,c.id),rest=c.id===deal.rest;
 const imprint=cardFor(s.prep.deck,c.kind);
 const detail=c.kind==='leaf'?'달빛 +1':c.kind==='tide'?'보호 +'+(deal.boss.commander?1:2):'공격';
 return `<button type="button" data-slot="${k}" class="moon-card ${c.kind}" data-hero="${c.id}" aria-pressed="false">
  ${paintedCard(c)}
  <kbd>${k+1}</kbd><span class="moon-index"></span>
  <span class="moon-name">${u.name}</span>
  ${skill?'<span class="moon-skill'+(rest?' rest':'')+'">'+(rest?'이번 턴 휴식':skill.name)+'</span>':''}
  <span class="moon-kind">${jewel(c.kind)}<b>${sign.name}</b>${imprint?'<small>'+imprint.name+(imprint.level?'<sup>+'+imprint.level+'</sup>':'')+'</small>':''}</span>
  <span class="moon-stat">피해 ${c.power}<em>${detail}</em></span></button>`;
}
function rules(s,deal){
 const imprints=Object.keys(signs).map(kind=>cardFor(s.prep.deck,kind)).filter(Boolean);
 const deckHelp=imprints.length?'<p>첫 장의 문양에 새긴 카드 한 장만 발동해. 강화한 효과도 부대장이나 거리에 따라 줄어들 수 있어.</p>'+imprints.map(c=>'<p><b>'+signs[c.kind].name+' · '+c.name+'</b>　'+c.text+'</p>').join('')+'<p>수문장의 HP 막대에 새긴 금빛 눈금이 경계야. 예고에 맞춘 턴에만 경계를 넘거나 마무리할 수 있어. 다음 단계에 들어가면 새 결계와 공격 범위를 확인해.</p>':'';
 const notes=deal.pattern?`<p>표적을 누르거나 Q, E로 바꿔. 즉시 발동을 켜면 세 번째 카드를 고르는 순간 연계가 나가. 예고를 놓치거나 둘째 장의 동료가 쉬고 있으면 발동 버튼으로 확인해 줘. 다른 표적으로 끌어 놓을 때도 한 번 더 확인할 수 있어.</p>
  ${usesLeafStep(s)&&s.prep.finalStep===1?'<p><b>세 동료의 발걸음</b>　서로 다른 동료 셋으로 예고에 대응하고 둘째 장의 기술을 발동해. 잎새로 마치면 전원, 홍련이나 달물로 마치면 마지막 장의 동료만 이동이 1 늘어. 이미 행동한 동료는 제외돼.</p>':usesLeafStep(s)?'<p><b>잎새 발걸음</b>　서로 다른 세 동료로 예고에 대응하고 잎새로 마무리해. 둘째 장의 기술이 발동하면 아직 행동하지 않은 동료의 이동이 1 늘어.</p>':''}
  <p>둘째 장의 동료는 기술을 쓴 다음 턴에 한 번 쉬어. 혼자 남으면 매 턴 쓸 수 있어. 순서 칸을 누른 다음 손패나 다른 칸에 마우스를 올리면 교체 결과를 미리 볼 수 있어. 같은 칸을 다시 누르면 취소돼.</p>
  <p>부대장은 서약으로 HP 1까지 깎고 전장에서 마무리해. 예고에 맞추면 피해 60%, 놓치면 35%가 들어가. 보호 효과는 절반이야. 수문장은 직전과 같은 번호 순서나 문양 순서를 간파해 카드 피해를 막아. 수문장의 예고에 맞추면 그 턴에 전장 공격을 절반으로 줄이는 결계가 풀려.</p>
  ${s.field==='hunt'&&!imprints.length?'<p>가장 가까운 동료에게 낙인이 찍혀. 보호막이 먼저 반격을 흡수하고 HP는 최소 1 남아. 검은 호랑이의 HP가 절반 이하면 반격이 강해져.</p>':''}
  ${[...new Set(deal.hand.map(c=>c.id))].map(id=>'<p><b>'+s.units[id].name+' · '+oathArt(s,id).name+'</b>　'+oathArt(s,id).text+'</p>').join('')}`:'';
 return `<details><summary>서약 규칙과 조작법</summary>
  <p>한 턴에 한 번, 동료의 이동과 행동을 쓰지 않고 세 장을 연계해. 마지막 동료가 행동하기 전에 펼쳐 줘.</p>${deckHelp}${notes}
  <p>첫 장은 홍련 피해 +2, 달물 전원 보호 +2, 잎새 달빛 +1 중 하나를 더해. 전원이 표적과 네 칸 이상 떨어지면 피해가 절반이야. 3칸 이내이거나 특기 문양이면 각각 피해 1이 붙어. 카드에 이미 포함한 값이야.</p>
  <p>같은 문양 세 장은 피해 +6, 서로 다른 세 장은 달빛 +1. 매번 달빛이 1씩 차고 6이 되면 달꽃만개로 피해 10을 더해. 보호막은 이번 적 차례까지 남아.</p>
  <p>1~5로 선택하거나 취소해. Enter로 발동하고 Esc로 돌아가. 전장에서 M을 누르면 다시 열려.</p></details>`;
}
// 마우스를 올리거나 옮겨 놓을 때, 실제 선택과 같은 순서로 비교한다.
export function pickOrder(picks,k,swap=-1){
 const next=picks.slice(),rank=picks.indexOf(k);
 if(swap>=0){
  if(rank>=0)next[rank]=next[swap];
  next[swap]=k;
 }else if(rank>=0)next.splice(rank,1);
 else if(next.length<3)next.push(k);
 return next;
}
export function canQuickCast(chain,changedTarget=false){
 return !!chain&&!changedTarget&&!chain.predicted&&!chain.recoil&&chain.countered!==false&&(!chain.artist||!!chain.art);
}
export function marchEffect({march,leafStep,finalStep},units){
 if(finalStep&&units){
  const name=units[finalStep].name;
  return march?'미행동 이동 +'+march+' · '+name+' 총 +'+(march+1):name+' 이동 +1';
 }
 if(!march)return '';
 const label=leafStep?'잎새 발걸음 · ':'';
 return label+'미행동 동료 이동 '+(leafStep&&march>1?'총 ':'')+'+'+march;
}
// 손패 번호와 연계 순서를 구분한다. 표적을 바꿀 때 예고·순서 칸·후보 표시도 함께 바꾼다.
export function orderCue(pattern,units){
 if(!Number.isInteger(pattern?.slot))return null;
 const {slot,kind,id}=pattern;
 const name=kind?signs[kind].name:units[id].name;
 return {slot,name,position:(slot+1)+'번째 칸',label:(kind?jewel(kind):'')+name,
  matches:card=>kind?card.kind===kind:card.id===id};
}
function skillEffect(s,chain,deal){
 const {art,artist,bind,boundTargets,artHit,artLight,heals}=chain;
 if(!artist)return '';
 const name=s.units[artist].name;
 if(!art)return name+' 기술 휴식';
 if(artist==='moka')return '';
 if(bind)return boundTargets.length?'호위병 '+boundTargets.length+'명 이동 봉쇄':'봉쇄할 호위병 없음';
 if(artist==='raven')return chain.silence?'공격 취소':'취소할 공격 없음';
 if(chain.predicted&&(artHit||chain.reach))return '';
 if(chain.reach&&deal.distant)return '원거리 피해 감소 무시';
 if(artHit)return name+' 피해 +'+artHit;
 if(artLight)return name+' 달빛 +'+artLight;
 if(artist==='luna'||artist==='luna_sis')return heals.length?'':'회복 대상 없음';
 return artist==='yun'?art.name:name+' 기술 조건 미충족';
}
// 서약창을 닫아도 같은 전투의 조작 방식은 유지한다. 다른 전장으로 가면 확인 방식으로 돌아간다.
let instant=false;
export function showOath(s,submit,quiet){
 const paired=s.operation?.pairedSeal&&blockade(s)==='closed';
 const repeated=id=>paired&&s.operation.answers[id];
 let deal=dealOath(s,paired?s.oath.targets.find(id=>!repeated(id)):undefined);
 if(!deal||document.getElementById('moonbook')?.open)return;
 document.getElementById('moonbook')?.remove();
 const box=document.createElement('dialog');
 box.id='moonbook';
 box.setAttribute('aria-labelledby','moon-title');
 if(quiet)box.dataset.still='1';
 const picks=[],targets=deal.targets;
 let swap=-1;
 box.innerHTML=`<div class="moon-inlay">
  <header><div><small>${s.prep.practice?'모의전':s.operation.n+'전'}　·　${scene[s.field]||s.operation.thing}　/　${s.round}턴</small><h2 id="moon-title">월정서약</h2></div>
   <div class="moon-foes">${targets.map(id=>{
    const u=s.units[id];
    return `<button class="moon-foe" type="button" data-foe="${id}">${foePic(s,u)}
     <span><strong>${repeated(id)?'✓ ':''}${u.name}<small>${pos(u)}</small></strong>
     <span class="moon-meter" role="meter" aria-label="${u.name} HP" aria-valuemin="0" aria-valuemax="${u.maxHp}" aria-valuenow="${u.hp}"><i></i></span>
     <small data-life></small></span></button>`;
   }).join('')}</div>
   <button type="button" data-back aria-label="전장으로 돌아가기">✕</button>
  </header>
  <div class="moon-phase" hidden></div>
  <section class="moon-intent"></section>
  <section class="moon-rule"><b data-weak></b><small data-range></small><span>${jewel('lotus')}달빛 <i class="moon-pips"></i><b data-light></b></span></section>
  <div class="moon-hand"></div>
  <div class="moon-live"><div class="moon-order" aria-label="연계 순서">${[1,2,3].map(n=>'<button type="button" data-order="'+(n-1)+'"></button>').join('')}</div>
   <div class="moon-read" role="status"></div></div>
  <footer><label class="moon-instant"><input type="checkbox" data-instant>즉시 발동</label><button type="button" data-clear>다시 선택</button><button type="button" data-go>연계 발동</button></footer>
  ${rules(s,deal)}</div>`;
 const get=sel=>box.querySelector(sel),all=sel=>[...box.querySelectorAll(sel)];
 const foes=all('[data-foe]'),order=all('[data-order]');
 let cards,goal;
 const help=get('details');
 help.ontoggle=()=>{
  if(help.open)help.querySelector('summary').scrollIntoView({block:'start'});
  else box.scrollTop=0;
 };
 const quick=get('[data-instant]');
 quick.checked=instant;
 quick.onchange=()=>{instant=quick.checked;draw()};
 function prepare(){
  const {boss,weak,hand,pattern,distant,locked,reason}=deal;
  const phase=phaseInfo(s,boss),bar=get('.moon-phase');
  bar.hidden=!phase;
  if(phase)bar.innerHTML='<b>'+phase.number+' / '+phase.total+'　'+phase.name+'</b><span>'+phase.rule+'</span><em>'+(phase.next?'다음　'+phase.next:boss.commander?'전장 공격으로 마무리':'예고에 맞춰 마지막 일격')+'</em>';
  for(const el of foes){
   const u=s.units[el.dataset.foe],p=phaseInfo(s,u);
   if(!p||el.querySelector('.moon-notch'))continue;
   const meter=el.querySelector('.moon-meter');
   for(let i=1;i<p.total;i++){
    const tick=document.createElement('span');
    tick.className='moon-notch';tick.style.left=Math.floor(u.maxHp*i/p.total)/u.maxHp*100+'%';
    meter.append(tick);
   }
  }
  if(eclipseGuard(s))bar.querySelector('em').textContent=boss.id==='hand'?'이번 예고에 대응하면 호위 해제':'전장 피해 절반 · 방패대장에게 대응해 해제';
  if(blockade(s)==='closed')bar.querySelector('em').textContent=paired?
   (repeated(boss.id)?'이미 대응 · 다른 지휘관을 선택하세요.':'한 명 격파 또는 각각 대응 '+sealProgress(s)+'/2'):
   '귀환로 봉쇄 · '+boss.name+' 격파 또는 대응 '+(s.operation.answers[boss.id]||0)+'/2';
  get('[data-weak]').innerHTML=jewel(weak)+'첫 장 '+signs[weak].name+' <em>약점 +4</em>';
  get('[data-range]').textContent=(distant?'원거리 · 피해 절반':'3칸 안 · 근접 지원')+(locked&&!boss.commander?'　'+locked+' 필요':'');
  goal=orderCue(pattern,s.units);
  const rule=goal?'<em>'+goal.position+'</em>'+goal.label:pattern?.rule;
  get('.moon-intent').innerHTML=pattern?`<b>${phase?'이번 예고':pattern.name}</b><strong>${rule}</strong><span>${pattern.effect}</span>`:reason;
  get('.moon-hand').innerHTML=hand.map((c,k)=>cardHtml(s,c,k,deal)).join('');
  cards=all('[data-slot]');
  cards.forEach((b,k)=>{
   b.onclick=()=>choose(k);
   b.onpointerenter=e=>{if(e.pointerType==='mouse')draw(k)};
   b.onpointerleave=()=>draw();
   b.onfocus=()=>draw(k);
   b.onblur=()=>draw();
  });
  draw();
 }
 function draw(hover=-1,slot=swap){
  const {hand,boss,light,locked,pattern}=deal;
  const pending=slot>=0;
  const peek=hover>=0&&(pending?picks[slot]!==hover:picks.length===2&&!picks.includes(hover));
  const preview=peek?pickOrder(picks,hover,slot):picks;
  const chain=readChain(s,preview,boss.id);
  const before=peek&&pending?readChain(s,picks,boss.id):null;
  const skill=hand[preview[1]??(picks.includes(hover)?-1:hover)];
  const art=pattern&&skill&&oathArt(s,skill.id);
  cards.forEach((el,k)=>{
   const rank=picks.indexOf(k);
   el.setAttribute('aria-pressed',String(rank>=0));
   const shown=peek&&pending?preview.indexOf(k):rank;
   el.querySelector('.moon-index').textContent=shown<0?'':shown+1;
   el.classList.toggle('moon-compare',shown!==rank);
   el.disabled=rank<0&&picks.length===3&&swap<0;
   el.classList.toggle('moon-hint',!!goal&&(pending?slot:picks.length)===goal.slot&&(pending||rank<0)&&goal.matches(hand[k]));
  });
  order.forEach((el,i)=>{
   const c=hand[preview[i]],required=goal?.slot===i,role=['첫 장','고유 기술','마무리'][i];
   el.disabled=picks[i]===undefined;
   el.setAttribute('aria-pressed',String(slot===i));
   el.classList.toggle('moon-goal',required);
   el.classList.toggle('moon-miss',required&&!!c&&!goal.matches(c));
   const selected=c?s.units[c.id].name+' '+signs[c.kind].name:'미선택';
   el.setAttribute('aria-label',(i+1)+'번째 칸, '+role+(required?', '+goal.name+' 필요':'')+', '+selected);
   el.innerHTML='<b>'+(i+1)+'</b>'+(c?jewel(c.kind)+s.units[c.id].name:required?goal.label:role);
  });
  foes.forEach(el=>{
   const u=s.units[el.dataset.foe],active=u===boss;
   const after=active&&chain?chain.after:u.hp;
   el.setAttribute('aria-pressed',String(active));
   el.querySelector('[data-life]').textContent='HP '+u.hp+(active&&chain?' → '+after:'')+' / '+u.maxHp;
   el.querySelector('.moon-meter').style.setProperty('--before',u.hp/u.maxHp*100+'%');
   el.querySelector('.moon-meter i').style.transform='scaleX('+after/u.maxHp+')';
  });
  get('[data-light]').textContent=light+(chain?' → '+chain.light:'')+' / 6';
  get('.moon-pips').innerHTML=Array.from({length:6},(_,i)=>'<i class="'+(i<light?'lit':chain&&(i<chain.light||chain.burst)?'soon':'')+'"></i>').join('');
  const status=get('.moon-read');
  status.classList.toggle('warn',!!pattern&&!!chain&&!chain.countered);
  const tip=art?(skill.id===deal.rest?s.units[skill.id].name+' 기술 휴식 · 다음 턴에 쓸 수 있어요.':art.name+' · '+art.text):'';
  const engraving=cardFor(s.prep.deck,hand[preview[0]??hover]?.kind);
  const firstTip=engraving?engraving.name+' · '+engraving.text:'';
  const phase=phaseInfo(s,boss);
  const crossed=phase?.threshold&&chain&&chain.after<=phase.threshold;
  const effect=chain?[
   chain.recoil?s.units[chain.recoil.target].name+' 반격 피해 '+chain.recoil.amount:'',
   chain.predicted?'직전 턴과 번호·문양 순서를 모두 바꿔요.':'',
   chain.countered?(boss.id==='hand'&&eclipseGuard(s)?'흑월 호위 해제':sealPreview(s,boss.id)):'',
   marchEffect(chain,s.units),skillEffect(s,chain,deal),chain.silence&&chain.artist!=='raven'?'공격 취소':'',
   ...(chain.heals||[]).map(h=>s.units[h.target].name+' 회복 '+h.amount),
   chain.shield?'총 보호 +'+chain.shield:'',chain.imprint?.note?engraving?.name:'',
   chain.burst?(chain.predicted?'달빛 소모':'달꽃만개 +10'):'',chain.broken&&!chain.predicted?'약점 +4':'',chain.triple&&!chain.predicted?'세 겹 +6':chain.rainbow?'삼색 +1':'',
   locked&&chain.after===1?locked+' 필요':''
  ].filter(Boolean).join(' · '):'';
  const outcome=chain?.predicted?'간파':!pattern?'연계':crossed?'단계 전환':chain?.countered?
    boss.commander?'대응 성공':'결계 해제':boss.commander?'대응 실패':'결계 유지';
  const damage=before?'교체 시 피해 '+before.amount+' → ':(peek?'예상 피해 ':'피해 ');
  const main=chain?outcome+'　'+damage+chain.amount:
    !picks.length?'첫 장을 선택하세요':picks.length===1?'둘째 장의 동료가 기술을 써요':'마지막 한 장을 선택하세요';
  const rest=deal.rest?' · '+s.units[deal.rest].name+' 휴식':'';
  const hint=pending&&!peek?'다른 카드나 순서 칸에 마우스를 올려 비교하세요.':
    effect||(!picks.length||slot===0?firstTip:tip||firstTip)||(phase?.locked?'예고에 맞춰야 '+(phase.threshold?'HP '+phase.threshold+' 경계를 넘어요.':'마무리할 수 있어요.'):'첫 장에 새긴 카드와 둘째 장의 기술을 확인하세요.');
  status.innerHTML='<strong>'+main+(!chain&&picks.length<=1?rest:'')+'</strong><span>'+hint+'</span>';
  get('[data-clear]').disabled=!picks.length;
  get('[data-go]').disabled=pending||picks.length!==3;
  get('[data-go]').textContent=pending?'교체할 카드 선택':picks.length===3?(chain.after?'연계 발동':'마지막 일격')+'　피해 '+chain.amount:(instant?'즉시 발동':'연계 발동')+'　'+picks.length+' / 3';
  box.classList.toggle('bloom',!!chain?.burst);
 }
 function choose(k,changedTarget=false){
  const rank=picks.indexOf(k),last=picks.length===2&&rank<0&&swap<0;
  if(swap<0&&picks.length===3&&rank<0)return;
  picks.splice(0,picks.length,...pickOrder(picks,k,swap));
  swap=-1;cue('target');draw();
  if(last&&instant&&!repeated(deal.boss.id)&&canQuickCast(readChain(s,picks,deal.boss.id),changedTarget))go();
 }
 function go(){
  if(swap>=0||drag?.beam||!readChain(s,picks,deal.boss.id)||!box.open)return;
  box.close();box.remove();submit({type:'oath',picks:[...picks],...(s.oath.targets?{target:deal.boss.id}:{})});
 }
 get('[data-back]').onclick=()=>box.close();
 foes.forEach((b,i)=>b.onclick=()=>{
  if(targets[i]===deal.boss.id)return;
  deal=dealOath(s,targets[i]);swap=-1;cue('target');prepare();b.focus({preventScroll:true});
 });
 order.forEach((b,i)=>{
  b.onclick=()=>{
   if(swap>=0)return choose(picks[i]);
   swap=i;draw();
  };
  b.onpointerenter=e=>{if(e.pointerType==='mouse'&&swap>=0&&!b.disabled)draw(picks[i])};
  b.onpointerleave=()=>{if(swap>=0)draw()};
  b.onfocus=()=>{if(swap>=0)draw(picks[i])};
  b.onblur=()=>{if(swap>=0)draw()};
 });
 get('[data-clear]').onclick=()=>{picks.length=0;swap=-1;draw();cards[0].focus({preventScroll:true})};
 get('[data-go]').onclick=go;
 // 드래그 중에는 예상치만 갱신하고, 표적 또는 순서 칸을 놓쳤을 때는 이전 선택을 유지한다.
 let drag=null;
 box.addEventListener('pointerdown',e=>{
  const b=e.target.closest('[data-slot],[data-order]');
  if(!b||b.disabled||!e.isPrimary||e.button!==0)return;
  const k=b.hasAttribute('data-slot')?Number(b.dataset.slot):picks[Number(b.dataset.order)];
  drag={x:e.clientX,y:e.clientY,k,id:e.pointerId,original:deal};
 });
 function dragTo(e){
  if(!drag||drag.id!==e.pointerId||!e.isPrimary)return;
  const {x,y,k,original}=drag;
  const dx=e.clientX-x,dy=e.clientY-y,d=Math.hypot(dx,dy);
  if(!drag.beam){
   if(d<9||!e.buttons)return;
   box.setPointerCapture(e.pointerId);
   drag.beam=document.createElement('i');drag.beam.className='moon-beam';
   box.append(drag.beam);
  }
  drag.beam.style.cssText=`left:${x}px;top:${y}px;width:${d}px;rotate:${Math.atan2(dy,dx)}rad`;
  const drop=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-foe],[data-order]');
  if(drag.drop===drop)return;
  drag.drop?.classList.remove('over');drag.drop=drop;drop?.classList.add('over');
  const target=drop?.dataset.foe??original.boss.id;
  if(target!==deal.boss.id){deal=dealOath(s,target);prepare()}
  const slot=Number(drop?.dataset.order);
  draw(k,slot<picks.length?slot:swap);
 }
 function finishDrag(e){
  if(!drag||drag.id!==e.pointerId)return;
  const {original,drop,k,beam}=drag;drag=null;
  if(!beam)return;
  beam.remove();drop?.classList.remove('over');
  if(box.hasPointerCapture(e.pointerId))box.releasePointerCapture(e.pointerId);
  if(!drop||e.type!=='pointerup'){deal=original;prepare();return}
  const slot=Number(drop.dataset.order);
  if(slot<picks.length){swap=slot;choose(k)}
  else if(!picks.includes(k))choose(k,deal.boss.id!==original.boss.id);
  else draw();
  if(box.open)cards[k].focus({preventScroll:true});
 }
 box.addEventListener('pointermove',dragTo);
 box.addEventListener('pointerup',finishDrag);
 box.addEventListener('pointercancel',finishDrag);
 box.addEventListener('lostpointercapture',finishDrag);
 box.addEventListener('keydown',e=>{
  e.stopPropagation();
  if(e.ctrlKey||e.altKey||e.metaKey||drag?.beam)return;
  if(/^[1-5]$/.test(e.key)){e.preventDefault();if(!e.repeat){const k=Number(e.key)-1;choose(k);if(!cards[k].disabled)cards[k].focus({preventScroll:true})}}
  if(['KeyQ','KeyE'].includes(e.code)){e.preventDefault();foes[e.code==='KeyQ'?0:foes.length-1].click()}
  if(e.key==='Enter'&&picks.length===3&&swap<0&&!e.target.matches('[data-clear],[data-back],[data-order],[data-foe],[data-instant],summary')){
   e.preventDefault();if(!e.repeat)go();
  }
 });
 box.onclose=()=>box.remove();
 prepare();document.body.append(box);box.showModal();cards[0].focus({preventScroll:true});box.scrollTop=0;
}
function suits(cards){return cards.map(c=>signs[c.kind].name).join(' · ')}
export function chainCutIn(flash,event){
 const strip=document.createElement('div');
 strip.className='moon-combo'+(event.burst?' full':'');
 strip.innerHTML=event.cards.map((c,i)=>`<div class="moon-seal seal-${i} ${c.kind}" data-hero="${c.id}">${paintedCard(c)}</div>`).join('')+
  '<b><small>'+(event.predicted?'간파':event.art||suits(event.cards))+(event.countered?'　·　대응 성공':'')+'</small>'+(event.burst?'달꽃만개':'월정서약')+(event.amount?'　−'+event.amount:'')+'</b>';
 if(event.burst)for(let j=0;j<16;j++){
  const p=document.createElement('i');p.style.setProperty('--angle',j*22.5+'deg');strip.append(p);
 }
 flash.append(strip);
 return {frame:t=>{
  strip.style.setProperty('--beat',Math.sin(t*Math.PI));
  strip.style.setProperty('--open',Math.min(1,t*1.6));
  strip.style.opacity=Math.min(1,t*7,(1-t)*7);
 },close:()=>strip.remove()};
}
