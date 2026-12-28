import {CROPS,SEASONS,WEATHER,farmLevel} from '../data/farm.js';
import {farmAlbum,lessons,lessonPlan} from '../game/farm-album.js';
import {seasonOf} from '../game/garden-life.js';
import {assetIcon} from './asset-html.js';
import {btn} from './dom.js';

const tab=(index,label,cls='')=>btn({action:'farm.tab',args:{index},label,cls});
const picture=id=>'<img src="assets/illustrated/'+id+'.webp" alt="">';
const cropIcon=(id,stage=2)=>assetIcon('crops/'+id+'-'+stage);

// 첫 수확 전에는 현재 밭 상태에 맞춰 다음 행동 하나만 알려 준다.
export function growingTip(s,plot,weather){
 if(s.farm.harvests)return '';
 const done=plot&&plot.growth>=CROPS[plot.cropId].turns;
 const text=done?'다 자랐어요. 수확하면 도감에 첫 기록이 남아요.':
  !s.farm.energy?'영업을 마치면 농장 행동력이 다시 차요.':
  !plot?'씨앗을 골라 심어 보세요. 돌봄은 수확량도 늘려요.':
  plot.caredDay===s.day?'영업 마감 뒤에 자라요. 마감 후 수치를 확인하세요.':
  weather==='rain'?'비가 물을 줬어요. 오늘은 흙만 돌봐 주세요.':
  '물 주기와 돌보기 중 하나를 골라 마감 후 성장을 확인하세요.';
 return '<div class="farm-first-step"><span>'+text+'</span>'+tab(5,'재배 연습')+'</div>';
}

