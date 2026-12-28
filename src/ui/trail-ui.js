import {trailDef,trailOffer,trailClaimed,trailPrize,retryGuard,TRAIL_WARNING_MS} from '../game/hunt-trails.js';
import {btn,esc} from './dom.js';
import {assetIcon} from './asset-html.js';
import {hunterPortrait} from '../game/hunt-cast.js';
export function trailButton(h){return trailOffer(h)?btn({action:'sheet.open',args:{sheet:'trail'},label:'갈림길 선택',cls:'trail-open'}):'';}
export function trailSheet(state){
 const h=state.hunt;
 if(!h)return '';
 const d=trailDef(h.depth),done=trailClaimed(state);
 const heal=Math.min(Math.ceil(h.maxHp*.18),Math.ceil(h.maxHp)-Math.ceil(h.hp));
 const portrait=h.hunterId==='seohanbi'?'seohanbi':hunterPortrait(h.hunterId);
 const line=h.hunterId==='yeoni_pig'?'저 너머에 별 다섯짜리 보물이 있을까?':
  h.hunterId==='seohanbi'?'어느 길로 가든 곁에 있을게요.':'꽃길이 갈라진다. 서두를 필요는 없다.';
 const choice=(choice,label)=>btn({action:'hunt.trail',args:{choice},label,disabled:!trailOffer(h)});
 const reward=done?'첫 격파 보상은 이미 받았어요.':
  '이 길에서 첫 보스 격파 시 월정석 '+trailPrize(h.depth)+'개';
 const guard=h.gear?.practice?'받는 피해 −'+h.gear.practice*3.5+'%':'';
 const help=retryGuard(state,h.hunterId,h.depth);
 const retry=help?(guard?'재도전 추가 −':'재도전 시 받는 피해 −')+Math.round(help*100)+'%':'';
 const shield=[guard,retry].filter(Boolean).join(' · ');
 const recovery=heal?'HP '+Math.ceil(h.hp)+' → '+(Math.ceil(h.hp)+heal)+' / '+Math.ceil(h.maxHp):'체력이 가득 차 있어요.';
 return `<div class="hunt-fork">
  <h2>${esc(d.name)}${btn({action:'sheet.close',label:'✕',title:'닫기',cls:'close'})}</h2>
  <div class="fork-voice">${assetIcon('badges/'+portrait)}<span><b>${h.depth}단계 · 한 번만 선택</b>${line}</span></div>
  <div class="kfp-recipes fork-ways"><article>
  <h3>${assetIcon('skills/heal')}꽃그늘</h3><strong>${recovery}</strong>
  <p>${shield||'최대 체력의 18%까지 회복해요.'}</p>
  ${choice('rest','잠깐 쉬어 가기'+(heal?' · HP +'+heal:''))}</article>
  <article><h3>${assetIcon('skills/crescent')}깊은 달빛</h3><strong>공격 피해 +20% · 적 밀도 +22%</strong>
  <p>${reward}</p>${choice('challenge','깊은 길로 가기')}</article></div>
  <div class="fork-caption">선택 중 일시정지 · 효과는 이번 단계에만 적용돼요.</div>
  ${h.depth>1?'<div class="fork-tip">'+esc(d.hint)+' · 위험 표시는 '+TRAIL_WARNING_MS/1000+'초 뒤 작동해요.</div>':''}
 </div>`;
}
