import {ASSETS, responsiveAssetPath} from '../render/assets.js';
import {btn,esc} from './dom.js';
import {worldRoute} from './world-travel.js';
import {WORLD_NAV} from './world-navigation-data.js';

const places={
 atelier:['backgrounds','atelier_lit','주문·조리·계산','카페 영업 수입'],
 moka:['guides','shop','재료 구매·메뉴 준비','식재료와 레시피'],
 expand:['guides','tutorial_expand','가구 구매·공간 확장','배치할 가구와 좌석'],
 luna:['guides','tutorial_shelter','동료와 휴식','스트레스 회복'],
 finance:['guides','finance','환전·장부 확인','월정석 환전금'],
 gear:['guides','armory','사냥 장비 강화·공방 부탁','강화 효과와 부탁 보상'],
 hunt:['guides','hunt','단계 사냥·도감 수집','사냥 재료와 월정석'],
 farm:['backgrounds','farm','심기·돌보기·수확','수확한 작물'],
};
export function placeArt(id){const [group,key]=places[id];return responsiveAssetPath(ASSETS[group][key].path);}
export function routeGlow(from,to){
 if(!to||from===to)return '';
 const path=worldRoute(WORLD_NAV,from,to);
 if(!path)return '';
 return '<svg class="island-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="'+path.map(p=>p.x+','+p.y).join(' ')+'"/></svg>';
}
export function postcard(place,{lock,here,event,travel=false}){
 const [, ,activity,reward]=places[place.id];
 const name=lock?'아직 닫힌 장소':place.name;
 const status=lock?'잠김':travel?'이동 중':here?'현재 위치':event?'첫 방문 이야기':'방문 가능';
 const actions=travel?btn({action:'world.travel.skip',label:'바로 도착'})+btn({action:'world.travel.cancel',label:'이동 취소'}):
 btn({action:'world.enter',args:{id:place.id},cls:'primary world-card-action',disabled:!!lock,label:lock?'아직 갈 수 없어요':here?'다시 들어가기':'이곳으로 가기'});
 return `<div class="island-postcard-wrap ${travel?'world-travel-tools travel-postcard':'world-card-overlay'}">${travel?'':'<button class="world-card-shade" aria-label="카드 닫기" data-action="world.card.close"></button>'}
 <section class="island-postcard" role="dialog" aria-modal="true" aria-labelledby="island-place-name" data-key="place-${place.id}-${travel}">
 ${travel?'':'<button class="world-card-close" aria-label="장소 카드 닫기" data-action="world.card.close">×</button>'}
 <div class="island-picture">${lock?'':`<img src="${esc(placeArt(place.id))}" alt="${esc(place.name)}" decoding="async">`}</div>
 <div class="island-caption"><small>${status}</small><h2 id="island-place-name">${esc(name)}</h2><p>${esc(lock||place.desc)}</p>
 ${travel||lock?'':`<dl><dt>활동</dt><dd>${activity}</dd><dt>얻는 것</dt><dd>${reward}</dd></dl>`}
 <div class="island-actions">${actions}</div></div></section></div>`;
}
