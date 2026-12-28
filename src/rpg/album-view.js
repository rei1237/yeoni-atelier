import {trialFor,trials,trialTitle,heroName,heroFace,trialState} from './companion-trials.js';
import {canDeploy} from './crew.js';
import {fieldLock} from './access.js';
import {honorsBook} from './achievements.js';
import {keepsakePages} from './keepsakes.js';

const image=(art,alt='')=>'<img loading="lazy" alt="'+alt+'" src="assets/illustrated/'+art+'.webp">';
const portrait=id=>image('portraits/'+heroFace(id));
const block=(title,text)=>'<div class="honor-intro"><strong>'+title+'</strong><p>'+text+'</p></div>';
const url=(id,what)=>'<a href="lab.html?dev=1&amp;stage=world&amp;at='+id+'&amp;open=prep">'+what+'　›</a>';
function medals(s,p,book){
 const score=honorsBook(s,p,book);
 return block('마을 업적　'+score.count+' / '+score.total,'한 분야의 네 도장을 모으면 작은 비밀이 생겨요.')+
  '<div class="medal-grid">'+score.pages.map(({name,art,goals,bonus,count,secret})=>
   '<section class="medal-group"><h3>'+image(art)+name+' <small>'+count+' / '+goals.length+'</small></h3>'+
   '<p>'+bonus+'</p>'+
   goals.map(g=>'<div class="medal-row '+(g.earned?'earned':'')+'"><i aria-hidden="true">'+(g.earned?'✦':'◇')+'</i><span><b>'+g.title+'</b><small>'+g.hint+'</small></span><em>'+(g.earned?'완료':g.value+' / '+g.total)+'</em></div>').join('')+
   (count===goals.length?'<details class="secret-leaf"><summary>✦　'+secret[0]+'</summary><p>'+secret[1]+'</p></details>':'')+
   '</section>').join('')+'</div>'+
  '<p class="honor-growth">원정대 성장 단계<br>'+score.growth+'</p>';
}
function trialsPage(s,p){
 const rows=trials.map(t=>{
  const joined=canDeploy(p,t.id),best=p.trials?.[t.id];
  const lock=fieldLock(s,p.wins,t.field),ready=joined&&!lock;
  const label=joined?heroName(t.id):'아직 만나지 않은 동료';
  const text=best?t.closing:!joined?'카페에서 만남 이야기를 마치고 합류하면 열려요.':lock||t.opening;
  return {order:best?2:ready?0:1,html:'<article class="trial-card"><header>'+(joined?portrait(t.id):'<i>?</i>')+
   '<div><small>'+label+(best?' · 최단 '+best+'턴':'')+'</small><h3>'+(joined?t.title:'봉인된 편지')+'</h3></div></header>'+
   '<p>'+text+'</p>'+(ready?'<b>'+t.goal+' · 생존 승리</b>'+url(t.field,trialTitle(t)):'<small>'+t.n+'전</small>')+'</article>'};
 });
 return block('인연 임무　'+rows.filter(x=>x.order===2).length+' / '+trials.length,
  '해당 동료를 데려가 임무를 이루고 그 동료가 살아서 승리하면 귀환 편지가 열려요. 지나온 전장에도 다시 도전할 수 있어요.')+
  '<div class="medal-grid">'+rows.sort((a,b)=>a.order-b.order).map(r=>r.html).join('')+'</div>';
}
export function albumView(s,p,book,tab,button){
 const tabs=[['album','마을 업적'],['trials','인연 임무'],['postcards','추억 엽서']];
 return '<div class="honor-book"><nav class="honor-tabs">'+tabs.map(([key,name])=>button(key,name,tab===key?'accent':'',key===tab)).join('')+'</nav>'+
  (tab==='postcards'?keepsakePages(book):tab==='trials'?trialsPage(s,p):medals(s,p,book))+'</div>';
}
export function trialInvitation(s,p){
 const t=trialFor(s.field);
 if(!t||!canDeploy(p,t.id)||s.prep?.practice)return '';
 const here=!!s.units[t.id];
 return '<div class="trial-note">'+portrait(t.id)+'<span><b>'+heroName(t.id)+' · '+t.title+(p.trials?.[t.id]?' ✓':'')+'</b><br>'+
  (here?t.goal+' · 생존 승리':'편성하면 인연 임무에 도전할 수 있어요.')+'</span></div>';
}
export function trialReport(s,brief=false){
 const state=trialState(s);
 if(!state)return '';
 const {t,acted,safe,earned}=state;
 return '<div class="trial-note">'+portrait(t.id)+'<span><b>'+heroName(t.id)+' · '+t.title+(earned?'　✓ 인연 임무 완료':'')+'</b><br>'+
  (earned?t.closing:(!safe?'생존 실패':acted?'목표 달성':t.goal)+' · 생존 승리'+(brief?'<br>'+t.opening:''))+'</span></div>';
}
