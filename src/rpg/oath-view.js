import {dealOath,readChain,signs} from './oath.js';
import {badgeId} from './crew.js';
import {cue} from '../audio/score.js';

const art={yeoni:'yeon',neo:'neo',luna:'ln',yun:'yun',moka:'moka',seohanbi:'pje'};
const scene={river:'연화 나루',hunt:'달빛 사냥터',eclipse:'흑월의 제단'};
const bossPic={river:'portraits/cheongtokki',eclipse:'enemies/heukwol_fragment'};
const jewel=kind=>'<i class="moon-jewel '+kind+'" aria-hidden="true"></i>';
function portrait(id){
 return art[id]?'art/oath/'+art[id]+'.webp':'assets/illustrated/portraits/'+badgeId(id)+'.webp';
}
function cardHtml(s,c,k){
 const sign=signs[c.kind],u=s.units[c.id];
 const detail=c.kind==='leaf'?'달빛 +1':c.kind==='tide'?'보호 +2':'타격';
 return `<button type="button" data-slot="${k}" class="moon-card ${c.kind}" aria-pressed="false">
  <img src="${portrait(c.id)}" class="${art[c.id]?'':'cameo'}" alt="">
  <kbd>${k+1}</kbd><span class="moon-index"></span>
  <span class="moon-name">${u.name}</span>
  <span class="moon-kind">${jewel(c.kind)}<b>${sign.name}</b></span>
  <span class="moon-stat">피해 ${c.power}<em>${detail}</em></span></button>`;
}
const bosses={river:'먼저 수문을 열어야 마지막 일격이 닿아.',hunt:'포효가 들리면 달물로 동료들을 감싸 줘.',eclipse:'봉인을 풀고 흑월의 껍질을 깨뜨려야 해.'};
export function showOath(s,submit,quiet){
 const deal=dealOath(s);
 if(!deal)return;
 const {boss,hand,weak,light,locked,reason,distant}=deal;
 const box=document.createElement('dialog');
 box.id='moonbook';
 box.setAttribute('aria-labelledby','moon-title');
 if(quiet)box.dataset.still='1';
 const picks=[];
 const pic=bossPic[s.field];
 box.innerHTML=`<div class="moon-inlay">
  <header><div><small>${s.prep.practice?'모의전 · ':''}${scene[s.field]}　/　${s.round}턴</small><h2 id="moon-title">월정서약</h2></div>
   <div class="moon-foe">${pic?'<img alt="" src="assets/illustrated/'+pic+'.webp">':'<i class="moon-tiger"></i>'}
   <div><strong>${boss.name} <span data-life></span></strong>
    <div class="moon-meter" role="meter" aria-label="보스 HP" aria-valuemin="0" aria-valuemax="${boss.maxHp}" aria-valuenow="${boss.hp}"><i></i></div>
    <small>${reason}${locked?' · '+locked+' 필요':''}</small></div></div>
    <button type="button" data-back aria-label="전장으로 돌아가기">✕</button>
  </header>
  <section class="moon-rule"><b>${jewel(weak)}첫 장　${signs[weak].name} <em>약점 +4</em></b>
  <small>${distant?'3칸 밖 · 피해 절반':'3칸 안 · 근접 지원'}</small><span>${jewel('lotus')}달빛 <i class="moon-pips"></i><b data-light></b></span></section>
  <div class="moon-hand">${hand.map((c,i)=>cardHtml(s,c,i)).join('')}</div>
  <div class="moon-read" role="status"></div>
  <footer><button type="button" data-clear>다시 선택</button>
   <button type="button" data-go>연계 발동</button></footer>
  <details><summary>서약 규칙과 조작법</summary><p>${bosses[s.field]} 한 턴에 한 번, 동료의 이동과 행동을 쓰지 않고 보스를 공격해. 행동할 동료가 한 명이라도 남아 있으면 서약을 펼칠 수 있어.</p>
  <p>첫 장의 효과가 커져. 홍련은 피해 2, 달물은 전원 보호막 2, 잎새는 달빛 1을 더해. 전원이 보스와 네 칸 이상 떨어지면 최종 피해가 절반이야. 보스와 세 칸 이내이거나 동료의 특기와 맞으면 각각 피해 1이 붙어. 카드 숫자에 이미 포함돼.</p>
  <p>같은 문양 세 장은 피해 +6, 서로 다른 세 장은 달빛 +1. 연계마다 달빛이 1씩 차고 6이 되면 달꽃만개로 피해 10을 더해. 보호막은 이번 적 차례까지 남아.</p>
  <p>숫자 1~5로 선택하거나 취소해. Enter로 발동하고 Esc로 돌아가. 전장에서 M을 누르면 다시 열려.</p></details></div>`;
 const get=sel=>box.querySelector(sel);
 const cards=[...box.querySelectorAll('[data-slot]')];
 function draw(){
  const chain=readChain(s,picks);
  cards.forEach((el,k)=>{
   const rank=picks.indexOf(k);
   el.setAttribute('aria-pressed',String(rank>=0));
   el.querySelector('.moon-index').textContent=rank<0?'':rank+1;
   el.disabled=rank<0&&picks.length===3;
  });
  const after=chain?.after??boss.hp;
  get('[data-life]').textContent='HP '+boss.hp+(chain?' → '+after:'')+' / '+boss.maxHp;
  get('.moon-meter').style.setProperty('--before',boss.hp/boss.maxHp*100+'%');
  get('.moon-meter i').style.width=after/boss.maxHp*100+'%';
  get('[data-light]').textContent=light+(chain?' → '+chain.light:'')+' / 6';
  get('.moon-pips').innerHTML=Array.from({length:6},(_,i)=>'<i class="'+(i<light?'lit':chain&&(i<chain.light||chain.burst)?'soon':'')+'"></i>').join('');
  const words=chain?[chain.burst?'달꽃만개 +10':'',chain.broken?'약점 +4':'',chain.triple?'세 겹 +6':chain.rainbow?'삼색 · 달빛 +1':'',chain.shield?'전원 보호 +'+chain.shield:'',locked&&after===1?locked+' 후 격파 가능':''].filter(Boolean):[];
  const pick=picks.map(k=>signs[hand[k].kind].name);
  get('.moon-read').textContent=chain?words.join('　')||pick.join(' → '):
   !picks.length?(distant?'세 장을 고르거나, 먼저 보스 세 칸 안으로 다가가세요.':'순서대로 세 장을 골라요. 첫 장의 효과가 커져요.'):pick.join(' → ')+'　·　'+(3-picks.length)+'장 더 선택';
  get('[data-clear]').disabled=!picks.length;
  get('[data-go]').disabled=!chain;
  get('[data-go]').textContent=chain?(chain.after?'연계 발동':'마지막 일격')+'　피해 '+chain.amount:'연계 발동　'+picks.length+' / 3';
 }
 function choose(k){
  const rank=picks.indexOf(k);
  if(rank>=0)picks.splice(rank,1);
  else if(picks.length<3)picks.push(k);
  else return;
  cue('target');draw();
 }
 function go(){
  if(!readChain(s,picks)||!box.open)return;
  box.close();submit({type:'oath',picks:[...picks]});
 }
 get('[data-back]').onclick=()=>box.close();
 cards.forEach((b,k)=>b.onclick=()=>choose(k));
 get('[data-clear]').onclick=()=>{picks.length=0;draw();cards[0].focus({preventScroll:true})};
 get('[data-go]').onclick=go;
 box.addEventListener('keydown',e=>{
  e.stopPropagation();
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(/^[1-5]$/.test(e.key)){e.preventDefault();if(!e.repeat){const k=Number(e.key)-1;choose(k);if(!cards[k].disabled)cards[k].focus({preventScroll:true})}}
  if(e.key==='Enter'&&picks.length===3&&!e.target.matches('[data-clear],[data-back],summary')){
   e.preventDefault();if(!e.repeat)go();
  }
 });
 box.onclose=()=>box.remove();
 draw();
 document.body.append(box);box.showModal();cards[0].focus({preventScroll:true});box.scrollTop=0;
}
export function chainCutIn(flash,event){
 const strip=document.createElement('div');
 strip.className='moon-combo';
 strip.innerHTML=event.cards.map(c=>'<img src="'+portrait(c.id)+'" alt="">').join('')+'<b>'+(event.burst?'달꽃만개':'월정서약')+'　−'+event.amount+'</b>';
 flash.append(strip);
 return {frame:t=>{strip.style.setProperty('--beat',Math.sin(t*Math.PI));strip.style.opacity=Math.min(1,t*7,(1-t)*7)},close:()=>strip.remove()};
}
