import {seals,supplies} from '../game/route-gifts.js';
import {charmDay,charmToday} from '../game/fortune-charm.js';
import {residentPost} from './resident-post.js';
import {routeAccess} from '../rpg/access.js';
import {outingBook} from './outing-book.js';
import {defenseOpen,defenseHint} from '../game/interference.js';
// 원정에서 찾아온 준비 시간에만 노출한다. 실제 이동과 대화 권한은 기존 명령이 판단한다.
import {cellToPx,prepSpots} from '../render/cafe-view.js';
import {SPOTS} from '../data/layout.js';
import {bondName,bondOpen,placeLock} from '../game/unlocks.js';
import {assetIcon} from './asset-html.js';
import {btn,esc} from './dom.js';
import {expeditionLink,expeditionVisit} from './expedition-link.js';
const story=expeditionVisit(globalThis.location?.search)?await import('../rpg/homecoming.js'):null;

const board=story?await import('../rpg/requests.js'):null;
const album=story?await import('../rpg/keepsakes.js'):null;
const albumUI=story?await import('../rpg/album-view.js'):null;
const honors=story?await import('../rpg/achievements.js'):null;
export function memoryBook(state,tab='album'){
 if(!album)return '';
 const career=honors.albumCareer(state,board.cafeCareer(globalThis.localStorage));
 const book=album.keepsakes(state,career);
 const link=(key,label,cls,disabled)=>btn({action:'sheet.open',args:{sheet:'memories',tab:key},label,cls,disabled});
 return albumUI.albumView(state,career,book,tab,link)+btn({action:'sheet.open',args:{sheet:'manage'},label:'카페 수첩으로'});
}
export function requestCard(state){
 if(!defenseOpen(state))return '<p>'+(state.stats.shiftsCompleted?defenseHint:'오늘은 첫 손님을 맞아 보세요. 영업을 마치면 영냥이의 이야기가 이어져요.')+'</p>';
 const q=board?.cafeBoard(state,globalThis.localStorage);
 if(board&&!q){
  const {paid,total,gold}=board.requestProgress(state);
  if(paid===total)return '<article class="commission"><header><b>주민 의뢰 모두 완료</b><span>'+paid+' / '+total+'</span></header>'+
   '<p>누적 사례금 '+board.money(gold)+'</p><p><b>루나</b>　연이 언니, 우리 다 해냈어! 오늘은 창가에 나란히 앉아서 빵 나눠 먹자.</p></article>';
 }
 if(!q)return '<p>카페 입구에서 지난 의뢰와 전투 지도를 살펴볼 수 있어요.</p>';
 if(q.lock)return '<p>다음 의뢰 · '+q.lock+'</p>';
 const url='lab.html?dev=1&amp;stage='+(q.resume?q.id:'world&amp;at='+q.id+'&amp;open=prep');
 const reward=q.paid?'수령 완료':q.attached?'첫 승리 +'+board.money(q.gold):'기존 전투 이어하기';
 return `<article class="commission resident-quest">
   <div class="sender">${board.portrait(q.face)}<div><b>의뢰 ${String(q.number).padStart(2,'0')}　·　${q.client}</b><h3>${q.title}</h3></div></div>
   <p class="request-speech">${q.reason}</p>
   <div class="terms"><b>${q.goal}</b><span>${reward}</span></div>
   <a href="${url}">${q.resume?'전투 이어하기':'의뢰 준비하기'} 〉</a></article>`;
}
function fortuneLink(state){
 if(!state.ledger.story['ev:fortune'])return '';
 const charm=charmToday(state,charmDay());
 return btn({action:'sheet.open',args:{sheet:'fortune'},cls:'read-charm',
  label:charm?'오늘 새 출전 · '+charm.label+' 〉':'운세 수첩에서 출전 부적 고르기 〉'});
}
function giftShelf(s){
 const {stock,total,boxes}=supplies(s);
 const names=stock.map((n,i)=>n?seals[i]+' × '+n:'').filter(Boolean).join(' · ');
 return '<article class="commission"><header><b>상인회 보급품</b><span>상자 '+boxes+'개</span></header>'+
 '<p>첫 승리마다 기념품과 보급 상자를 하나씩 받아요. 영업을 시작할 때 상자 하나를 열면 그날 메뉴 매출 보너스가 15%p, 손님이 기다리는 시간이 기본의 25%만큼 늘어요.</p>'+
 (total?'<p>'+names+'</p><p>기념품을 팔아도 보급 상자는 그대로 남아요.</p>'+btn({action:'expedition.sell',label:'기념품 모두 팔기 · +'+board.money(total)}):'')+'</article>';
}
export function requestBook(state){
 if(!defenseOpen(state))return requestCard(state);
 const score=album?.keepsakes(state,board.cafeCareer(globalThis.localStorage)).stars;
 const stars=score?.count?route('원정 별 '+score.count+' / '+score.total+' · 기록과 재도전','title','log'):'';
 return '<div class="request-book">'+requestCard(state)+stars+fortuneLink(state)+residentPost(state,board)+giftShelf(state)+'<p>첫 승리 후 카페로 돌아오면 금고에 사례금이 들어와요. 의뢰는 쉬어 가도 좋아요.</p>'+
 '<p>날쌘 적은 조준, 방패병과 짐꾼은 강타에 약해요. 일반 공격에는 회심 기회가 있어요.</p>'+
 '<details class="bounty"><summary>상인회 특별 의뢰와 사례금</summary>'+
 board.specialRequests().map(q=>'<p><span>'+q.title+'</span><b>'+(state.ledger.rewards[board.receiptKey(q.id)]?'수령 완료':board.money(q.gold))+'</b></p>').join('')+'</details>'+
 (routeAccess(state).open?expeditionLink():'')+btn({action:'activities.defense',label:'거점 방어전 · 실시간 배치'})+'</div>';
}
function pin(v,spot,action,args,label,door=false){
 const {x,y}=cellToPx(v,spot.x,spot.y);
 const width=door?84:44,left=Math.round(x-width/2);
 const top=Math.min(v.h-44,Math.round(y-(door?29:Math.max(34,v.tile*1.55))));
 if(left<0||left+width>v.w||top<0||y>v.h+4)return '';
 return `<button type="button" class="hit visit-pin${door?' visit-entrance':''}" data-action="${action}" ${args} aria-label="${esc(label)}" style="left:${left}px;top:${top}px;width:${width}px;height:44px"><span aria-hidden="true">${door?'외출  〉':'···'}</span></button>`;
}
export function visitSpots(state,v){
 const door=SPOTS.entrance;
 let html=pin(v,{x:door.x+.5,y:door.y+.5},'sheet.open','data-sheet="visit-door"','카페 입구 · 외출과 원정',true);
 // 증축하거나 줌을 줄였을 때 배우끼리 작은 터치 영역을 공유하지 않게 한다.
 const spots=prepSpots(state);
 const centers=[];
 for(const [id,actor] of Object.entries(spots)){
  const pos={...actor};
  for(const p of centers){
   if(Math.abs(p.y-pos.y)*v.tile<44&&Math.abs(p.x-pos.x)*v.tile<44)pos.x=p.x+Math.sign(pos.x-p.x||1)*44/v.tile;
  }
  if(Math.abs(pos.x-actor.x)*v.tile>17)continue;
  centers.push(pos);
  if(id==='yeoni'){
   html+=pin(v,pos,'sheet.open','data-sheet="quests"','연이 · 오늘의 부탁 노트');
  }else if(id==='neo'){
   html+=pin(v,pos,'sheet.open','data-sheet="visit-neo"','네오와 영냥이 · 사냥과 전투 준비');
  }else if(bondOpen(state,id)){
   html+=pin(v,pos,'world.companion',`data-id="${id}"`,bondName(state,id)+' · 대화와 인연');
  }
 }
 return html;
}
const route=(name,stage,open)=>`<a href="lab.html?dev=1&amp;stage=${stage}&amp;open=${open}">${name}<span aria-hidden="true">〉</span></a>`;
function walk(s,id,label,desc){
 const lock=placeLock(s,id);
 return btn({action:'visit.walk',args:{id},disabled:!!lock,title:lock||label,
  label:`<b>${label}</b><small>${esc(lock||desc)}</small>`});
}
export function doorstep(s,neo){
 const {trail,destination,memory}=story?.doorStory(s)||{};
 const hunt=walk(s,'hunt','영냥이와 사냥','실시간 사냥 · 하루 한 번, 행동력 1');
 const ready=defenseOpen(s);
 const access=routeAccess(s),canGo=access.open||ready&&board?.cafeBoard(s,globalThis.localStorage)?.resume;
 const intro=!neo&&!ready?'오늘은 어디로 나갈까? 마을을 둘러보고 돌아와서 같이 문 열자.':neo?'사냥은 내게 맡겨라. 네가 자매들과 가게를 보는 동안 월정석을 모아 오겠다.':'상인들이 문틈에 의뢰를 두고 갔어. 오늘은 가게만 봐도 돼!';
 return `<div class="visit-book">
  ${neo?'':'<div class="outing-view"><b>꽃등 평원</b><span>'+(canGo?'원정길이 열렸어요':access.hint)+'</span></div>'}
  ${neo?btn({action:'sheet.open',args:{sheet:'tea'},label:'인간 모습의 네오와 티타임'}):''}
  <p>${assetIcon('portraits/'+(neo?'neo_cat':'yeoni'))}<span><b>${neo?'영냥이':'연이'}</b>${intro}</span></p>
  ${neo?hunt:outingBook(s)}
  ${memory?'<p>'+memory+'</p>':''}
  ${canGo&&trail?'<a class="expedition-link" href="lab.html?dev=1&amp;stage=world&amp;at='+destination+'">'+trail+' 〉</a>':''}
  ${ready?btn({action:'sheet.open',args:{sheet:'requests'},label:'주민 방어 의뢰와 사례금'}):'<p>마을 의뢰 · '+defenseHint+'</p>'}
  ${ready?btn({action:"activities.defense",label:"거점 방어전"}):""}
  ${btn({action:"activities.performance",label:"달빛 공연"})}
  ${canGo?expeditionLink():""}
  <nav aria-label="원정 수첩" ${canGo?'':'hidden'}>
   ${route('원정 일지','title','log')}${route('야영지 인연','world','camp')}
   ${route('원정 공방','world','forge')}${route('오늘의 축복','world','lookout')}
  </nav>
  <h3>재성의 섬</h3>
  ${neo?btn({action:'world.companion',args:{id:'neo'},label:'네오와 대화 · 인연'}):''}
  ${neo?'':hunt}
  ${walk(s,'farm','강가의 농장','사계절 산책 · 간식 공방 · 원정 도시락')}
  ${walk(s,'gear','윤달의 무기 공방','사냥꾼 장비와 기술을 살펴봐요')}
  ${btn({action:'sheet.open',args:{sheet:'fortune'},disabled:!s.ledger.story['ev:fortune'],title:s.ledger.story['ev:fortune']?'연이의 운세 수첩':'두 번째 영업을 마친 뒤 수첩 이야기를 확인하세요',label:s.ledger.story['ev:fortune']?'연이의 운세 수첩':'운세 수첩 · 두 번째 영업 후'})}
  ${btn({action:'sheet.open',args:{sheet:'town'},label:'섬 지도 펼치기'})}
 </div>`;
}
