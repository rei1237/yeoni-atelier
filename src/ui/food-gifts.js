import {TEMP} from '../config/balance.temp.js';
import {canYeoniCook,yeoniProgress} from '../game/yeoni-growth.js';
import {yeoniGrowthHtml} from './yeoni-growth.js';
import {MENUS} from '../data/menus.js';
import {BONDS} from '../data/bonds.js';
import {foodPreference} from '../data/food-preferences.js';
import {foodGiftRecipient} from '../game/food-gifts.js';
import {qualityOf} from '../data/cooking-quality.js';
import {assetIcon} from './asset-html.js';
import {btn,esc} from './dom.js';
export function foodGiftSheet(s,ui){const id=ui.giftRecipient;const recipient=foodGiftRecipient(s,id);const g=s.foodGifts||{items:[]},filter=ui.foodFilter||'all',items=g.items.filter(i=>filter==='all'||(MENUS[i.menuId].group==='drink'?'drink':'food')===filter).sort((a,b)=>recipient?foodPreference(id,b.menuId).gain-foodPreference(id,a.menuId).gain:0),done=s.ap.gifted[id];
 return `<section class="food-gifts"><h2>${recipient?esc(BONDS[id].name)+'에게 선물':'연이의 주방'}${btn({action:'sheet.close',cls:'close ghost',label:'✕',title:'닫기'})}</h2>${recipient?`<div class="gift-recipient">${assetIcon('badges/'+id)}<div><b>${esc(BONDS[id].name)}에게 마음 전하기</b><p>좋아하는 음식부터 보여 드려요.</p></div>${btn({action:'gift.back',label:'동료 변경'})}</div>`:''}<details class="gift-kitchen-info" ${recipient?'':'open'}><summary>연이의 요리 · 성장 · 특별 메뉴</summary><p>연이가 행동력 1과 재료를 써서 여분의 음료·요리를 만들어요. 완제품은 보관했다가 동료에게 선물할 수 있어요. 손님 주문과 픽업 선반은 별개예요.</p>${yeoniGrowthHtml(s)}${signatureMenus(s)}<p>현재 행동력 ${s.ap.left} · 완성할 때 경험치 +12</p></details><p class="gift-limit">${done?'이번 순 선물을 이미 전했어요.':'물건·음식 선물을 합쳐 동료마다 한 순에 한 번이에요.'}</p><nav class="food-filters">${[['all','전체'],['drink','음료'],['food','음식']].map(([key,label])=>btn({action:'gift.filter',args:{id:key},cls:filter===key?'on':'',label})).join('')}</nav><h3>선물 보관함 · ${g.items.length}/20</h3>${items.length?`<div class="gift-items">${items.map(item=>{const m=MENUS[item.menuId],t=recipient?foodPreference(id,m.id):{label:'여분 보관',gain:0,reason:'동료에게 전할 수 있어요'};return `<article class="card" data-key="${item.id}">${assetIcon('icons/'+m.id)}<div><b>${esc(m.name)}</b><p>1개 · ${qualityOf(item.quality).label} · ${t.label}</p><small>인연 +${t.gain} · ${esc(t.reason)}</small>${recipient?btn({action:'gift.confirm',args:{id,item:item.id},disabled:!!done,label:done?'이번 순 선물 완료':'이 음식 선물하기'}):btn({action:'sheet.open',args:{sheet:'companions'},label:'선물할 동료 고르기'})}</div></article>`;}).join('')}</div>`:'<p class="gift-empty">아직 보관한 음식이 없어요. 아래에서 선물용으로 만들어 보세요.</p>'}
 ${g.job?`<section class="card"><h3>${g.job.maker==='yeoni'?'연이가':'루나 언니가'} ${esc(MENUS[g.job.menuId].name)} 만드는 중</h3><progress max="${g.job.durationMs}" value="${g.job.progressMs}"></progress><p>${Math.ceil((g.job.durationMs-g.job.progressMs)/1000)}초 남음</p>${btn({action:'gift.watch',label:'조리 장면 보기'})}${btn({action:'gift.cancelConfirm',args:{id:g.job.id},label:'조리 취소 · 재료 돌려받기'})}</section>`:''}
 <details class="gift-recipes" ${g.items.length?'':'open'}><summary>여분의 음료·요리 만들기</summary><p>완성 품질은 보존해요. 취향 상승은 보통6 / 좋아함10 / 특히 좋아함14이며 품질 추가 보너스는 없어요.</p><div class="gift-menu-list">${Object.values(MENUS).filter(m=>canYeoniCook(s,m)&&(filter==='all'||(m.group==='drink'?'drink':'food')===filter)).map(m=>{const t=recipient?foodPreference(id,m.id):{label:'연이 직접 조리',gain:0};return btn({action:'gift.prepare',args:{menu:m.id},disabled:s.mode!=='prep'||s.ap.left<1||!!g.job||g.items.length>=20,label:`${assetIcon('icons/'+m.id)}<span><b>${esc(m.name)}</b><small>${t.label} · 행동력 1 · 기본 ${TEMP.GIFT_COOK_MS/1000}초 완성</small></span>`});}).join('')}</div></details></section>`;}

export function signatureAction(s,m){
 const cooked=s.yeoniGrowth?.recipes?.[m.id]>0;
 if(s.learned[m.id])return '<small>카페 메뉴 등록 완료</small>';
 if(yeoniProgress(s).level<m.yeoniLevel)return '<small>연이 Lv.'+m.yeoniLevel+'에 해금</small>';
 const blocked=s.mode!=='prep'?'영업 준비 중에 가능':cooked?'':s.foodGifts?.job?'조리 중':s.ap.left<1?'행동력 부족':s.foodGifts?.items.length>=20?'보관함 가득 참':'';
 return btn({action:cooked?'yeoni.register':'gift.prepare',args:{menu:m.id},disabled:!!blocked,cls:'primary',label:blocked||(cooked?'카페 메뉴로 등록':'직접 만들기 · 행동력 1')});
}
function signatureMenus(s){return `<section class="signature-menus"><h3>연이의 특별 메뉴</h3><p>레벨에 맞는 요리를 직접 완성한 뒤 카페에 등록해요. 등록 후 손님 주문으로 만들 수 있어요.</p>${Object.values(MENUS).filter(m=>m.yeoniLevel).map(m=>{return `<article class="signature-menu">${assetIcon('icons/'+m.id)}<div><b>${esc(m.name)}</b><p>Lv.${m.yeoniLevel} · 기본 ${m.price}G · 판매마다 인기도 +${m.reputationBonus}</p>${signatureAction(s,m)}</div></article>`;}).join('')}</section>`;}
