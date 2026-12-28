import {practicePanel} from './hunt-training.js';
import {chaseInvite} from '../game/hunt-duel.js';
// 04 원정에서 카페를 거쳐 온 사냥터. 사냥 선택과 실행은 기존 명령을 공유한다.
import {btn,esc} from './dom.js';
import {HUNT_CAST,hunterUnlocked,hunterName,selectedHunter} from '../game/hunt-cast.js';
import {hunterProgress,maxHuntDepth,depthScale,stageName} from '../game/hunt-growth.js';
import {huntCheck,monthScale} from '../game/hunt.js';
import {calendarOf} from '../game/calendar.js';
import {stageDef,stagePool,bossFor} from '../data/hunt-stages.js';
import {ENEMIES,WEAPONS,PASSIVES} from '../data/hunt-kit.js';
import {GEAR,GEAR_SLOTS} from '../data/gear.js';
import {SUPPLIES,enhancementBonus} from '../game/moka-armory.js';
import {TEMP} from '../config/balance.temp.js';

const icon=shape=>'<svg aria-hidden="true" viewBox="0 0 32 32" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">'+shape+'</svg>';
const emblem={
 codex:icon('<path d="M16 9Q10 4 3 6L2 25Q8 23 16 27Q24 23 30 25L29 6Q22 4 16 9V27M7 12L12 13M7 16L12 17M20 13L25 12M20 17L25 16"/>'),
 achieve:icon('<path d="M8 5H24Q24 19 16 20Q8 19 8 5ZM8 8H3Q3 16 11 16M24 8H29Q29 16 21 16M16 20V25M10 28H22L20 25H12Z"/><path fill="currentColor" d="M16 8L17 11L20 12L17 13L16 16L15 13L12 12L15 11Z"/>'),
 gear:icon('<path d="M12 8V5Q16 2 20 5V8M7 8H25L28 26H4ZM6 14L14 17M26 14L18 17M14 15H18V20H14Z"/>'),
 growth:icon('<path d="M16 24Q6 17 16 4Q26 17 16 24ZM16 24Q3 25 3 12L10 15M16 24Q29 25 29 12L22 15M5 26Q16 30 27 26"/>'),
 lock:icon('<rect x="8" y="14" width="16" height="13" rx="3"/><path d="M11 14V10a5 5 0 0 1 10 0V14M16 19V22"/>'),
 paw:icon('<g fill="currentColor" stroke="none"><ellipse cx="5" cy="14" rx="3" ry="4"/><ellipse cx="12" cy="8" rx="3" ry="4"/><ellipse cx="20" cy="8" rx="3" ry="4"/><ellipse cx="27" cy="14" rx="3" ry="4"/><path d="M6 24Q7 21 12 16Q16 12 20 16Q25 21 26 24Q26 29 20 28Q16 26 12 28Q6 29 6 24"/></g>')
};
const face=id=>id==='neo'?'neo_cat':id;
const photo=(id,dir='badges')=>'<img alt="" draggable="false" src="assets/illustrated/'+dir+'/'+face(id)+'.webp">';
const menu=(id,name)=>btn({action:'hunt.menu',args:{menu:id},label:emblem[id]+'<span>'+name+'</span>'});
const row=(name,val)=>'<dt>'+esc(name)+'</dt><dd>'+esc(val)+'</dd>';
const n=v=>v.toLocaleString('ko-KR');
function drawer(state,id,kind,p){
 const build=state.hunter.builds?.[id],career=TEMP.HUNT_CAREER;
 if(kind==='growth'){
  const bonus=enhancementBonus(state,id),levels=Math.min(p.level,career.statCap)-1;
  return `<h3>탐사 성장　Lv.${p.level}</h3><progress max="${p.xpNext}" value="${p.xp}" aria-label="지속 성장 경험치"></progress>
  <dl>${row('경험치',n(p.xp)+' / '+n(p.xpNext))}${row('누적 처치',n(state.hunter.kills))}${row('열린 단계',maxHuntDepth(state)+'단계')}${row('성장 보너스','체력 +'+levels*career.hpPerLevel+' · 피해 +'+ +(levels*career.damagePerLevel*100).toFixed(1)+'%p')}</dl>
  <p>탐사 성장은 사냥꾼이 공유해요. 체력과 피해 보너스는 Lv.${career.statCap}까지 올라요.</p>
  <h3>${hunterName(id)} · 공방 강화</h3>
  <dl>${row('최대 체력','+'+bonus.hp)}${row('피해','+'+ +(bonus.dmg*100).toFixed(1)+'%p')}${row('이동 속도','+'+ +(bonus.speed*100).toFixed(1)+'%p')}</dl>`;
 }
 const skills=id==='yeoni_pig'?'꽃잎 산탄총 · 꽃잎포':(build?.weapons??[{id:'bolt',level:1}]).map(w=>{
  const name=id==='seohanbi'&&w.id==='bolt'?'초승달 일섬':WEAPONS[w.id]?.name;
  return name+(w.evo?' ★':' Lv.'+w.level);
 }).join(' · ');
 return `<h3>${hunterName(id)} · 사냥 Lv.${build?.level||1}</h3><dl>${row('기술',skills)}
 ${row('보조',Object.entries(build?.passives||{}).map(([k,v])=>PASSIVES[k]?.name+' Lv.'+v).join(' · ')||'없음')}</dl>
 <h3>장착 중인 장비</h3><dl>${Object.entries(GEAR_SLOTS).map(([slot,name])=>{
  const item=GEAR[state.gear?.equipped?.[slot]];return row(name,item?item.name+' · '+item.desc:'비어 있음')
 }).join('')}</dl><h3>가져갈 물품</h3><dl>${Object.entries(SUPPLIES).map(([k,v])=>row(v.name,(state.armory?.supplies?.[k]||0)+'개')).join('')}</dl>`;
}
function stageNotes(state,id,depth){
 const turns=state.calendar?.turnsPerMonth||3,scale=depthScale(depth,monthScale(state.day,turns),calendarOf(state.day,turns).monthIdx);
 const boss=bossFor(depth,id,!!state.roster.seohanbi);
 const name=boss==='boss_hanbi'&&!state.roster.seohanbi?'검은 호랑이':ENEMIES[boss].name;
 const move=id==='neo'?'가까운 적은 내가 맡겠다. 넌 길을 골라라.':id==='seohanbi'?'가까이 온 적은 초승달 일섬으로 막겠어요.':'꽃잎포가 가득 차면 발사해 줘!';
 return `<h3>${depth}단계 · ${stageName(depth)}</h3><p class="moon-quote">${move}</p>
 <p class="trail-trial">${state.ledger.rewards['moonwalk:'+id+':'+depth]?'달빛 발자국 ✓ 이 단계에서 획득':'달빛 발자국 · 체력 70% 이상으로 보스 격파'}</p>
 ${practicePanel(state,id)}<dl>${row('보스',name)}${row('등장까지',stageDef(depth).prepMs/1000+'초')}${row('회복 수프',(state.armory?.supplies?.tonic||0)+'개')}${row('월정석','×'+scale.reward.toFixed(1))}</dl>
 <p>하루 한 번 · 행동력 1 · 보스를 쓰러뜨리면 클리어</p><p>${chaseInvite(state,id,depth)}</p>
 <details><summary>등장하는 적과 능력치</summary><p>체력 ×${scale.hp.toFixed(1)} · 피해 ×${scale.dmg.toFixed(1)}</p>
 <p>${stagePool(depth).map(([k])=>esc(ENEMIES[k].name)).join(' · ')}</p></details>`;
}
export function moonLodge(state,ui){
 const id=selectedHunter(state,ui.hunterId),stageMax=maxHuntDepth(state),p=hunterProgress(state.hunter.xp);
 const stage=Math.min(stageMax,Math.max(1,Number(ui.huntStage)||state.hunter.builds?.[id]?.stage||state.hunter.lastStage||1));
 const kind=ui.huntMenu||'title',home=kind==='title',depart=kind==='depart',check=huntCheck(state,id);
 const arrow=step=>btn({action:'hunt.stage',args:{depth:stage+step},disabled:stage+step<1||stage+step>stageMax,title:step>0?'다음 단계':'이전 단계',label:step>0?'›':'‹'});
 const lineup=HUNT_CAST.map(k=>{
  const open=hunterUnlocked(state,k);
  return btn({action:'hunt.hunter',args:open?{id:k}:{},title:open?hunterName(k):'잠긴 동료',pressed:open&&k===id,disabled:!open,cls:open?'':'hunter-locked',label:open?photo(k):emblem.lock});
 }).join('');
 const action=depart?btn({action:'hunt.depart',args:{depth:stage},cls:'primary',label:ui.huntLoading?'사냥터로 가는 중…':stage+'단계로 출발',disabled:!check.ok||ui.huntLoading})
 :home?btn({action:'hunt.menu',args:{menu:'depart'},cls:'primary',label:emblem.paw+'사냥 출발 <small>행동력 1</small>'})
 :btn({action:'sheet.open',args:{sheet:'armory'},cls:'primary',label:'윤달의 무기 공방으로'});
 const title=home?'사냥 준비':depart?'출발 확인':kind==='gear'?'장비와 물품':'성장 기록';
 return `<div class="moon-lodge" data-screen="${kind}">
 <header>${btn({action:'sheet.close',label:'‹ <span class="hh-logo">달빛 사냥터</span>',title:'달빛 사냥터 나가기',cls:'moon-leave'})}
 <nav>${menu('codex','도감')}${menu('achieve','업적')}</nav></header>
 <div class="moon-hero">${photo(id,'portraits')}</div>
 <nav class="hunter-select" aria-label="사냥꾼 선택">${lineup}</nav>
 <section class="moon-panel">
 <div class="moon-crown">${home?emblem.growth:btn({action:'hunt.menu',args:{menu:'title'},cls:'hh-back',title:'사냥 준비로',label:'‹'})}<strong>${title}</strong>${emblem.growth}</div>
 ${home?`<div class="moon-window"><span>${stageName(stage)}</span></div>
 <div class="moon-step">${arrow(-1)}<b aria-live="polite">${stage}단계</b>${arrow(1)}</div>
 ${stageMax>1?`<input id="hunt-stage" type="range" min="1" max="${stageMax}" value="${stage}" aria-label="사냥 단계">`:''}
 <div class="moon-name">${photo(id)}<b>${hunterName(id)}</b><span>Lv.${p.level}</span></div>
 <div class="moon-tools">${menu('gear','장비')}${menu('growth','성장')}</div>`
 :`<div class="moon-page" data-key="${kind}">${depart?stageNotes(state,id,stage):drawer(state,id,kind,p)}</div>`}
 ${depart&&!check.ok?'<p class="moon-lock" role="status">'+esc(check.reasons.join(' · '))+'</p>':''}
 <div class="hh-menu">${action}</div></section></div>`;
}