function sample(s,row){
 const {id,count,qty,best,sent,card}=row,c=CROPS[id],f=s.farm;
 const plot=f.plots.findIndex(p=>p?.cropId===id);
 const empty=f.plots.indexOf(null);
 const season=c.seasons.includes(seasonOf(s))||f.greenhouse;
 const hint=plot>=0?(plot+1)+'번 밭 보기':farmLevel(f)<c.level?'농장 Lv.'+c.level+'에 열려요':
  !season?c.seasons.map(k=>SEASONS[k]).join('·')+' 또는 온실':empty<0?'빈 밭이 필요해요':'씨앗 고르기';
 const allowed=plot>=0||season&&farmLevel(f)>=c.level&&empty>=0;
 const next=!count?btn({action:'farm.locate',args:{id,index:plot>=0?plot:empty},label:hint,disabled:!allowed}):
  !sent?tab(3,'축제 준비물 보기'):!card?tab(2,'간식 준비하기'):'<strong>도장 세 개 완성</strong>';
 const stamp=(ok,text)=>'<span class="'+(ok?'stamped':'')+'">'+(ok?'✓ ':'')+text+'</span>';
 return '<article class="crop-sample">'+cropIcon(id)+'<div><b>'+c.name+'</b><small>'+
  (count?'수확 '+count+'회 · 총 '+qty+'개 · 최고 '+best+'개':c.turns+'순 작물 · 첫 수확 전')+'</small></div>'+
  '<div class="crop-stamps">'+stamp(count,'수확')+stamp(sent,'기부')+stamp(card,'엽서')+'</div>'+next+'</article>';
}
function seasonPage(s,page){
 const {season,title,pair,stamps,festival,letter}=page;
 const mail=letter?'<details class="harvest-letter"><summary>'+letter[0]+' · '+letter[1]+'의 편지</summary><p>'+letter[2]+'</p></details>':
  '<div class="letter-clue">'+(stamps===6?tab(3,title+' 열기'):'도장 '+stamps+' / 6　·　'+(festival?'축제 완료':'축제 준비 중'))+'</div>';
 return '<section class="harvest-season"><h3>'+SEASONS[season]+' · '+title+'</h3><div>'+pair.map(row=>sample(s,row)).join('')+'</div>'+mail+'</section>';
}
export function albumPage(s){
 const {pages,recent,stamps,opened}=farmAlbum(s),season=seasonOf(s);
 const first=pages.findIndex(p=>recent?p.pair.some(row=>row.id===recent):p.season===season);
 return '<header class="album-cover">'+picture('objects/harvest_basket')+'<div><h3>수확 도감</h3><b>도장 '+stamps+' / 24　편지 '+opened+' / 4</b></div>'+tab(5,'재배 연습')+'</header>'+
  '<p>'+(recent?'<b>최근 수확 · '+CROPS[recent].name+'</b><br>':'')+'첫 수확, 축제 기부, 간식 엽서마다 도장을 받아요. 계절별 도장 6개를 모으고 축제를 열면 편지가 와요.</p>'+
  (opened===4?'<aside class="harvest-finale">'+picture('objects/fire_lantern')+'<div><b>수첩 맨 뒤의 발도장</b><p>네 편지의 모서리를 맞대니 고양이 발자국이 하나 됐다. 그 아래, 가는 글씨로 한 줄이 더 있다.</p><p>영냥이　내년 봄에도 돗자리 끝은 비워 둬라.</p></div></aside>':'')+
  '<div class="harvest-pages">'+[...pages.slice(first),...pages.slice(0,first)].map(page=>seasonPage(s,page)).join('')+'</div>';
}
const studyButton=(op,index,label,options={})=>btn({action:'farm.study',args:{op,index},label,...options});
function lessonBed(p,bed,index){
 const {mask,pct,qty,need,cropId,ready}=bed;
 const choice=(op,flag,name)=>studyButton(op,index,name,{pressed:!!(mask&flag),disabled:p.solved||!(mask&flag)&&!p.left[op],title:CROPS[cropId].name+' '+name});
 return '<article class="study-bed'+(ready?' ready':'')+'"><span class="study-plant" data-key="'+cropId+'-'+pct+'">'+cropIcon(cropId,pct===100?2:1)+'</span>'+
  '<div><b>'+CROPS[cropId].name+' · 목표 '+need+'개</b>'+
  '<small>마감 후 '+pct+'% · '+(pct===100?'수확 '+qty+'개':'성장 중')+'</small><progress value="'+pct+'" max="100" aria-label="'+CROPS[cropId].name+' 마감 후 성장률"></progress></div>'+
  '<div class="study-tools">'+(p.weather==='rain'?'<span>빗물로 충분</span>':choice('water',1,'물 주기'))+choice('tend',2,'돌보기')+'</div></article>';
}
export function lessonPage(s,ui){
 const study=ui.farmStudy||{},p=lessonPlan(study),cleared=study.cleared||[];
 const remaining=lessons.findIndex((_,i)=>!cleared.includes(i));
 const again=studyButton('round',p.round,'다시 풀기');
 const next=remaining<0?tab(0,'텃밭으로'):studyButton('round',remaining,SEASONS[lessons[remaining][0]]+' 문제 풀기');
 const feedback=p.solved?'<section role="status" class="study-clear"><b>'+(remaining<0?'사계절 주문 완성!':'모든 작물이 준비됐어요.')+'</b>'+again+next+'</section>':
  '<p class="study-help">모든 밭을 100%까지 키워 목표 수량을 맞춰 주세요. 다시 누르면 도구를 돌려받아요.</p>';
 return '<div class="study-rounds">'+lessons.map(([season],i)=>studyButton('round',i,SEASONS[season]+(cleared.includes(i)?' ✓':''),{pressed:i===p.round})).join('')+'</div>'+
  '<article class="life-note study-request">'+picture('portraits/luna')+'<div><b>'+p.title+' · '+WEATHER[p.weather].name+'</b><p>루나　'+p.line+'</p></div></article>'+
  '<div class="study-stock" role="status"><span>남은 도구</span><b>물 주기 '+p.left.water+'회</b><b>돌보기 '+p.left.tend+'회</b></div>'+
  '<div class="study-beds">'+p.beds.map((bed,i)=>lessonBed(p,bed,i)).join('')+'</div>'+feedback+
  '<div class="study-help"><b>재배 연습</b>　'+(p.weather==='rain'?'비가 와서 모든 밭에 물을 줬어요. ':
   p.weather==='sun'?'맑은 날엔 0.25순만큼 자라요. ':'건조하거나 서리가 내리면 돌보지 않은 밭은 0.1순만 자라요. ')+
   '물은 성장 +0.75순, 돌봄은 성장 +1순과 수확 +1개예요. 실제 행동력과 재료는 쓰지 않으며 연습 기록은 새로고침하면 초기화돼요.</div>'+tab(4,'수확 도감 보기');
}
