// 원정에서 찾아온 준비 시간에만 노출한다. 실제 이동과 대화 권한은 기존 명령이 판단한다.
import {cellToPx,prepSpots} from '../render/cafe-view.js';
import {SPOTS} from '../data/layout.js';
import {bondName,bondOpen,placeLock} from '../game/unlocks.js';
import {assetIcon} from './asset-html.js';
import {btn,esc} from './dom.js';
import {windowLetter,expeditionKey} from '../rpg/bookmark.js';
import {expeditionLink} from './expedition-link.js';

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
 const letter=windowLetter(globalThis.localStorage,s.meta);
 let wins={};
 try{wins=JSON.parse(localStorage.getItem(expeditionKey))?.career?.wins||{}}catch{}
 const destination=letter?.part==='journey'&&!wins.garden?'garden':wins.garden&&!wins.road02?'road02':null;
 const trail=destination==='garden'?'창가의 편지 · 꽃등 마을':destination==='road02'?'윤달과 휘어진 경첩':'';
 const intro=neo?'발자국이 둘이다. 사냥터로 갈지, 일지에 그려 둔 길로 갈지 골라라.':'다녀오면 우리 창가에 앉자. 거기서 달이 제일 잘 보여.';
 return `<div class="visit-book">
  <p>${assetIcon('portraits/'+(neo?'neo_cat':'yeoni'))}<span><b>${neo?'영냥이':'연이'}</b>${intro}</span></p>
  ${trail?'<a class="expedition-link" href="lab.html?dev=1&amp;stage=world&amp;at='+destination+'">'+trail+' 〉</a>':''}
  ${expeditionLink()}
  <nav aria-label="원정 수첩">
   ${route('원정 일지','title','log')}${route('야영지 인연','world','camp')}
   ${route('원정 공방','world','forge')}${route('오늘의 축복','world','lookout')}
  </nav>
  <h3>재성의 섬</h3>
  ${neo?btn({action:'world.companion',args:{id:'neo'},label:'네오와 대화 · 인연'}):''}
  ${walk(s,'hunt','영냥이와 사냥','처치 기록으로 원정 공격을 키워요')}
  ${walk(s,'farm','강가의 농장','수확한 작물로 원정 도시락을 열어요')}
  ${walk(s,'gear','윤달의 무기 공방','사냥꾼 장비와 기술을 살펴봐요')}
  ${btn({action:'sheet.open',args:{sheet:'fortune'},disabled:!s.ledger.story['ev:fortune'],title:s.ledger.story['ev:fortune']?'연이의 운세 수첩':'두 번째 영업을 마친 뒤 수첩 이야기를 확인하세요',label:s.ledger.story['ev:fortune']?'연이의 운세 수첩':'운세 수첩 · 두 번째 영업 후'})}
  ${btn({action:'sheet.open',args:{sheet:'town'},label:'섬 지도 펼치기'})}
 </div>`;
}
