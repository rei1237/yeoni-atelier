import {defenseHint} from '../game/interference.js';
import {side} from './pointer.js';
import {missionStats,missionTime,deployment,scouting} from './scouting.js';
import {districts as regions,moonClass,routeSeal} from '../game/route-gifts.js';
import {routes} from './access.js';
import {objectiveTip} from './operation.js';
import {recruitView} from '../game/economy.js';
import {esc} from '../ui/dom.js';
import {availableHeroes,invitations,badgeId,jobOf,mobileLevel} from './crew.js';
import {sortieDefaults,chooseDifficulty,formationSnapshot,restoreFormation,rememberFormation,lastFormation,sameFormation} from './sortie-preferences.js';
import {secretArt} from './secret-art.js';
import {standby} from './standby.js';
import {guideCard,rememberGuide} from './guide.js';
import {scoreScene,scoreControls,cue} from '../audio/score.js';
import {readMark,destination,currentLetter,bread} from './bookmark.js';
import {SAVE_KEYS} from '../core/save.js';
import {drawRegion} from './region.js';
import {glyph} from './glyph.js';
import {access,lockFor,readCafe,savedRun} from './save4.js';
import {meals} from '../data/field-meals.js';
import {campaignOpen,data,make,save,key,sync,update,settings,pref,today} from './save4.js';
import {district,canVisit,nextBattle,chapterOf,routeNo,groundHint} from './road.js';
import {request,money,receiptKey,portrait} from './requests.js';
import {keepsakes} from './keepsakes.js';
import {vitality} from './vitals.js';
import {trialFor} from './companion-trials.js';
import {recommendSortie} from './sortie-recommendation.js';
import {albumView,trialInvitation} from './album-view.js';
import {advanceTea,teaPage} from './midnight-tea.js';
import {starCard,starBook} from './stars.js';
import {starIcons,starPanel} from './stars-view.js';
import {dateLabel} from '../game/calendar.js';
import {fmtTime,remainingShift} from '../game/state.js';
import {charmEffect} from '../game/fortune-charm.js';
import {lastWin,homeNote,routeNote,recollection} from './homecoming.js';
import {episode,fieldOrder} from './episodes.js';
import {fields,difficulties} from './fields.js';
import {actors,pos,units} from './board.js';
import {crafts,tracks,levels,threshold,benefits,forgeQuote,forgeSteps,equipment,blessings,loadout} from './career.js';
import {forgeRows,forgeConfirm,saveForge} from './forge-view.js';
import {pairs} from './bonds.js';
import {converse} from './camp.js';
import {loadAssetImages} from '../render/assets.js';
import {art} from './paint.js';
import {dailyCard} from '../game/fortune.js';
import {gestures} from './gestures.js';
import {gearIcons,openCompanions} from './companions.js';
import {openOathBook,deckLoot} from './oath-book.js';
const q=new URLSearchParams(location.search),root=document.getElementById('lab');
const groups=[['garden','farm','home','hill'],['river','marsh','mill','camp'],['hunt','mine','forge','lookout'],['keep','forest','ruins','eclipse']];
const sites={
 home:['연이의 아틀리에','카페 영업과 손님 지명, 공연과 방어 훈련으로 원정대를 키워요.'],
 farm:['달빛 농장','복숭아씨는 어디서 왔을까요? 농장에서는 수확한 작물로 원정 도시락을 열어요.'],
 mill:['수차 마을','맨 뒷줄에 분홍 리본이 묶여 있어요. 직접 선곡해 객석 끝까지 노래를 들려주세요.'],
 camp:['별빛 야영지','동료와 이야기를 나눠 인연을 쌓으세요. 나란히 서서 싸울 때 힘이 돼요.'],
 forge:['윤달의 공방','활동으로 모은 광석으로 동료 한 명의 장비를 강화해요.'],
 lookout:['바람 전망대','오늘의 타로를 읽고 원정대 전체를 위한 축복을 하나 골라요.'],
 forest:['검은 숲','실시간 사냥으로 월정석을 모아요. 비석 앞의 턴제 원정과 별개예요.'],
 ruins:['망각의 유적','카페 손님이 부탁을 남겼어요. 마을로 들어오는 길에 동료를 배치해 주세요.']
};
const zones=groups.flat(),region=id=>Math.floor(zones.indexOf(district(id))/4);
const name=id=>fields[id]?.[0]||sites[id][0];
const coords=[[43,50],[24,25],[74,28],[61,70],[25,30],[35,68],[58,47],[77,69],[21,58],[40,29],[56,66],[78,37],[25,69],[35,32],[61,55],[78,24]];
const img=(file,cls='')=>'<img alt="" class="'+cls+'" src="assets/'+file+'.webp">';
const form=k=>k==='yun'?'yun':badgeId(actors[k]?.[1]||k);
const memberName=k=>invitations[k]?.name||actors[k][0];
const guestLabel=()=>glyph('guide')+'동료';
const badge=k=>img('illustrated/portraits/'+form(k),'badge');
const skill=k=>img('illustrated/skills/'+k,'gem');
const guide=id=>'<img class="vista" alt="" src="art/routes/region'+region(id)+'.webp">';
const button=(op,label,cls='',disabled=false)=>'<button data-op="'+op+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
const deckButton=()=>button('deck',glyph('moon')+'서약 덱');
const visit=(id,label)=>'<a href="/?dev=1&visit='+id+'">'+label+' ›</a>';
const path=id=>'lab.html?dev=1&stage='+id;
const portraitTest=new Image();
portraitTest.onerror=()=>document.documentElement.classList.add('old-portrait');
portraitTest.src='assets/illustrated/expedition/yeoni_letter.webp';
const saved=localStorage.getItem(key+'.location');
const allowed=id=>(zones.includes(id)||fieldOrder.includes(id)&&canVisit(id,data.career.wins))&&access(region(id)).open;
let locationId=[q.get('at'),saved,nextBattle(data.career.wins),'garden'].find(allowed)||'garden',crew,slot=0,smith='neo',ret;
try{sync()}catch(e){alert(e.message)}
const active=savedRun();
const resume=active&&!active.result&&campaignOpen(active.field)?active.field:null;
let locked=false;
const cafe=localStorage.getItem(SAVE_KEYS.dev);
const cafeState=readCafe();
const home='/?dev=1&visit=home';
const letter=currentLetter(localStorage);
const bookmark=()=>{
 const m=readMark(localStorage);
 return m?.owner?letter||(['night','cafe'].includes(m.part)&&m.owner===cafeState?.meta?.createdAt?m:null):m;
};
const latest=lastWin(localStorage,data.career.wins);
const memoryAt=place=>latest?'<p class="journey-memory">'+recollection(latest,place)+'</p>':'';
const windowTrail=letter?.part==='journey'&&!data.career.wins.garden;
function summary(id){
 const q=request(id);
 const note=id==='garden'&&windowTrail?'빵 그림 위에 붙은 휴업 딱지를 떼자. ':'';
 return '<span class="resident-line">'+portrait(q.face)+'<span><b>'+q.client+'</b>'+note+q.reason+'</span></span>';
}
function payLine(s){
 const q=request(s.field);
 const paid=cafeState?.ledger?.rewards?.[receiptKey(s.field)];
 return paid?'이미 받은 사례금':s.prep.requestOwner?'귀환 시 +'+money(q.gold)+' · 보급 상자':'카페를 열고 의뢰를 받으면 사례금이 있어요.';
}
function leave(url){
 if(locked)return;locked=true;root.setAttribute('aria-busy','true');location.assign(url);
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
let waiting;
function page(cls,html){
 waiting?.stop();waiting=null;
 scoreScene(cls==='title'?'title':'journey');

 root.className=cls;root.innerHTML=html+'<dialog></dialog>';
}
const modal=()=>root.querySelector('dialog');
function pop(title,body,tip){
 if(tip)body=guideCard(tip)+body;
 const scenic=['camp','forge','lookout'].includes(tip);
 if(!root.classList.contains('title'))scoreScene(tip==='camp'?'camp':'journey');
 const m=modal();
 m.dataset.tip=tip||'';
 const leaf='<h2>'+title+'</h2>'+body+'<footer>'+button('close','닫기')+'</footer>';
 m.innerHTML=scenic?'<div class="rest-view" aria-hidden="true"></div><div class="rest-leaf">'+leaf+'</div>':leaf;
 m.onclose=()=>{if(!root.classList.contains('title')&&document.getElementById('novel').hidden)scoreScene('journey')};
 if(!m.open)m.showModal();m.scrollTop=0;
}
const head=(op,label,title,extra='')=>'<header>'+button(op,'‹ '+label)+'<h1>'+title+'</h1>'+extra+'</header>';
let knocks=0,tea=null;
function title(){
 knocks=0;
 const phase=bookmark()?.part,ready=campaignOpen();
 const book=keepsakes(cafeState,data.career);
 const corrupt=cafe&&!cafeState?.meta;
 const status=cafeState?.activity?'마을 활동':({prep:'영업 준비',shift:'영업 중 · '+fmtTime(remainingShift(cafeState||{}))+' 남음',settlement:'마감 결산',hunt:'사냥 중'})[cafeState?.mode];
 const main=cafe?status==='마감 결산'?'결산 이어보기':cafeState?.mode==='hunt'?'사냥 이어하기':'카페 운영 이어하기':
  phase==='arrival'?'첫 영업 준비하기':phase==='opening'?'이야기 이어 읽기':'카페 이야기 시작하기';
 const introduction=corrupt?'저장한 카페를 읽지 못했어요.<br>저장 메뉴에서 기록을 확인해 주세요.':
  cafe?dateLabel(cafeState)+' · '+(status||'카페')+'<br>영업 '+(Number(cafeState.stats?.shiftsCompleted)||0)+'회　·　추억 엽서 '+book.count+' / '+book.cards.length:
  phase==='arrival'?'문을 열기 전에 가게를 둘러볼까요?<br>첫 손님을 맞을 준비가 끝나면 영업을 시작해요.':
  '다섯 해 동안 토끼 자매와 카페를 꾸려요.<br>첫 잔을 내고, 동료들과 마을을 지켜 주세요.';
 const link=(op,pic,text)=>button(op,img('illustrated/'+pic,'book-emblem')+'<span>'+text+'</span>');
 page('title',`
  <picture class="cafe-illustration"><source media="(max-aspect-ratio: 4/5)" srcset="assets/illustrated/backgrounds/title.webp"><img src="assets/illustrated/backgrounds/title-landscape-hd.webp" alt="꽃이 핀 테라스에서 손님을 맞는 연이와 동료들" fetchpriority="high"></picture>
  <section class="cafe-welcome">
   <div class="cafe-monogram"><img src="assets/illustrated/pantry/yeoni_moon_latte.webp" alt=""></div>
   <button type="button" class="cafe-edition" data-op="knock" title="문을 두드리기" aria-live="polite">토끼 자매와 함께</button>
   <h1>연이의 아틀리에</h1>
   <p>${introduction}</p>
   ${corrupt?'<a href="/?dev=1" class="serve-first">저장 메뉴 열기</a>':button('cafe',main,'serve-first')}
   ${resume?button('resume',name(resume)+' · '+active.round+'턴 이어하기','continue-raid'):''}
   <nav class="cafe-books" aria-label="게임 메뉴">
    ${link(ready?'map':'guide',ready?'objects/fire_lantern':'objects/lotus_pot',ready?'원정 지도':'게임 안내')}
    ${campaignOpen('garden')?link('practice','skills/crescent','모의전'):''}
    ${campaignOpen('river')?link('moon','skills/tarot','월정서약'):''}
    ${link('album','ui/debt_ledger','업적 앨범')}
    ${cafe||phase==='arrival'||ready?link('log','objects/harvest_basket','이야기 수첩'):''}
    ${link('settings','objects/record_player','환경 설정')}
   </nav>
  </section>`);
}
function welcomeGuide(){
 const row=(art,heading,body)=>'<div class="welcome-step">'+img('illustrated/'+art,'')+'<div><b>'+heading+'</b><p>'+body+'</p></div></div>';
 pop('첫 손님부터 원정까지',
  row('pantry/yeoni_moon_latte','첫 영업 · 10분','꾸미기와 대화는 나중에 해도 돼요. 영업을 시작하고 주문표를 누르세요. 음식이 완성되면 눌러서 전하고, 손님이 떠난 자리를 정리해요.')+
  row('objects/flower_cart','문을 열기 전','첫 영업을 마치면 영업 준비에서 오늘의 약속을 골라 보세요. 서로 다른 약속을 지키면 추억 엽서가 열려요.')+
  row('objects/fire_lantern','꽃등 상인회의 편지','5월에 호스트 카페를 열고 인수 빚을 조금 갚으면 청토끼가 배달길을 막아요. 주민 방어 의뢰에서 첫 원정을 떠나거나 타이틀에서 모의전을 연습해 보세요.')+
  '<p class="journey-lock">'+(access(0).hint||'외출에서 주민 방어 의뢰를 확인할 수 있어요.')+'</p>'+
  button('cafe',cafe?'카페로 돌아가기':'카페 이야기 시작하기','primary'));
}
const atFront=id=>{
 const next=nextBattle(data.career.wins);
 return next&&district(next)===id?next:id;
};
function accessNote(zone){
 const rule=access(zone);
 return '<p class="journey-lock">'+rule.name+' · '+rule.hint+'</p>'+button('cafe',cafe?'카페로 돌아가기':'카페 이야기 시작하기','primary');
}
function info(){
 const id=locationId,f=fields[id],wins=data.career.wins[id],zone=region(id);
 const lock=f&&lockFor(id),preview=f&&!lock?make(id,sortieDefaults(localStorage,key)):null;
 const gift=routeSeal(zone);
 const c=document.querySelector('#place');
 c.classList.toggle('mission-card',!!f);
 c.innerHTML=f?'<article><small>'+regions[zone]+'　/　'+routeNo(id)+'전　'+(wins?difficulties[wins-1]+' 승리':'')+'</small><h2>'+name(id)+'</h2>'+
 (lock?'<p class="journey-lock">'+lock+'</p>':'<p>'+summary(id)+'</p>'+missionStats(preview)+
 '<button class="mini-plan" data-op="layout" aria-label="적군 배치 확대"><canvas></canvas><span>적군 배치 보기　↗</span></button>'+
 '<p class="mission-loot">'+(wins?'첫 승리 완료':'첫 승리　'+money(request(id).gold)+' · '+gift.name+' · 보급 상자'+deckLoot(id))+'</p>'+
 starPanel(data.career,id))+'</article><footer>'+
 (id===resume?button('resume','이어하기','accent'):'')+(lock?button('route','다음 전장 찾기','primary'):button('quiz','적군 연습')+button('prep','출전 준비','primary'))+'</footer>':
 guide(id)+'<article><small>'+regions[zone]+'　/　지원 거점</small><h2>'+name(id)+'</h2><p>'+sites[id][1]+'</p></article><footer>'+
 ({farm:visit('farm','농장으로'),mill:visit('performance','공연하기'),forest:visit('hunt','사냥하기'),ruins:visit('defense','방어전')}[id]||button(id,'들어가기','primary'))+'</footer>';
 const cv=c.querySelector('canvas');
 if(cv)fieldArt.then(()=>{if(cv.isConnected)deployment(cv,preview,units(preview).filter(u=>!u.enemy).map(u=>u.id))});
 c.scrollTop=0;
}
let scale=1,tx=0,ty=0,fieldArt;
function map(){
 // 타이틀에서 전투용 시트를 기다리지 않는다. 지도에 처음 들어올 때만 미리 읽는다.
 fieldArt??=loadAssetImages(undefined,{keys:art});
 const zone=region(locationId),area=groups[zone],points=coords.slice(zone*4,zone*4+4);
 const narrow=matchMedia('(orientation:portrait),(max-width:700px)').matches;
 const compact=!narrow&&innerHeight<=540;
 // 세로 화면에서는 지도 가장자리의 긴 지명까지 보이도록 중앙에 길을 그린다.
 if(narrow){
  const short=innerHeight<680;
  const reach=Math.min(.27,(innerWidth/2-76)/(short?650:Math.max(650,innerHeight*1.5)));
  const order=short?[[-1,58],[-1,41],[1,41],[1,58]]:[[-1,51],[-1,26],[1,37],[1,65]];
  for(let i=0;i<4;i++)points[i]=[50+order[i][0]*reach*100,order[i][1]];
 }
 if(compact){
  // 짧은 가로 화면에서는 상단 안내와 하단 이동 도구 사이에 두 줄로 놓는다.
  const order=[[29,59],[29,41],[71,41],[71,59]];
  for(let i=0;i<4;i++)points[i]=order[i];
 }
 page('journey',head('title','타이틀','원정 지도',deckButton()+button('members',guestLabel())+button('support',glyph('flag')+'부대')+button('forge',glyph('forge')+'공방')+button('camp',glyph('heart')+'인연'))+
 '<nav>'+regions.map((t,i)=>button('region:'+i,t+(access(i).open?'':' <small>Lv.'+routes[i].level+'</small>'),access(i).open?'':'pending')).join('')+'</nav><div class="window"><div class="island"><canvas></canvas>'+
 area.map((id,i)=>'<div class="point" style="left:'+points[i][0]+'%;top:'+points[i][1]+'%">'+button('site:'+id,'<span>'+glyph(data.career.wins[id]?'confirm':fields[id]?'attack':'flag')+name(id)+'</span>',fields[id]?'war':'')+'</div>').join('')+
 '<div class="traveler">'+img('illustrated/portraits/yeoni_pig')+'</div></div><div class="scale">'+button('minus',glyph('out')+'<span>축소</span>')+button('fit','전체 지역')+button('route','이야기 '+fieldOrder.filter(id=>data.career.wins[id]).length+'/52')+button('plus',glyph('in')+'<span>확대</span>')+'</div></div><div id="place"></div>');
 root.querySelector('.window').insertAdjacentHTML('beforeend',guideCard('map'));
 const box=root.querySelector('.window'),paper=root.querySelector('.island');
 if(windowTrail)paper.querySelector('[data-op="site:garden"]')?.insertAdjacentHTML('beforeend',bread);
 drawRegion(paper.querySelector('canvas'),zone,points);
 let at=area.indexOf(district(locationId)),travel;
 const memory=key+'.map'+zone;
 const remember=()=>localStorage.setItem(memory,JSON.stringify([locationId,scale,tx,ty,box.clientWidth,box.clientHeight]));
 function apply(){
  const {clientWidth:w,clientHeight:h}=box,W=Math.max(w,h*1.5,650)*scale,H=W/1.5;
  tx=Math.max(Math.min(0,w-W),Math.min(Math.max(0,w-W),tx));
  ty=Math.max(Math.min(0,h-H),Math.min(Math.max(0,h-H),ty));
  if(w>W)tx=(w-W)/2;if(h>H)ty=(h-H)/2;
  paper.style.cssText='width:'+W+'px;height:'+H+'px;transform:translate('+tx+'px,'+ty+'px);--inverse:'+Math.min(1,W/830);
 }
 function center(){
  apply();
  const [x,y]=(narrow||compact)&&scale<=1?[50,50]:points[area.indexOf(district(locationId))];
  tx=box.clientWidth/2-x*paper.offsetWidth/100;ty=box.clientHeight/2-y*paper.offsetHeight/100;apply();
 }
 function zoom(f){
  const prev=scale;scale=Math.max(.75,Math.min(2.2,scale*f));
  tx=(tx-box.clientWidth/2)*scale/prev+box.clientWidth/2;
  ty=(ty-box.clientHeight/2)*scale/prev+box.clientHeight/2;apply();
 }
 function pick(id,restore=false){
  if(!access(region(id)).open&&id!==resume)return pop('원정길을 여는 조건',accessNote(region(id)));
  if(!restore&&zones.includes(id))id=atFront(id);
  if(region(id)!==zone){
   locationId=id;scale=1;map();return;
  }
  locationId=id;localStorage.setItem(key+'.location',id);
  for(const b of root.querySelectorAll('[data-op]'))b.classList.toggle('on',['site:'+district(id),'region:'+zone].includes(b.dataset.op));
  const next=area.indexOf(district(id)),el=paper.querySelector('.traveler');
  const frame=([x,y])=>({left:x+'%',top:y+'%'});
  travel?.cancel();
  if(at!==next&&!pref.reduce){
   const frames=[frame(points[at])];
   for(let i=at;i!==next;){
    const [x,y]=points[i];i+=Math.sign(next-at);const [u,v]=points[i];
    frames.push(frame([(x+u)/2,(y+v)/2-3.7]),frame(points[i]));
   }
   travel=el.animate(frames,{duration:frames.length*120,easing:'ease-in-out'});
  }
  at=next;Object.assign(el.style,frame(points[at]));
  info();
  let state;
  if(restore)try{state=JSON.parse(localStorage.getItem(memory))}catch{}
  if(state?.[0]===id&&state[4]===box.clientWidth&&state[5]===box.clientHeight){
   [,scale,tx,ty]=state;apply();
  }else center();
  remember();
 }
 ret={pick,zoom:f=>{zoom(f);remember()},center,resize(){
  if((narrow!==matchMedia('(orientation:portrait),(max-width:700px)').matches||compact!==(!narrow&&innerHeight<=540))&&!root.inert){
   if(modal().open)modal().addEventListener('close',()=>{if(root.className==='journey')ret.resize()},{once:true});
   else map();
   return;
  }
  center();
 }};
 gestures(paper,(a,b)=>{tx+=a;ty+=b;apply();remember()},ret.zoom,(x,y)=>{
  root.querySelector('.window details')?.removeAttribute('open');
  const op=document.elementFromPoint(x,y)?.closest('button')?.dataset.op;
  if(op?.startsWith('site:'))pick(op.split(':')[1]);
 });
 pick(locationId,true);
}
window.addEventListener('resize',()=>{if(root.className==='journey')ret.resize()});
let tab='lineup',opening,recommended,setupCells=[],followSuggestion=true;
function suggest(setup){
 const members=availableHeroes(data.career),last=lastFormation(localStorage,key,setup,members);
 const plan=recommendSortie(opening.team,locationId,crew.difficulty,data.career,data.profile,last?.team);
 recommended={...plan,slots:opening.slots};
 if(!followSuggestion)return;
 Object.assign(crew,restoreFormation(recommended,setup,members));
 slot=Math.max(0,crew.team.indexOf(trialFor(locationId)?.id));
}
function presets(setup){
 const members=availableHeroes(data.career);
 const suggested=restoreFormation(recommended,setup,members),last=lastFormation(localStorage,key,setup,members);
 if(!suggested)return {};
 if(last&&!sameFormation(last,suggested))return {last,suggested};
 return sameFormation(crew,suggested)?{}:{suggested};
}
function formationButtons(setup){
 const choices=Object.entries(presets(setup));
 const title=followSuggestion?recommended.priority||'고난도 추천':'추천 · '+recommended.team.map(memberName).join(' · ');
 const explanation=recommended.reason?'<p class="promotion"><b>'+title+'</b>　'+recommended.reason+'</p>':'';
 if(!choices.length)return explanation;
 return '<div class="formation-presets" role="group" aria-label="동료와 시작 위치 불러오기">'+choices.map(([kind,party])=>{
  const active=sameFormation(crew,party);
  return button('formation:'+kind,kind==='last'?'직전 편성':'추천 편성',active?'on':'',active);
 }).join('')+'</div>'+explanation;
}
function squadSlots(s){
 const people=crew.team;
 const sequence=[...s.setup].sort((a,b)=>Number(a.slice(1))-Number(b.slice(1))||a.charCodeAt(0)-b.charCodeAt(0));
 return sequence.map(p=>{
  const index=crew.starts.indexOf(p),k=people[index];
  return button('pos:'+p,(k?badge(k):'<i aria-hidden="true"></i>')+(index<0?'빈칸':memberName(k)),index===slot?'on':'');
 }).join('');
}
const roleOf=k=>({yeoni:'원거리',luna:'지원',neo:'기동',yun:'전열'})[jobOf(k)];
function recruitList(){
 const career=data.career,roster=availableHeroes(career);
 const rows=cafeState?.recruitment&&cafeState.ledger?.story&&cafeState.stats&&cafeState.roster?recruitView(cafeState):[];
 const contacts=Object.entries({yun:{name:'윤달'},...invitations}).map(([id,guest])=>{
  const joined=roster.includes(id),secret=id==='seohanbi'&&!joined;
  const c=rows.find(v=>v.id===id);
  const status=joined?'합류 완료':c?.status==='available'?'카페에서 초대장 열기':c?.lock?esc(c.lock):'카페에서 합류 기록 확인';
  const swap=joined&&!crew.team.includes(id)?button('swap:'+id,'교대'):'';
  return '<li>'+(secret?'<i>?</i>':badge(id))+'<div><b>'+(secret?'검은 호랑이':guest.name+' · '+roleOf(id))+'</b><small>'+status+'</small></div>'+swap+'</li>';
 });
 pop('원정 동료',button('book','동료 수첩')+'<p>카페에서 만남 이야기를 마치면 원정에 합류해요. 지금 교대하면 '+(slot+1)+'번 '+memberName(crew.team[slot])+' 자리에 들어와요.</p><ul class="contacts">'+contacts.join('')+'</ul>');
}
function prep(){
 const activeOp=root.contains(document.activeElement)?document.activeElement.dataset.op:null;
 const previous=root.querySelector('.roster');
 const top=previous?.dataset.tab===tab?previous.scrollTop:0;
 const panelTop=previous?.querySelector('.deployment')?.scrollTop||0;
 const s=make(locationId,crew),id=crew.team[slot],u=s.units[id],field=fields[locationId];
 setupCells=s.setup;
 const art=secretArt(s,u);
 const p=data.career,gear=p.gear[id],bonuses=equipment(gear);
 const experience=mobileLevel(data.profile),rank=moonClass(cafeState,experience);
 const training=u.training?'합동 훈련 · 이번 전투 Lv. '+u.training.level+' 기준으로 능력과 기술을 보정해요.':'';
 const links=Object.entries(s.bonds).filter(([pair])=>pair.split('.').includes(id)).map(([pair,level])=>actors[pair.split('.').find(k=>k!==id)][0]+' Lv.'+level);
 const enemies=units(s).filter(v=>v.enemy);
 const reserve=availableHeroes(p).filter(k=>!crew.team.includes(k));
 const charm=charmEffect(s.prep.charm);
 const armorStep=forgeSteps.find(n=>n>gear[1]);
 const armor=s.operation.n>=25&&armorStep&&forgeQuote(p,id,1,gear[1],armorStep);
 const tactic=s.operation.kind==='boss'?'월정서약으로 각 단계의 결계를 푸세요.':
  s.operation.blockade?'귀환 전에 봉쇄를 풀어야 해요.':
  s.operation.exposed?'호위 동료를 두 칸 안에 두세요.':
  s.operation.n>=9?'증원병은 두 칸 거리에서도 공격해요.':
  s.operation.n>=6?'증원이 오기 전에 신호를 끊어요.':'사거리 밖에서 치면 반격을 피해요.';
 page('preparation',head('map','지도','출전 준비',deckButton()+button('members',guestLabel())+button('support','부대')+button('forge','공방')+button('camp','인연'))+
 '<nav>'+[['lineup','편성'],['detail','능력과 장비'],['survey',p.wins.river?'청토끼 정찰':'전장과 적군']].map(([k,v])=>button('tab:'+k,v,k===tab?'on':'')).join('')+'</nav>'+
 '<div class="roster" data-tab="'+tab+'"><article class="detail">'+img('illustrated/portraits/'+badgeId(u.form),'leader')+'<div><small>Lv. '+u.level+'　 EXP '+u.xp+'/100</small><h2>'+u.name+'</h2><b>회심 · '+u.finisher+'　·　'+(['neo','yun'].includes(jobOf(id))?'전투 기술':'마법')+'</b><p>HP '+u.hp+'　공격 '+u.atk+'　방어 '+u.def+'　이동 '+u.move+'</p><p>기량 '+u.skill+'　행운 '+u.luck+'　속도 '+u.speed+'</p>'+
 (training?'<p class="promotion">'+training+'</p>':'')+
 (art?'<section class="sortie-secret"><b>필살기 · '+art.name+'</b><small>HP '+art.cost+' 소모 · 사거리 '+art.range+'칸 · 전투당 1회</small><p>'+art.desc+'</p></section>':'')+'<hr>'+
 '<div class="sortie-gear">'+crafts[id].map((n,i)=>'<span>'+img('sprites/icons/'+gearIcons(id)[i],'gearIcon')+n+' <b>+'+gear[i]+'</b></span>').join('')+'</div>'+'<small>장비 공격 +'+bonuses.atk+' · 방어 +'+bonuses.def+' · HP +'+bonuses.hp+'</small>'+
 '<p>인연　'+(links.join(' · ')||(invitations[id]?'이야기에서 합류':'야영지에서 대화하기'))+'</p></div></article>'+
 '<div class="lineup"><div class="deploy-rules">'+button('mission',glyph('flag')+' 목표','mission')+'<div class="mission-text"><div class="sortie-heading"><h2>'+glyph('flag')+field[1]+'</h2><strong class="request-pay">'+payLine(s)+'</strong></div><small>'+missionTime(s)+' · '+(locationId.startsWith('road')?groundHint(locationId)+' · ':'')+objectiveTip(s)+(enemies[0]?.level?' · 적 Lv.'+enemies[0].level:'')+' · '+enemies.length+'명 · <span style="white-space:nowrap">'+s.width+' × '+s.height+'</span>'+'</small></div><div>'+button('front',s.prep.front?'확장 전장':'기본 전장',s.prep.front?'on':'')+difficulties.map((t,i)=>button('diff:'+i,t,s.difficulty===i?'on':'')).join('')+'<span class="tactic-note" aria-live="polite">'+tactic+'</span></div></div>'+
 '<div class="formation" aria-label="출전 순서">'+crew.team.map((k,i)=>{
  const member=s.units[k];
  return button('slot:'+i,'<span class="formation-picture"><canvas width="420" height="420" aria-hidden="true" hidden></canvas>'+img('illustrated/portraits/'+badgeId(member.form),'formation-art')+'</span>'+
   '<span class="formation-tag"><small>Lv.'+member.level+'</small>'+member.name+' <span class="position">'+roleOf(k)+'</span></span>'+
   '<span class="formation-hp">HP '+member.hp+' / '+member.maxHp+vitality(member,'hp-rule')+'</span>',slot===i?'on':'');
 }).join('')+'</div>'+
 '<div class="deployment"><div class="line-status" aria-live="polite"><b>'+u.name+'</b><span>공격 '+u.atk+'</span><span>방어 '+u.def+'</span><span>이동 '+u.move+'</span></div>'+formationButtons(s.setup)+trialInvitation(s,p)+
 (armor&&armor.remaining>=0?'<p class="promotion">'+button('forge',u.name+' 방어 장비 강화 보기','accent')+'　광석 '+armor.cost+'개 · +'+armor.target+'단계</p>':'')+
 (training?'<p class="promotion">'+training+'</p>':'')+
 (jobOf(id)==='neo'?'<p class="promotion"><b>'+rank.title+'　사거리 '+u.range+'칸'+(rank.rank?' · 공격 +'+rank.rank:'')+'</b><br>기동대 공유 · 최고 Lv. '+experience+'　'+rank.hint+'</p>':'')+
 '<h3 class="party-title">'+(slot+1)+'번 '+u.name+' · 자리 교환'+button('contacts','동료 합류 조건')+'</h3>'+
 '<div class="swaps">'+crew.team.map((k,i)=>button('swap:'+k,'<small>'+(i+1)+'</small>'+memberName(k),'active-slot',id===k)).join('')+
 '<strong class="reserve-title">대기 '+reserve.length+'명 <small>'+(reserve.length?'선택하면 '+u.name+' 대신 출전':'이야기에서 만난 동료가 이곳에 합류해요')+'</small></strong>'+
 reserve.map(k=>button('swap:'+k,badge(k)+'<span>'+memberName(k)+'</span><small>'+roleOf(k)+' · Lv.'+(data.profile?.[k]?.level||1)+'</small>','bench')).join('')+'</div>'+
 '<h3>시작 위치</h3><div class="positions">'+squadSlots(s)+'</div>'+
 '<p class="basket">'+glyph('meal')+'<span>도시락　'+(s.recipes.map(k=>meals[k].name).join(' · ')||'농장에서 수확해 준비하세요')+'</span>'+glyph('moon')+'<span>축복　'+(blessings[s.prep.blessing]||'선택 전')+'</span></p>'+
 '<div class="start-map"><div><canvas aria-label="선택한 출발 칸과 아군 배치"></canvas><div><strong>'+u.name+' · '+(slot+1)+'번 선택'+'</strong><p>'+crew.team.map((k,i)=>'<span><i>'+(i+1)+'</i>'+memberName(k)+'　'+roleOf(k)+'</span>').join('')+'</p></div></div></div></div></div>'+
 '<div class="survey">'+button('quiz','영냥이의 작전 퀴즈')+'<canvas aria-label="지형과 출전 위치 미리보기"></canvas><p>'+missionTime(s)+' · 적군 '+enemies.length+'명 · 숫자는 아군 순서</p>'+(p.wins.river?button('scout',badge('cheongtokki')+'청토끼의 첫 턴 정찰','accent'):'')+'<div class="scouts">'+enemies.map(e=>'<span>'+e.name+' Lv.'+e.level+'　HP '+e.hp+'　공격 '+e.atk+'　방어 '+e.def+'</span>').join('')+'</div></div></div><footer>'+button('deploy',glyph('flag')+'출전하기','primary')+'</footer>');
 root.querySelector('.deploy-rules').insertAdjacentHTML('afterend','<div class="briefing">'+guideCard('prep')+'<div class="small-talk"></div></div>');
 const client=request(locationId);
 root.querySelector('.sortie-heading h2').innerHTML=button('mission',portrait(client.face)+field[1]+' 〉','read-request');
 if(s.oath)root.querySelector('.tactic-note').insertAdjacentHTML('afterbegin','<span class="charm-line">월정서약 버튼 또는 M · 표적과 카드 3장 선택</span>　');
 if(u.mentoring)root.querySelector('.tactic-note').insertAdjacentHTML('beforeend','　합동 훈련 · '+u.name+' HP +'+2*u.mentoring+' · 공격과 방어 +'+u.mentoring+' (이번 전투)');
 if(charm)root.querySelector('.tactic-note').insertAdjacentHTML('afterbegin','<span class="charm-line">부적 · '+charm.label+'</span>　');
 if(tab==='lineup')waiting=standby(root,s,crew.team,slot,memberName,button,pref.reduce);
 const roster=root.querySelector('.roster');
 roster.scrollTop=top;
 roster.querySelector('.deployment').scrollTop=panelTop;
 for(const b of root.querySelectorAll('.formation button,.positions button,.deploy-rules button:not([data-op="mission"]),nav button'))b.setAttribute('aria-pressed',b.classList.contains('on'));
 for(const [index,b] of root.querySelectorAll('.positions button').entries()){
  const p=b.dataset.op.split(':')[1],occupant=crew.team[crew.starts.indexOf(p)];
  b.setAttribute('aria-label','출발 자리 '+(index+1)+' · '+(occupant?memberName(occupant):'비어 있음'));
 }
 if(activeOp){
  const next=[...root.querySelectorAll('button')].find(b=>b.dataset.op===activeOp);
  const target=next?.disabled?roster.querySelector('.formation .on'):next;
  target?.focus({preventScroll:true});
  if(target?.matches(':focus-visible'))target.scrollIntoView({block:'nearest'});
 }
 const cv=root.querySelector('.survey canvas');
 fieldArt.then(()=>{
  if(!cv.isConnected)return;
  deployment(cv,s,crew.team);
  // 큰 장부 하단에는 같은 지도의 출발지 주변만 확대한다.
  const crop=roster.querySelector('.start-map canvas');
  if(tab!=='lineup')return;
  const x=Math.max(0,Math.min(s.width-9,u.x-4)),y=Math.max(0,Math.min(s.height-7,u.y-3));
  crop.width=720;crop.height=560;
  const ctx=crop.getContext('2d');
  ctx.scale(2,2);ctx.imageSmoothingQuality='high';
  ctx.drawImage(cv,x*100,y*100,900,700,0,0,360,280);
  ctx.strokeStyle='#ffe678';ctx.lineWidth=6;
  ctx.strokeRect((u.x-x)*40+1,(u.y-y)*40+1,38,38);
 });
}
function support(){
 const p=data.career,lv=levels(p.points),bonus=benefits(p.points);
 pop('원정대 성장',tracks.map(([t,n,b],i)=>'<article><b>'+t+'　Lv.'+lv[i]+'</b>　'+b+' +'+bonus[i]+'<br>'+n+' '+p.points[i]+(lv[i]<10?' / '+threshold(i,lv[i]+1):' · 최고 단계')+'　'+visit(['home','farm','hunt','defense','performance'][i],'이동')+'</article>').join('')+
 '<p>지명 '+p.visits+'회 · 열린 인연에 +'+Math.min(2,Math.floor(p.visits/5))+' 단계</p>'+button('lookout','오늘의 축복')+button('forge','공방'),'support');
}
function forge(){
 if(root.classList.contains('preparation'))smith=crew.team[slot];
 const roster=availableHeroes(data.career);
 pop('윤달의 공방 <span class="forge-ore"></span>','<div class="smith">'+roster.map(k=>
  '<button type="button" data-smith="'+k+'">'+badge(k)+memberName(k)+'</button>').join('')+
  '</div><p class="forge-status" tabindex="-1" role="status"></p><div class="forge-items"></div>'+memoryAt('forge')+
  '<p>영업·공연 완료, 방어 성공, 수확 3회 또는 사냥 5마리마다 광석 1개. 강화는 다음 출전부터 적용돼요.</p><div class="forge-links">'+visit('hunt','사냥')+visit('farm','농장')+'</div>','forge');
 const m=modal(),items=m.querySelector('.forge-items'),status=m.querySelector('.forge-status');
 m.querySelector('.forge-links').append(m.querySelector('.field-note'));
 let changed=false;
 function refresh(message){
  const p=data.career;
  m.querySelector('.forge-ore').textContent='광석 '+(p.ore-p.spent)+'개';
  for(const b of m.querySelectorAll('[data-smith]')){
   const chosen=b.dataset.smith===smith;
   b.classList.toggle('on',chosen);b.setAttribute('aria-pressed',String(chosen));
  }
  status.textContent=message||memberName(smith)+' · 한 단계씩 강화하거나 목표 단계를 고르세요.';
  items.innerHTML=forgeRows(p,smith);
 }
 function commit(q){
  try{
   if(!saveForge(q,()=>data.career,update))return refresh('장비나 광석이 바뀌었어요. 다시 선택해 주세요.');
  }catch(err){
   status.textContent='강화를 저장하지 못했어요. '+err.message;
   status.focus({preventScroll:true});status.scrollIntoView({block:'nearest'});return;
  }
  changed=true;
  refresh(memberName(smith)+' · '+crafts[smith][q.slot]+' +'+q.target+' 완료　광석 −'+q.cost+'개');
  const row=items.children[q.slot];
  (row.querySelector('button:enabled')||m.querySelector('[data-smith].on')).focus({preventScroll:true});
 }
 m.querySelector('.smith').onclick=e=>{
  const id=e.target.closest('[data-smith]')?.dataset.smith;
  if(roster.includes(id)&&id!==smith){smith=id;refresh()}
 };
 items.onkeydown=e=>{if(e.repeat&&e.key==='Enter')e.preventDefault()};
 items.onclick=e=>{
  const b=e.target.closest('button[data-slot]');
  if(!b||b.disabled||e.detail>1||m.querySelector('.forge-confirm'))return;
  const q=forgeQuote(data.career,smith,+b.dataset.slot,+b.dataset.level,+b.dataset.target);
  if(!q||q.remaining<0)return refresh('장비와 광석을 확인하고 다시 선택해 주세요.');
  if(b.classList.contains('forge-one'))return commit(q);
  const ask=document.createElement('dialog');
  ask.className='forge-confirm';ask.setAttribute('aria-labelledby','forge-title');
  ask.innerHTML=forgeConfirm(data.career,q,memberName(smith));m.append(ask);
  ask.onclose=()=>ask.remove();
  ask.onclick=e=>{
   const action=e.target.closest('button');
   if(!action||!ask.open||e.detail>1)return;
   ask.close();
   if(action.hasAttribute('data-confirm'))commit(q);
  };
  ask.showModal();
 };
 // 도움말을 접거나 장비를 바꿔도 목록 위치는 유지하고 출전 화면은 닫을 때 한 번 갱신한다.
 m.addEventListener('close',()=>{if(changed&&root.classList.contains('preparation'))prep()},{once:true});
 refresh();
}
function camp(){
 const p=data.career,bonuses=loadout(p,today()).bonds;
 pop('별빛 야영지',memoryAt('camp')+'<p>인접한 동료 중 가장 높은 인연이 적용돼요. 1·5단계는 공격 +1, 2·4단계는 방어 +1, 3단계는 회심 확률 +3%p가 쌓여요.</p>'+
 pairs.map((pair,i)=>button('talk:'+i,pair.split('.').map(k=>badge(k)+memberName(k)).join(' · ')+'<span class="hearts">'+glyph('heart')+(bonuses[pair]||0)+'</span><small>'+(p.ranks[pair]===5?'다시 보기':'대화 '+(p.ranks[pair]||0)+'/5')+'</small>','pair')).join(''),'camp');
}
function lookout(){
 const card=dailyCard(today()),bless=data.career.blessing,chosen=bless?.day===today()?bless.choice:null;
 pop('바람 전망대','<p>창가에 남은 물음 한 줄. 내일은 어느 길로 가면 좋을까요?</p>'+img('illustrated/tarot/'+String(card.index).padStart(2,'0'),'tarot')+'<h3>'+card.name+'</h3><p>'+card.line+'</p><p>하루에 한 번 선택해요. 오늘 새로 시작한 전투에만 적용돼요.</p>'+'<div class="constellations">'+blessings.map((t,i)=>button('bless:'+i,skill(['aura','crescent','luck'][i])+t+(i===chosen?' · 선택함':''),i===chosen?'on':'',chosen!==null)).join('')+'</div>'+visit('fortune','운세 수첩'),'lookout');
}
function chapters(zone){
 const wins=data.career.wins,front=nextBattle(wins);
 const page=zone??(front?region(front):3);
 const entries=fieldOrder.filter(id=>chapterOf(episode(id).number)===page);
 const highlighted=entries.includes(front)&&!lockFor(front)?front:entries.findLast(id=>wins[id]);
 const preview=highlighted&&(highlighted===resume?active:make(highlighted,sortieDefaults(localStorage,key)));
 const rows=entries.map(id=>{
  const available=canVisit(id,wins)&&!lockFor(id);
  const label=id===resume?'전투 중':wins[id]?starIcons(starCard(data.career,id).count):available?'다음 전장':'잠김';
  // 잠긴 인물과 이야기는 숨기고 진입할 지형만 미리 보여 준다.
  const title=available?episode(id).title:id.startsWith('road')?groundHint(id):name(id);
  return button('episode:'+id,'<b>'+routeNo(id)+'</b><span>'+title+'</span><small>'+label+'</small>',id===front?'accent':'',!available);
 }).join('');
 const count=entries.filter(id=>wins[id]).length;
 const scores=starBook(data.career).regions;
 pop('원정 이야기 <small>'+count+' / '+entries.length+'</small>', '<div class="route-tabs">'+regions.map((t,i)=>button('chapter:'+i,t+'<small>★ '+scores[i].count+' / '+scores[i].total+'</small>',i===page?'on':'')).join('')+'</div>'+
  '<div class="route-spread">'+(highlighted?'<figure class="route-view">'+guide(highlighted)+'<figcaption><small>'+regions[page]+' · '+routeNo(highlighted)+'전 · '+missionTime(preview)+'</small><h3>'+episode(highlighted).title+'</h3><p>'+summary(highlighted)+'</p><small>'+routeNote(highlighted,wins)+'</small>'+
   (highlighted===resume?button('resume','이어하기','primary'):button('episode:'+highlighted,highlighted===front?'출전 준비':'다시 도전','primary'))+'</figcaption></figure>':
   accessNote(page))+
  '<div class="route-entries" tabindex="0" aria-label="'+regions[page]+' 전장 목록">'+rows+'</div></div>');
 modal().querySelector('.route-tabs .on').focus({preventScroll:true});
 modal().querySelector('.route-entries .accent')?.scrollIntoView({block:'nearest'});
}
function depart(){
 if(lockFor(locationId))return pop('출전 조건',lockFor(locationId));
 const battle=make(locationId,crew);
 save(battle);rememberFormation(localStorage,key,battle);leave(path(locationId));
}
function act(op){
 const [k,a]=op.split(':'),i=Number(a);
 if(root.classList.contains('journey')&&!['plus','minus'].includes(k))root.querySelector('.window details')?.removeAttribute('open');
 switch(k){
 case 'knock':{
  if(!root.classList.contains('title'))return;
  const sign=root.querySelector('.cafe-edition');
  if(++knocks<3){sign.textContent=knocks===1?'똑　·　·':'똑　똑　·';break}
  knocks=0;sign.textContent='토끼 자매와 함께';
  tea={index:0,picked:[]};
  pop('한밤의 찻집',teaPage(tea,button,keepsakes(cafeState,data.career).count));
  break;
 }
 case 'pick':case 'next':case 'again':{
  if(!tea||!modal().querySelector('.midnight'))return;
  tea=advanceTea(tea,k,i);
  pop('한밤의 찻집',teaPage(tea,button,keepsakes(cafeState,data.career).count));
  modal().querySelector('.midnight button:enabled')?.focus({preventScroll:true});
  break;
 }
 case 'cafe':
  if(cafe){leave(home);break}
  if(bookmark()?.part==='arrival'){leave(home+'&story=arrival');break}
  return act(bookmark()?.part==='opening'?'continue':'new');
 case 'new':case 'continue':case 'read':{
  const dest=destination(bookmark(),!!cafe,resume);
  if(k==='continue'&&dest==='world')return act('map');
  if(k==='continue'&&dest==='cafe'){leave(home+(!cafe?'&story=arrival':''));break}
  locked=true;root.setAttribute('aria-busy','true');
  import('./letter.js').then(mod=>{
   if(modal().open)modal().close();
   if(k==='read')mod.readChapter(a,()=>{scoreScene('title');act('log')});
   else if(k==='new')mod.begin();else mod.continueOpening();
  }).catch(()=>pop('이야기를 열지 못했어요','저장 공간과 연결을 확인한 뒤 다시 눌러 주세요.')).finally(()=>{locked=false;root.removeAttribute('aria-busy')});
  break;
 }
 case 'map':if (!campaignOpen())return pop('첫 원정 준비',accessNote(0));map();break;
 case 'route':if(!campaignOpen())return pop('첫 원정 준비',accessNote(0));if(root.classList.contains('title'))map();chapters();break;
 case 'chapter':chapters(i);break;
 case 'episode':{
  if(fieldOrder.includes(a)&&a!==resume&&lockFor(a))return;
  if(!fieldOrder.includes(a)||!canVisit(a,data.career.wins))return;
  if(a===resume){leave(path(a));break}
  modal().close();locationId=a;localStorage.setItem(key+'.location',a);scale=1;act('prep');break;
 }
 case 'title':title();break;
 case 'guide':welcomeGuide();break;
 case 'moon':leave(path('river')+'&practice=moon');break;
 case 'practice':leave(path('garden')+'&practice=1');break;
 case 'album':case 'postcards':case 'trials':{
  const book=keepsakes(cafeState,data.career);
  pop('연이의 앨범',albumView(cafeState,data.career,book,k,button)+(campaignOpen()?button('log','원정 별과 기록 보기','primary'):''));
  break;
 }
 case 'log':{
  const phase=bookmark()?.part;
  const letters=(cafe||phase&&phase!=='opening'?button('read:opening','강가의 작은 창'):'')+
    (['journey','return','done'].includes(phase)?button('read:night','사라진 내일'):'')+(phase==='done'?button('read:return','창가의 답장'):'');
  const book=starBook(data.career),next=book.next;
  const rows=fieldOrder.filter(id=>data.career.wins[id]).map(id=>{
   const card=starCard(data.career,id);
   return '<details class="won-battle"><summary>'+routeNo(id)+'　'+episode(id).title+starIcons(card.count)+'</summary>'+
    '<p>'+homeNote(id)+'</p><b>최고 난이도 · '+difficulties[data.career.wins[id]-1]+'</b>'+starPanel(data.career,id)+
    button('episode:'+id,id===resume?'전투 이어하기':'다시 도전','primary')+'</details>';
  }).join('');
  pop('이야기 수첩','<div class="replay-links">'+letters+button('album','업적 앨범')+'</div>'+
   (campaignOpen()?'<div class="star-summary"><b>원정 별　'+book.count+' / '+book.total+'</b><progress value="'+book.count+'" max="'+book.total+'"></progress>'+
    '<p>별 세 개를 모은 전장 '+book.complete+'곳 · 목표를 나눠 달성해도 돼요.</p>'+
    (next?button('episode:'+next,routeNo(next)+'전 '+(resume===next?'이어하기':'별 도전')+'　›','primary'):book.complete===fieldOrder.length?'<b>모든 별을 모았어요!</b>':'')+
    button('route','전장 목록')+'</div>'+rows:button('guide','첫 의뢰까지 가는 길','primary')));break;
 }
 case 'settings':pop('환경 설정',scoreControls()+Object.entries(settings).filter(([k])=>k!=='mute').map(([k,v])=>'<label><input type="checkbox" data-setting="'+k+'" '+(pref[k]?'checked':'')+'>'+v+'</label>').join('')+'<details><summary>이 기기의 저장 관리</summary><a href="/?dev=1">개발 저장 메뉴</a></details>');break;
 case 'close':modal().close();break;
 case 'resume':leave(path(resume));break;
 case 'region':{const next=nextBattle(data.career.wins);ret.pick(next&&region(next)===i?next:fieldOrder[routes[i].start-1]);break;}
 case 'goto':modal().close();ret.pick(a);break;
 case 'site':ret.pick(a);break;
 case 'plus':ret.zoom(1.2);break;
 case 'minus':ret.zoom(1/1.2);break;
 case 'fit':scale=1;ret.center();pop('전체 지역',groups.map((g,i)=>'<article><h3>'+regions[i]+'</h3>'+g.map(id=>button('goto:'+id,name(id))).join('')+'</article>').join(''));break;
 case 'tab':tab=a;prep();break;
 case 'quiz':case 'layout':{
  if(lockFor(locationId))return;
  scouting(make(locationId,root.classList.contains('preparation')?crew:sortieDefaults(localStorage,key)),k==='quiz');break;
 }
 case 'prep':{
  if(lockFor(locationId))return pop('출전 조건',lockFor(locationId));
  if(!campaignOpen())return pop('꽃등 상인회',defenseHint);
  fieldArt??=loadAssetImages(undefined,{keys:art});
  tab='lineup';
  const defaults=sortieDefaults(localStorage,key),s=make(locationId,defaults),baseTeam=Object.keys(s.units).filter(k=>!s.units[k].enemy);
  crew={...defaults,team:baseTeam,starts:baseTeam.map(k=>pos(s.units[k]))};
  opening=formationSnapshot(crew,s.setup);followSuggestion=true;
  suggest(s.setup);prep();break;
 }
 case 'formation':{
  if(!crew||!root.classList.contains('preparation')||!['last','suggested'].includes(a))return;
  const party=presets(setupCells)[a];
  if(!party)return;
  followSuggestion=a==='suggested';
  Object.assign(crew,party);
  slot=Math.max(0,party.team.indexOf(trialFor(locationId)?.id));prep();break;
 }
 case 'chat':case 'answer':case 'listen':case 'nextLine':waiting?.handle(k,i);break;
 case 'slot':if(!crew?.team[i])return;slot=i;prep();break;
 case 'front':{
  const old=make(locationId,crew);
  const front=crew.front?0:1;
  const next=make(locationId,{front,team:crew.team,difficulty:crew.difficulty});
  crew.starts=crew.starts.map(p=>next.setup[old.setup.indexOf(p)]);
  crew.front=front;prep();break;
 }
 case 'diff':{
  if(!crew||!root.classList.contains('preparation'))return;
  const selected=chooseDifficulty(localStorage,key,a);
  if(selected===null)return;
  const changePlan=episode(locationId).number>=7&&(selected===2)!==(crew.difficulty===2);
  crew.difficulty=selected;
  if(changePlan)suggest(setupCells);
  prep();break;
 }
 case 'mission':pop(fields[locationId][1],'<p>'+summary(locationId)+'</p><p>'+root.querySelector('.mission-text small').textContent+'</p><p>'+root.querySelector('.tactic-note').textContent+'</p><p>'+root.querySelector('.request-pay').textContent+'</p>'+trialInvitation(make(locationId,crew),data.career)+starPanel(data.career,locationId));break;
 case 'contacts':recruitList();break;
 case 'pos':case 'swap':{
  if(!crew||k==='pos'&&!setupCells.includes(a))return;
  if(k==='swap'&&!availableHeroes(data.career).includes(a))return;
  if(modal().open)modal().close();
  followSuggestion=false;
  const items=k==='swap'?crew.team:crew.starts,j=items.indexOf(a);
  if(j>=0)items[j]=items[slot];items[slot]=a;prep();break;
 }
 case 'deploy':if(resume)pop('진행 중인 전투 교체','<p>'+name(resume)+' '+active.round+'턴의 진행 기록을 새 전투로 바꿀까요?</p>'+button('depart','교체하고 출전','primary'));else depart();break;
 case 'depart':depart();break;
 case 'scout':{
  if(!data.career.wins.river||!root.classList.contains('preparation'))return;
  const s=make(locationId,crew);
  pop('청토끼의 첫 턴 정찰','<p>“여기, 발자국 보이죠? 제가 먼저 다녀왔어요.”</p>'+
   '<p>지금 배치에서 예상한 이동 경로와 공격 칸이에요. 아군이 움직이면 달라질 수 있어요.</p>'+
   s.intents.map(i=>'<article><b>'+s.units[i.id].name+' · '+(i.retargeted?'재조준':i.reason)+'</b><br>'+i.route.length+'칸 이동'+'<br>'+
    (i.hits.map(h=>side(s,h.p)+' '+(h.amount===null?'공격 '+h.attack:'피해 '+(h.loss??h.amount)+(h.counter?' → 반격 '+h.counter.amount:''))).join(' / ')||(i.fallbackCells?.length?'사거리 안으로 들어오면 공격':'공격 없음'))+'</article>').join(''));
  break;
 }
 case 'members':if(root.classList.contains('preparation'))return recruitList();
 case 'book':{
  // 대기 중인 동료도 같은 성장·장비·축복을 적용한 다음 출전 수치로 보여 준다.
  const field=fields[locationId]?locationId:'garden',preparing=root.classList.contains('preparation');
  const snapshot=make(field,preparing?crew:{});
  const ids=Object.keys(snapshot.units).filter(id=>!snapshot.units[id].enemy);
  const reserve=availableHeroes(data.career).filter(id=>!ids.includes(id));
  const state={...snapshot,units:{...snapshot.units}};
  for(const id of reserve)state.units[id]=make(field,{team:[id,...ids.slice(1)]}).units[id];
  delete modal().dataset.tip;
  openCompanions(modal(),{state,ids:[...ids,...reserve],selected:availableHeroes(data.career).includes(a)?a:ids[preparing?slot:0],reduce:pref.reduce});
  break;
 }
 case 'support':support();break;
 case 'home':pop('연이의 아틀리에',guide('home') +memoryAt('home')+'<p>영업을 마치면 원정대의 보급 실적이 쌓여요. 지명 손님과 보낸 시간은 동료들의 인연에 힘을 더해요.</p>'+['home','host','performance','defense'].map((v,j)=>visit(v,['카페 영업','손님 지명','공연','방어전'][j])).join(''),'home');break;
 case 'deck':openOathBook(()=>data.career,update,{resume,reduce:pref.reduce,id:a,field:locationId});break;
 case 'forge':forge();break;
 case 'lookout':lookout();break;
 case 'bless':update({type:'bless',day:today(),choice:i});lookout();break;
 case 'camp':camp();break;
 case 'talk':{
  const pair=pairs[i],level=data.career.ranks[pair]||0;
  modal().close();converse(i,level,ok=>{
   try{if(ok&&level<5)update({type:'bond',pair,level});camp()}catch(e){alert(e.message)}
  });break;
 }
 }
}
root.onclick=e=>{
 if(locked||!document.getElementById('novel').hidden)return;rememberGuide(e);
 const op=e.target.closest('[data-op]')?.dataset.op;
 if(!op||op.startsWith('site:')&&e.detail)return;
 try{act(op)}catch(err){alert(err.message)}
};
root.onchange=e=>{
 const k=e.target.dataset.setting;
 if(k==='reduce'&&root.classList.contains('title'))root.classList.toggle('still',e.target.checked);
 if(k){pref[k]=e.target.checked;localStorage.setItem(key+'.'+k,pref[k]?'1':'0')}
};
document.addEventListener('keydown',e=>{
 if(locked||e.defaultPrevented||modal().open||document.getElementById('oath-book')?.open||!document.getElementById('novel').hidden||e.altKey||e.ctrlKey)return;
 const cls=root.classList[0];
 if(e.key==='Escape'){if(cls==='preparation')map();else if(cls==='journey')title();return}
 if(cls==='title'){
  const items=[...root.querySelectorAll('.cafe-welcome :is(button:enabled,a)')];
  const i=items.indexOf(document.activeElement);
  if(e.key==='Enter'||e.key===' '){
   if(i<0||e.repeat){e.preventDefault();if(!e.repeat)items[0]?.click()}
   return;
  }
  const step={ArrowLeft:-1,ArrowUp:-1,w:-1,a:-1,ArrowRight:1,ArrowDown:1,d:1,s:1}[e.key];
  if(step){
   e.preventDefault();
   items[i<0?0:(i+step+items.length)%items.length]?.focus({preventScroll:true});cue('paper');
  }
  return;
 }
 if(cls==='preparation'){
  const group=document.activeElement.closest('.formation,.formation-presets,.positions,.swaps,.deploy-rules,nav');
  const dir={ArrowLeft:-1,ArrowRight:1}[e.key];
  if(group&&dir){
   const items=[...group.querySelectorAll('button:enabled')],i=items.indexOf(document.activeElement);
   e.preventDefault();items[(i+dir+items.length)%items.length]?.focus();cue('paper');
  }
  return;
 }
 if(cls!=='journey')return;
 const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1,a:-1,d:1,w:-1,s:1}[e.key];
 if(!d)return;
 e.preventDefault();ret.pick(zones[(zones.indexOf(district(locationId))+d+zones.length)%zones.length]);
 root.querySelector('.point .on')?.focus({preventScroll:true});cue('paper');
});
if(q.get('stage')==='world'&&campaignOpen()){map();if(q.get('open')==='prep'&&locationId===q.get('at')&&fieldOrder.includes(locationId)&&!resume)act('prep')}else title();
const blocked=q.get('locked');
if(!campaignOpen()&&(q.get('stage')==='world'||fieldOrder.includes(blocked)))pop('첫 원정 준비',accessNote(0));
else if(fieldOrder.includes(blocked)&&lockFor(blocked))pop(episode(blocked).title+' · 출전 조건',
 '<p class="journey-lock">'+lockFor(blocked)+'</p>'+button('route','전장 목록','primary'));
else if(q.get('stage')==='world'&&q.get('open')==='deck')act('deck:'+(q.get('card')||''));
else if(['log','album','trials','postcards'].includes(q.get('open'))||campaignOpen()&&['camp','lookout','forge','members','route'].includes(q.get('open')))act(q.get('open'));
