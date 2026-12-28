import {btn} from './dom.js';
import {albumPage,lessonPage} from './farm-album.js';
import {CROPS,SEASONS,WEATHER,farmLevel} from '../data/farm.js';
import {INGREDIENTS} from '../data/menus.js';
import {keepsakes,festivalReady,donated,finds,trails,gestures,treats,ornaments,ornamentNames,needed,seasonOf,journal,foundCount,special,hasHarvest,todayTrail,forecastTomorrow} from '../game/garden-life.js';

const image=path=>'<img alt="" src="assets/illustrated/'+path+'.webp">';
const object=id=>image('objects/'+id);
export function seasonPlan(s){
 const season=seasonOf(s),span=(s.calendar?.turnsPerMonth||3)*3;
 const left=span-(s.day-1)%span;
 const walked=trails.filter((_,i)=>journal(s).found?.[season+'-'+i]).length;
 const crops=keepsakes[season].slice(1,3);
 return {season,left,walked,crops,ready:festivalReady(s,season)&&!s.ledger.rewards['festival:'+season]};
}
export function gardenTabs(s,ui){
 const {walked,ready}=seasonPlan(s);
 return '<nav class="life-tabs" aria-label="농장 생활">'+['텃밭','산책 '+walked+'/3','간식 공방',ready?'축제 열기':'사계절 수첩','수확 도감'].map((label,index)=>
  btn({action:'farm.tab',args:{index},pressed:(ui.farmTab===5?4:ui.farmTab||0)===index,label})).join('')+'</nav>';
}
export const decoration=s=>journal(s).ornament!=null?'<span class="garden-art">'+object(ornaments[journal(s).ornament])+'</span>':'';
function stroll(s,ui){
 const season=seasonOf(s),i=ui.trail||0,row=finds[season][i],walked=todayTrail(s,i);
 return '<div class="life-land trail-'+i+' '+season+'">'+decoration(s)+'<strong>'+SEASONS[season]+' 산책길</strong><small>다음 순은 '+WEATHER[forecastTomorrow(s)].name+'</small>'+
  '<div>'+trails.map((label,index)=>btn({action:'farm.trail',args:{index},pressed:i===index,label:label+(todayTrail(s,index)?' ✓':'')})).join('')+'</div></div>'+
  '<article class="life-note">'+(walked?object(row[1]):image('portraits/yeoni_pig'))+'<div><b>'+(walked?row[0]:'연이')+'</b><p>'+(walked?row[4]:row[3])+'</p></div></article>'+
  (walked?'<p role="status">'+(walked.rest?'쉬어 가며 농장 행동력 1을 회복했어요. ':'')+'수첩에 남긴 풍경 '+foundCount(s)+' / 12</p>'+btn({action:'farm.tab',args:{index:3},label:'수첩에서 정원 꾸미기'}):
  '<div class="life-choices">'+gestures.map((label,index)=>btn({action:'farm.walk',args:{index:i,gesture:index,day:s.day},label})).join('')+'</div>')+
  '<p class="small">시간 제한과 행동력 소모 없이 길마다 한 번씩 살펴보세요. 행동력이 모자라면 한 순에 한 번 1을 회복해요.</p>';
}
function picnic(s){
 const id=special(s),cards=journal(s).cards||{};
 return '<article class="life-note">'+image('portraits/luna_sis')+'<div><b>토끼 자매의 간식 공방</b><p>'+(id?'루나　'+treats[id][2]:'재료만 골라 주세요. 루나랑 첫 손님 몫을 준비할게요.')+'</p></div></article>'+
  '<p>'+(id?treats[id][0]+' 준비 완료 · 첫 주문을 전달하면 손님 엽서와 농장 경험치 10을 받아요.':'직접 수확해 본 작물로 한 순에 한 가지를 준비해요. 주방 재료 2개를 써요.')+'</p>'+
  '<div class="life-grid">'+Object.entries(treats).map(([key,[name,art]])=>{
   const c=CROPS[key],amount=s.stock[c.ingredient]||0,known=hasHarvest(s,key);
   return '<article>'+image('pantry/'+art)+'<div><b>'+name+'</b><small>'+INGREDIENTS[c.ingredient].name+' '+amount+'개 보유</small></div>'+
    btn({action:'farm.bake',args:{id:key,day:s.day},disabled:!!id||!known||amount<2,label:id===key?'준비 완료':!known?c.name+' 첫 수확 필요':id?'다음 순에':amount<2?'재료 부족':'2개로 준비하기'})+
    (cards[key]?'<small>'+treats[key][3]+'</small>':'')+'</article>';
  }).join('')+'</div>';
}
function ingredientPlan(s,id){
 const crop=CROPS[id],have=s.stock[crop.ingredient]||0,known=hasHarvest(s,id);
 if(donated(s,id))return '<strong>✓ '+crop.name+' 준비 완료</strong>';
 if(known&&have>=3)return btn({action:'farm.donate',args:{day:s.day,id},
  label:crop.name+' · '+INGREDIENTS[crop.ingredient].name+' 3개 보내기 ('+have+'개 보유)'});
 const index=s.farm.plots.findIndex(p=>p?.cropId===id),empty=s.farm.plots.indexOf(null);
 const reason=index>=0?'':farmLevel(s.farm)<crop.level?'농장 Lv.'+crop.level+'에 열려요':
  !s.farm.greenhouse&&!crop.seasons.includes(seasonOf(s))?crop.seasons.map(k=>SEASONS[k]).join('·')+' 또는 온실에서 심어요':
  empty<0?'빈 밭이 필요해요':'';
 const hint=known?INGREDIENTS[crop.ingredient].name+' '+(3-have)+'개 부족':'첫 수확 필요';
 return '<small>'+crop.name+' · '+hint+'</small>'+(reason?'<b>'+reason+'</b>':
  btn({action:'farm.locate',args:{index:index>=0?index:empty,id},label:index>=0?(index+1)+'번 밭 보기':crop.name+' 씨앗 고르기'}));
}
function festival(s,season){
 const [title,a,b,who,question,answer]=keepsakes[season];
 if(s.ledger.rewards['festival:'+season])return '<aside><b>'+title+' · 추억</b><p>'+who+'　'+question+'</p><p>영냥이　'+answer+'</p></aside>';
 return '<aside><b>'+title+'</b>'+[a,b].map(id=>ingredientPlan(s,id)).join('')+btn({action:'farm.festival',args:{day:s.day,id:season},disabled:!festivalReady(s,season),label:'축제 열기 · 농장 경험치 +30'})+'</aside>';
}
function notebook(s){
 const book=journal(s),count=foundCount(s),current=seasonOf(s);
 return '<h3>정원 꾸미기 · 산책 기록 '+count+' / 12</h3><div class="life-decor">'+ornaments.map((key,index)=>
  btn({action:'farm.ornament',args:{index,day:s.day},pressed:book.ornament===index,disabled:count<needed[index],label:object(key)+ornamentNames[index]+(count<needed[index]?'<small>기록 '+needed[index]+'개</small>':'')})).join('')+'</div>'+
 '<p>계절마다 산책 기록 세 개와 두 작물을 모으면 축제를 열 수 있어요. 지난 계절의 준비물도 언제든 보낼 수 있어요.</p><div class="life-grid">'+Object.entries(finds).sort(([a],[b])=>Number(b===current)-Number(a===current)).map(([season,rows])=>'<section><h3>'+SEASONS[season]+(season===current?' · 이번 계절':'')+'</h3>'+rows.map(([name,art,,,text],i)=>'<div>'+(book.found?.[season+'-'+i]?object(art)+'<p><b>'+name+'</b><br>'+text+'</p>':'<small>'+trails[i]+' · 아직 안 가 본 길</small>')+'</div>').join('')+festival(s,season)+'</section>').join('')+'</div>'+
 '<p>손님 엽서 '+Object.keys(book.cards||{}).length+' / 8 · 간식 공방에 모아 두었어요.</p>';
}
export function gardenPage(s,ui){
 return '<section class="garden-life">'+[null,stroll,picnic,notebook,albumPage,lessonPage][ui.farmTab](s,ui)+'</section>';
}
