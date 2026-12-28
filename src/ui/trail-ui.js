import {trailDef,trailOffer,trailClaimed,trailPrize,retryGuard,TRAIL_WARNING_MS} from '../game/hunt-trails.js';
import {btn,esc} from './dom.js';
export function trailButton(h){return trailOffer(h)?btn({action:'sheet.open',args:{sheet:'trail'},label:'갈림길 선택',cls:'trail-open'}):'';}
export function trailSheet(state){
 const h=state.hunt;
 if(!h)return '';
 const d=trailDef(h.depth),done=trailClaimed(state);
 const heal=Math.min(Math.ceil(h.maxHp*.18),Math.ceil(h.maxHp)-Math.ceil(h.hp));
 const line=h.hunterId==='yeoni_pig'?'연이　저쪽 길이 수상한데? 별 다섯짜리 보물이려나.':
  h.hunterId==='seohanbi'?'서한비　잠깐 쉬어 갈까요? 어디로 가든 곁에 있을게요.':'영냥이　꽃이 두 갈래로 피었다. 서두를 필요는 없다.';
 const choice=(choice,label)=>btn({action:'hunt.trail',args:{choice},label,disabled:!trailOffer(h)});
 const reward=done?'이 사냥꾼은 이 단계의 추가 월정석을 이미 받았어요.':
  '이 사냥꾼이 이 단계의 깊은 길에서 처음 보스를 쓰러뜨리면 월정석 '+trailPrize(h.depth)+'개를 더 얻어요.';
 const guard=h.gear?.practice?' 이번 단계에서 받는 피해가 '+h.gear.practice*3.5+'% 줄어요.':'';
 const help=retryGuard(state,h.hunterId,h.depth);
 const retry=help?' 재도전하는 영냥이는 이번 단계에서 받는 피해가 '+Math.round(help*100)+'% 더 줄어요.':'';
 return `<h2>${esc(d.name)}${btn({action:'sheet.close',label:'✕',title:'닫기',cls:'close'})}</h2><p>${line}</p>
  <p>고르는 동안 사냥은 멈춰요. 이번 단계에 한 번만 선택해요.</p>
  <div class="kfp-recipes"><article class="card"><h3>꽃그늘에서 숨 돌리기</h3>
  <p>${heal?'최대 체력의 18%까지 회복해요.':'지금은 체력이 가득 차 있어요.'}${guard}${retry}</p>
  ${choice('rest','잠깐 쉬어 가기'+(heal?' · HP +'+heal:''))}</article>
  <article class="card"><h3>빛을 따라 깊은 길로</h3><p>이번 단계 공격 피해 +20% · 적 밀도 +22%</p>
  <small>${reward}</small>${choice('challenge','깊은 길로 가기')}</article></div>
  ${h.depth>1?'<p>'+esc(d.hint)+' · 위험 표시는 '+TRAIL_WARNING_MS/1000+'초 뒤 작동해요.</p>':''}`;
}
