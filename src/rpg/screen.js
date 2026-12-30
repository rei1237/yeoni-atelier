import {atlas as loadAtlas} from '../render/lantern-art.js';
import {starCard} from './stars.js';
import {starPanel} from './stars-view.js';
import {walks,enemySheet,raidForm} from '../render/stride-art.js';
import {allySheets} from '../render/ensemble.js';
import {probe,relative,side,narrative,canStrikeHere} from './pointer.js';
import {scouting} from './scouting.js';
import {routeSeal} from '../game/route-gifts.js';
import {zoneOf} from './access.js';
import {sightings,traitText} from './sighting.js';
import {onArtLoaded,animated} from './reels.js';
import {missionText,objectiveTip} from './operation.js';
import {guide as operationGuide,briefing,escortOrder,relayOrder} from './field-guide.js';
import {exposure,compareArrival} from './exposure.js';
import {vitality} from './vitals.js';
import {trialReport} from './album-view.js';
import {trialState} from './companion-trials.js';
import {combatForecast} from './forecast.js';
import {dealOath,oathTargets} from './oath.js';
import {wardHint,phaseInfo} from './oath-phases.js';
import {starterDeck} from './oath-deck.js';
import {oathSpoils} from './oath-book.js';
import {showOath} from './oath-view.js';
import {secretArt} from './secret-art.js';
import {isPractice,practiceBattle} from './practice.js';
import {attackable,attackPlan,secretTargets,armed,directAttack} from './attack-plan.js';
import {comparePositions,swapLine} from './formation-view.js';
import {fieldOrders,positionOrders} from './field-orders.js';
import {enemyReport} from './enemy-report.js';
import {defeatReason,previewEnd,retryAdvice} from './turn-preview.js';
import {claim,lastClaim} from './claim-seal.js';
import {skillsFor,skillLevel,describeSkill,skillRange,effectCells,radius,techniqueNames} from './techniques.js';
import {createRangePins} from './range-pins.js';
import {rememberWin,recollection,lastWin} from './homecoming.js';
import {currentLetter} from './bookmark.js';
import {encounterEnding} from './field-story.js';
import {jobOf,badgeId,costumedBoss} from './crew.js';
import {glyph} from './glyph.js';
import {encounterIntro} from './intro.js';
import {dispatch} from '../game/engine.js';
import {loadAssetImages} from '../render/assets.js';
import {command,preview,project} from './battle.js';
import {pos,xy,coord,at,reachable,allies,units,tile,cost,vacant,reach} from './board.js';
import {fieldReply,replyAt,clearReply} from '../ui/reactions.js';
import {request,money,requestPayout,portrait} from './requests.js';
import {raider,weakness,attackStyle,tactics} from './raiders.js';
import {names,ultimate} from './actions.js';
import {statNames,passive,growthReceipt,combatLevel} from './growth.js';
import {cam,focus,art,cell,draw as paintField,center,aimCenter} from './paint.js';
import {animate} from './theater.js';
import {save,current,key,pref,sync,data,lockFor,readCafe} from './save4.js';
import {nextBattle,routeNo} from './road.js';
import {fields,difficulties} from './fields.js';
import {gestures,revealAlly,singleClick,zoomCamera} from './gestures.js';
import {terrainNames as tileName,terrainLesson,terrainEffects,explain,extraRange} from './terrain-guide.js';
import {lesson} from './tutor.js';
import {curtainCall,growthPage} from './duel.js';
import {openCompanions} from './companions.js';
import {cue,battleCue,scoreScene,scoreControls} from '../audio/score.js';
const battleStyle=document.createElement('link');
battleStyle.rel='stylesheet';battleStyle.href=new URL('./field-day.css',import.meta.url);
document.head.append(battleStyle);
const commandStyle=battleStyle.cloneNode();
commandStyle.href=new URL('./field-orders.css',import.meta.url);
document.head.append(commandStyle);
const formationStyle=battleStyle.cloneNode();
formationStyle.href=new URL('./formation.css',import.meta.url);
document.head.append(formationStyle);
const forecastStyle=battleStyle.cloneNode();
forecastStyle.href=new URL('./forecast.css',import.meta.url);
document.head.append(forecastStyle);
const query=new URLSearchParams(location.search),practice=isPractice(query);
const mode=query.get('stage'),moonPractice=practice&&mode==='river',title=moonPractice?'서약 모의전':practice?'꽃등 모의전':fields[mode][1];
const $=id=>document.getElementById(id),lab=$('lab'),world=practice?'lab.html?dev=1&stage=title':'lab.html?dev=1&stage=world&at='+mode;
lab.className='battle';lab.dataset.field=mode;document.title=title+' · 연이의 아틀리에';
lab.innerHTML=`<header><div class="field-name"><a href="${world}" aria-label="${practice?'타이틀로':'원정 지도'}">${glyph('map')}</a><h1>${title}</h1></div><div class="mission"><strong id="turn"></strong><div id="clock"></div></div><div id="ground" hidden></div><button id="mooncards" data-op="oath" title="월정서약 (M)" hidden>월정서약</button><div id="time"></div><button data-op="menu" aria-label="전장 메뉴">${glyph('menu')}</button></header>
<figure><aside id="cellInfo" aria-live="polite" hidden style="position:absolute;z-index:10;pointer-events:none;max-width:min(235px,70%);font:600 13px/1.55 var(--game-text);color:white;padding:9px 13px;border:1px solid #efc988;border-radius:10px;box-shadow:0 4px 14px #00152245;word-break:keep-all"></aside><canvas id="board" tabindex="0" aria-label="전장"></canvas>
<div class="lens folded"><button id="lensToggle" data-op="lens" aria-label="축소도와 확대 도구" aria-expanded="false">${glyph('map')}</button><canvas id="mini" aria-label="전장 축소도"></canvas><div><button data-op="out" aria-label="축소">${glyph('out')}</button><button data-op="center" aria-label="아군 중심">${glyph('center')}</button><button data-op="in" aria-label="확대">${glyph('in')}</button></div></div>
<button id="growthOpen" data-op="growth" hidden></button><button id="dispatch" data-op="briefing" hidden></button><div id="fieldOrders" role="group" aria-label="전장 행동"></div><div id="notice" role="status"></div><div id="flash"></div></figure>
<section class="orders"><div id="wings"></div><div id="coach" hidden><img alt="" src="assets/illustrated/portraits/neo_cat.webp"><span aria-live="polite"></span><button data-op="dismiss" aria-label="첫 전투 안내 건너뛰기">안내 끄기</button></div><div id="party"></div><div id="hint" aria-live="polite"></div><div id="opts"></div></section><dialog id="modal"></dialog>`;
const canvas=$('board'),modal=$('modal');
const floating=$('fieldOrders');
let lastOrders='';
const positionMenu=()=>positionOrders(floating,canvas,cam,s,ui);
$('hint').textContent=fields[mode][0]+'의 지형과 동료를 불러오고 있어요.';
try{if(!practice)sync()}catch(e){$('notice').textContent=e.message}
let s=practice?practiceBattle(moonPractice,2,starterDeck()):current(mode),view=s,busy=false,skip=false,ui={};
let priorStars=null,previousCareer=null;
for(const unit of Object.values(s.units)){
 const form=raidForm(unit);
 const sheet=allySheets[form];
 if(sheet){loadAtlas(sheet);loadAtlas('../stride/'+walks[sheet].id)}
 else loadAtlas('../stride/'+enemySheet(form));
}
if(s.operation)for(const role of ['runner','lurker'])loadAtlas('../stride/'+enemySheet('raid_'+role));
const castArt=Object.values(s.units).filter(u=>!u.enemy||costumedBoss(u)).flatMap(u=>
 u.form==='seohanbi_tiger'?['actors/'+u.form]:['actors/'+u.form,'portraits/'+u.form,'badges/'+u.form]);
await Promise.all([loadAssetImages(undefined,{keys:[...art,...castArt,'portraits/yun','expedition/neo','expedition/yeoni','expedition/luna','expedition/yun']}),...['700 18px AtelierReading','700 18px AtelierRound','700 18px AtelierMyeong'].map(font=>document.fonts.load(font,'전투').catch(()=>{}))]);
const lessonKey=key+(practice?'.practice-guide':'.garden-guide');
let coaching=!practice&&mode==='garden'&&!data.career.wins.garden&&s.round===1&&localStorage.getItem(lessonKey)!=='off';
// 전술 시점에서는 선택할 때마다 전장을 움직이지 않는다. 수동 확대와 드래그는 존중한다.
let tactical=localStorage.getItem(key+'.tactical')!=='0';
const overview=()=>tactical&&canvas.clientHeight>=400&&(innerWidth>=1000||!coaching);
let quiet=localStorage.getItem(key+'.stillCamera')==='1'||matchMedia('(prefers-reduced-motion: reduce)').matches;
function stopLesson(){
 coaching=false;
 try{localStorage.setItem(lessonKey,'off')}catch{}
}
const terrainKey=key+(practice?'.practice-terrain':'.terrain-guide');
let read=[],muted=false;
try{
 const stored=JSON.parse(localStorage.getItem(terrainKey));
 if(Array.isArray(stored?.read))read=stored.read;
 muted=stored?.muted===true;
}catch{}
function remember(){
 try{localStorage.setItem(terrainKey,JSON.stringify({read,muted}))}catch{}
}
function coach(){
 const basic=!ui.inspect&&coaching&&lesson(s,ui);
 ui.seenAtSelection??=read.slice();
 const ground=!ui.inspect&&!ui.aiming&&!ui.choice&&!muted&&(!basic||ui.preview&&!ui.action&&!ui.skills)&&terrainLesson(s,ui,ui.seenAtSelection);
 const guide=ground||basic;
 const box=$('coach'),button=box.querySelector('button');
 box.hidden=!guide;
 ui.beacon=guide?.p;
 const p=ui.preview?.p||ui.stops?.[ui.hover||ui.cursor]?.p;
 ui.extra=!ui.preview&&!ui.inspect?extraRange(s,s.units[ui.id],p):null;
 if(!guide||$('wings').childElementCount){box.hidden=true;return}
 box.dataset.step=basic?.step||'terrain';
 button.dataset.op=ground?'terrainOff':'dismiss';
 button.setAttribute('aria-label',ground?'지형 안내 건너뛰기':'첫 전투 안내 건너뛰기');
 button.textContent=ground?'건너뛰기':'안내 끄기';
 const line=ground?'<b>'+tileName[ground.kind]+'</b> '+ground.line:'<b>영냥이</b> '+guide.line;
 if(box.querySelector('span').innerHTML!==line)box.querySelector('span').innerHTML=line;
 if(ground&&!read.includes(ground.kind)){read.push(ground.kind);remember()}
 if(guide.op)lab.querySelector('[data-op="'+guide.op+'"]')?.classList.add('next-step');
}
scoreScene(mode,s.result);
const group=Object.keys(s.units).filter(k=>!s.units[k].enemy);
const icons={attack:'bolt',skills:'crescent',cut:'crescent',heal:'heal',pull:'orbit',break:'paw',bridge:'aura',bind:'aura',meal:'hat',forecast:'tarot',end:'bell',stay:'paw',stats:'luck',wait:'orbit'};
const btn=(op,label,cls='',disabled=false,symbol)=>{
 const which=symbol||op.replace('act:',''),icon=icons[which];
 return '<button data-op="'+op+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+(glyph(which==='invoke'?'secret':which)||(icon?'<img alt="" class="gem" src="assets/illustrated/skills/'+icon+'.webp">':''))+label+'</button>';
};
const artId=u=>u.id==='yun'?'yun':badgeId(u.form);
const face=u=>u.enemy&&u.form==='blue_rabbit'&&u.raid?'<canvas width="240" height="240" data-actor="'+u.id+'" class="foe"></canvas>':u.form==='seohanbi_tiger'?'<i class="foe" style="background-image:url(art/lantern/hanbi.png);background-size:500% 500%"></i>':
 u.enemy&&!costumedBoss(u)?'<i class="foe" style="background-image:url(assets/illustrated/enemies/'+u.form+(u.form==='heukwol_fragment'?'':'_hd')+'.webp)"></i>':'<img alt="" class="face" src="assets/illustrated/portraits/'+artId(u)+'.webp">';
const badge=u=>'<img alt="" class="badge" src="assets/illustrated/portraits/'+artId(u)+'.webp">';
function uniforms(){
 for(const c of lab.querySelectorAll('canvas[data-actor]')){
  const ctx=c.getContext('2d');
  ctx.clearRect(0,0,240,240);animated(ctx,s.units[c.dataset.actor],0,'idle',0,120,218,215);
 }
}
// 동료나 이동 칸을 다시 골라도 고정 사거리는 이번 전투에 남긴다.
const rangePins=createRangePins();
function resetUI(){ui={cursor:ui.cursor||null}}
function pop(html,buttons){
 modal.innerHTML=html+'<footer>'+buttons+'</footer>';
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
const help={scout:'발자국 확인 · 매복 해제 · 방어 +2',bridge:'중앙을 열면 끝까지 건널 수 있어요.',bind:'이동 봉쇄 · 동료가 공격하면 한 칸 연계',cut:'적의 예고를 끊고 공격해요.',pull:'루나 쪽으로 한 칸 당겨요.',wait:'다음 차례까지 방어 +2',pass:'인접한 동료에게 인계해요. 받는 동료의 행동은 남아요.',return:'귀환 지점으로 돌아와요.'};
function forecast(st,p,u){
 const {threats,loss,remaining}=exposure(st,p,u);
 return threats.length?'예고 피해 '+loss+' · HP '+remaining:'예고 밖';
}
function detail(a,u){
 const v=ui.preview.state.units[a.target],ch=a.chance;
 let t='<b>'+names[a.action]+'</b> '+(v?.name||'')+(a.to?' → '+relative(ui.preview.p,a.to):'');
 if(ch?.amount){
  const [n,f]=ch.amount,sign=a.action==='heal'?'+':'−';
  t+=' · 일반 '+ch.N+'% '+sign+n+(ch.F?' / 회심 '+ch.F+'% '+sign+f:' / 회심 휴식');
  if(a.action==='cut')t+='<br>이번 공격 취소';
  if(v.bound&&a.action==='attack')t+=vacant(ui.preview.state,ui.preview.p).length?'<br>한 칸의 인연 · 추가 이동':'<br>인접한 빈칸이 없어요.';
 }else t+=' · '+(help[a.action]||'')+(ch?' 회심 '+ch.F+'%':'');
 return t;
}
import {CROPS} from '../data/farm.js';
const effect=id=>describeMeal(id,s.foodBonus);
import {meals,effect as describeMeal} from '../data/field-meals.js';

import {support} from './bonds.js';
import {canEat} from './provisions.js';
import {canRewind} from './battle.js';
function mealPanel(close){
 if(s.packed){
  const item=meals[s.packed];
  pop('<h2>'+item.name+'</h2><p>'+effect(s.packed)+' · 이동과 보호막은 이번 턴만 유지돼요. 행동은 그대로 남아요.</p>'+
   allies(s).map(u=>btn('serve:'+u.id,u.name+' '+u.hp+'/'+u.maxHp,'',!canEat(u,item))).join(''),close);
 }else{
  const memory=recollection(lastWin(localStorage,data.career.wins),'meal');
  pop('<h2>원정 도시락</h2>'+(memory?'<p>'+memory+'</p>':'')+'<p>농장에서 수확한 작물로 한 가지를 챙길 수 있어요. 한 전투에 한 번, 동료 한 명에게 사용해요.</p>'+
   Object.keys(meals).sort((a,b)=>Number(s.recipes.includes(b))-Number(s.recipes.includes(a))).map(id=>
    btn('pack:'+id,CROPS[id].name+' → '+meals[id].name+' · '+effect(id),'dish',!s.recipes.includes(id))).join(''),close+'<a href="/?dev=1&visit=farm">농장으로</a>');
 }
}
let fieldCenter;
function duel(a,pv,after){
 const target=pv.state.units[a.target];
 const {wings,hint}=combatForecast(ui.id,a,pv,after,face);
 $('wings').innerHTML=wings;
 if(ui.framed!==a){
  ui.framed=a;
  if(overview())fieldCenter??={x:cam.x,y:cam.y};
  const [x,y]=center(pv.p),[tx,ty]=center(pos(target));
  cam.x=(x+tx)/2;cam.y=(y+ty)/2;
  // 예측창으로 세로 칸 수가 줄어들 때, 두 진형이 들어가면 잘리는 쪽을 안으로 당긴다.
  lab.classList.add('dueling');
  const half=canvas.clientHeight*50/cam.size;
  const ys=units(pv.state).map(u=>center(pos(u))[1]);
  if(Math.max(...ys)-Math.min(...ys)+150<=2*half)
   cam.y=Math.max(Math.max(...ys)+65-half,Math.min(cam.y,Math.min(...ys)+half-85));
 }
 return hint;
}
function invokeButton(st,u,ready){
 const art=secretArt(st,u);
 if(!art)return '';
 const price=ready?'HP −'+art.cost:art.reason||'대상 없음';
 return btn('invoke','<span>필살기<small>'+price+'</small></span>','move-order sacred',!ready);
}
const basicSkills=u=>jobOf(u.id)==='yeoni'?(!s.bridge?['bind']:['bridge','bind']):jobOf(u.id)==='neo'?['cut']:jobOf(u.id)==='yun'?['break']:['heal','pull'];
const skillList=u=>basicSkills(u).concat(s.prep.growth===1?skillsFor(u).filter(k=>combatLevel(u)>=skillLevel(k)):[]);
const battleLevel=u=>(combatLevel(u)>u.level?'전장 ':'')+'Lv. '+combatLevel(u);
const progress=u=>'Lv.'+u.level+' · EXP '+u.xp+(combatLevel(u)>u.level?' · '+battleLevel(u):'');
const skillName=u=>['neo','yun'].includes(jobOf(u.id))?'전투 기술':'마법';
const targetCell=a=>a.action==='pull'?a.to:a.target?pos(ui.preview.state.units[a.target]):a.to;
function highlightEffect(){
 const {preview:pv,effectKey:k,choice}=ui;
 if(!pv||!k||ui.inspect)return;
 const marked=choice||pv.actions.find(a=>a.action===k&&targetCell(a)===(ui.hover||ui.cursor));
 ui.effect=effectCells(pv.state,k,marked&&targetCell(marked),pv.state.units[ui.id]);
 if(marked?.action==='pull')ui.effect.push(pos(pv.state.units[marked.target]));
}
// 정보창은 정지 칸, 경로, 예고를 읽기만 한다.
function readGround(p){
 const el=$('ground');
 const stamp=[p,ui.id,s.revision,!!ui.stops,ui.preview?.p].join('/');
 if(el.dataset.stamp===stamp)return;
 el.dataset.stamp=stamp;
 el.hidden=!s.board[p];
 if(el.hidden){el.replaceChildren();return}
 const price=cost(s,p),step=ui.stops?.[p]||(ui.preview?.p===p?ui.preview:null);
 const info=step?'이동 '+step.cost+' / '+s.units[ui.id].move:isFinite(price)?'비용 '+price:'통행 불가';
 el.innerHTML='<b>'+tileName[tile(s,p)]+'</b>'+' <small>'+info+'</small>';
}
function attackHint(){
 const styles=ui.targets.some(p=>raider(at(s,p)));
 const title=styles?['attack','aim','smash'].map(id=>btn('style:'+id,id==='attack'?'일반':tactics[id],
  (ui.style||'attack')===id?'selected-style':'')).join(''):'<b>공격할 적을 고르세요</b>';
 return title+'<br><small>적 선택 → 피해 확인 → 확정 · '+(ui.style&&ui.style!=='attack'?'약점 +2, 그 외 −1':'가리키면 피해 표시')+'</small>';
}
function render(){
 if(busy)return;
 view=s;
 const u=s.units[ui.id],pv=ui.preview,art=u&&secretArt(pv?.state||s,pv?.state.units[u.id]||u);

 const oath=$('mooncards');
 oath.hidden=!s.oath||!!s.result||!oathTargets(s).length;
 const hand=dealOath(s);
 const finalHand=s.round===s.limit&&!!hand;
 oath.disabled=!hand||!!pv;
 oath.textContent=s.oath?.round===s.round?'서약 완료':'월정서약';
 $('turn').textContent=s.round+(s.limit?'/'+s.limit:'')+' 턴';
 $('clock').textContent=missionText(s)+' · 적\u00a0'+units(s).filter(w=>w.enemy).length;
 const level=s.levels.at(-1);
 $('growthOpen').hidden=!level||!!(u||ui.inspect||s.result||s.pendingLink);
 if(level)$('growthOpen').textContent='↑ '+s.units[level.id].name+' Lv.'+level.level+' · 성장 보기';
 $('dispatch').hidden=!s.operation||!!s.result;
 const mission=trialState(s);
 $('dispatch').innerHTML=operationGuide(s)+(mission&&!data.career.trials?.[mission.t.id]?'<small class="trial-badge">'+(mission.acted?'✓ ':'◇ ')+s.units[mission.t.id].name+'의 임무</small>':'');
 $('wings').innerHTML='';
 $('time').innerHTML=btn('rewind',''+(5-s.rewinds),'plain',!canRewind(s));
 $('time').firstChild.title='영냥이의 달빛 되감기 · 남은 횟수 '+(5-s.rewinds);
 const lead=ui.id||group.find(id=>s.units[id].hp&&!s.units[id].acted)||group.find(id=>s.units[id].hp);
 $('time').firstChild.setAttribute('aria-label',$('time').firstChild.title);
 $('party').innerHTML=group.map(id=>{
  const w=s.units[id];
  const head=id===lead;
  const art=secretArt(s,w);
  const lotus=art&&!art.used&&w.hp>art.cost&&!w.acted?'<i class="lotus-ready" title="'+art.name+' · HP −'+art.cost+'">'+glyph('secret')+'</i>':'';
  return btn('unit:'+id,(head?face(w):badge(w))+'<span><b>'+w.name+(w.acted?' ✓':lotus)+'</b>'+(head?'<em>'+battleLevel(w)+'</em>':'')+vitality(w)+'<small>'+(w.hp?w.hp+' / '+w.maxHp:'이탈')+'</small></span>',(head?'captain ':'')+(id===ui.id?'on':''),!w.hp||s.phase!=='player');

 }).join('');
 let hint='',opts='',cancel=btn('cancel','취소');
 ui.targets=[];ui.projection=ui.escort=null;ui.range=ui.zones=ui.effect=ui.effectKey=null;
 if(s.result){
  hint='전투 종료 · '+s.round+'라운드';opts=btn('result','결과 보기','primary')+btn('retry','재도전');
 }else if(s.pendingLink){
  ui.targets=s.pendingLink.cells;
  hint='<b>한 칸의 인연</b> · '+s.units[s.pendingLink.id].name+'의 추가 이동 칸을 골라 주세요.';
  opts=ui.targets.map(p=>btn('link:'+p,relative(pos(s.units[s.pendingLink.id]),p),'accent')).join('')+btn('link','그대로 있기');
 }else if(ui.inspect){
  const st=pv?.state||s,w=st.units[ui.inspect],i=st.intents.find(i=>i.id===w.id);
  ui.zones=rangePins.zones(st,w);
  const ready=pv?.actions.filter(a=>a.target===w.id)||[];
  const hits=i?.hits.filter(h=>h.amount!==null)||[];
  const impact=hits.map(h=>h.amount?'피해 '+(h.loss??h.amount)+(h.counter?' · 아군 반격 '+h.counter.amount:''):'회피').join(' / ');
  const wave=st.operation?.waves.find(v=>v.source===w.id&&v.status==='waiting');
  const trait=weakness(w)||(w.move?'이동 '+w.move+'칸':'고정형');
  const barrier=wardHint(st,w);
  const rule=barrier||(st.prep.traits===1?traitText(st,w):wave?wave.round+'턴 증원 신호':'');
  const next=i?(i.retargeted?'재조준 · '+at(st,hits[0].p).name:narrative(st,i.reason))+' · '+(i.route.length?i.route.length+'칸 이동':'제자리')+' · '+(hits.length?impact:i.fallbackCells?.length?'사거리 안으로 들어오면 공격':'공격 없음'):'이번 턴 공격 없음';
  hint='<div class="enemy-brief"><span class="inspected">'+face(w)+'</span><div><b>'+w.name+(w.level?' Lv.'+w.level:'')+'</b>　HP '+w.hp+'/'+w.maxHp+
   '　공격 '+w.atk+' · 방어 '+w.def+' · 사거리 '+reach(st,w)+
   vitality(w,'enemy-life')+'<b>'+(barrier?'결계':trait)+'</b>'+(rule?'　'+rule:'')+'<br>'+next+
   '<div class="enemy-legend"><span>제자리</span><span>이동 후 추가</span><span>이번 공격</span></div></div></div>'+claim(st,w);
  const pinned=rangePins.has(w.id);
  const pin='<button data-op="pinRange" aria-pressed="'+pinned+'">'+(pinned?'고정 해제':'사거리 고정')+'</button>';
  const reposition=pv&&!canStrikeHere(ui,w.id)&&ui.reachableEnemies?.includes(pos(w));
  opts=(ready.length?btn('target','상대하기','accent'):'')+(ready.some(a=>a.action==='attack')&&raider(w)?btn('compare','피해 비교'):'')+(reposition?btn('move','이동 다시 선택'):'')+pin+cancel+(!ready.length&&s.prep.traits===1?btn('tale','대처법'):'')+btn('forecast','전체 예고');
 }else if(!u){
  const last=s.history.at(-1)?.events.at(-1);
  const effect=terrainEffects(s,s.history.at(-1)?.events||[]).map(row=>row[1]).join(' · ');
  const reply=s.history.at(-1)?.events.find(e=>e.reaction&&s.units[e.id].enemy);
  const summary=reply&&last?.kind!=='round'?report(reply):enemyReport(s);
  const comment=summary&&!effect&&lastClaim(s);
  hint=moonPractice&&!s.commandLog.length?'<b>월정서약 · 모의전</b><br>수문을 열고 카드 세 장을 연계해 청토끼를 이기세요.':practice&&!s.commandLog.length?'<b>연이를 선택하고 필살기를 눌러 보세요.</b><br>모의전은 카페와 원정 기록에 남지 않아요.':ui.note||(last?.kind==='rewind'?report(last):summary?'<b>'+summary+'</b>'+(comment||'<br>'+(effect||'동료를 누르고 행동을 정하세요.')):effect||'<b>동료를 선택하세요</b><br>'+(s.prep.retarget?'동료를 고르면 이동할 칸과 적의 조준 범위가 보여요.':'붉은 표식은 이번 턴에 공격받는 칸이에요.'));
  // 대화를 건너뛰거나 영냥이가 없는 부대에도 첫 행동 전에 귀환 조건을 알린다.
  if(s.operation?.blockade&&!s.commandLog.length&&!ui.note)
   hint='<b>월정서약 · '+(s.operation.pairedSeal?'두 지휘관에게 한 번씩 대응':'같은 지휘관에게 2회 대응')+'</b><br>지휘관 한 명을 쓰러뜨려도 귀환로가 열려요.';
  const boss=s.operation?.kind==='boss'&&s.units[s.oath?.target],phase=boss&&phaseInfo(s,boss);
  if(phase?.locked&&!ui.note&&(!s.commandLog.length||wardHint(s,boss))){
   const guide=wardHint(s,boss)||'월정서약에서 예고에 맞는 카드를 골라 결계를 푸세요.';
   hint='<b>'+boss.name+' · '+phase.name+' '+phase.number+'/'+phase.total+'</b><br>'+guide;
  }
  if(finalHand)hint='<b>마지막 턴 · 월정서약을 쓸 수 있어요</b><br>마지막 동료가 행동하기 전에 카드를 펼치세요.';
  opts=(s.operation&&sightings(s).length?btn('recon','작전 퀴즈','plain'):btn('guide','안내','plain'))+(!practice&&(!s.commandLog.length||s.packed)?btn('meal',s.ate?'사용함':s.packed?'먹기':'도시락',s.packed?'accent':'',s.ate):'')+btn('forecast','위험 보기')+btn('end','턴 종료','primary');
 }else if(u.acted){
  hint=u.name+' · 행동 완료 · '+progress(u)+'<br>'+u.finisher+' · '+forecast(s,pos(u),u);
  opts=cancel+btn('end','턴 종료');
 }else if(!pv){
  hint='<b>'+u.name+'</b> '+progress(u)+' · 이동 '+u.move+' · '+(art?art.name:'회심 '+u.finisher)+'<br>'+(ui.note||'발자국이나 청록색 모서리가 있는 칸으로 이동할 수 있어요.');
  opts=btn('stay','제자리 행동','accent')+btn('stats','능력치')+cancel;
  if(finalHand&&allies(s).filter(v=>!v.acted).length===1&&!ui.aiming)hint='<b>마지막 행동 · '+u.name+'</b><br>월정서약은 이동을 확정하기 전에 쓸 수 있어요.';
  if(practice&&u.id==='yeoni'&&!s.commandLog.length&&!ui.moving)hint='<b>필살기 · '+art.name+'</b><br>HP '+art.cost+'를 써서 여러 적을 함께 공격해요.';
  if(ui.aiming){
   ui.targets=ui.aiming==='secret'?ui.reachableSecrets:ui.reachableEnemies;
   hint=ui.aiming==='secret'?'<b>'+art.name+' · HP −'+art.cost+'</b>　적을 선택하세요.<br>'+(practice&&u.id==='yeoni'&&!s.commandLog.length?'정면의 붉은 목도리를 두른 청토끼를 눌러 보세요.':art.desc):attackHint();
   opts=cancel;
  }else if(!ui.moving)opts=btn('aimEnemy','공격','accent',!ui.reachableEnemies.length)+invokeButton(s,u,ui.reachableSecrets.length)+opts;
 }else{
  const v=pv.state.units[u.id],choices=pv.actions,selected=ui.choice;
  const danger=forecast(pv.state,pv.p,v);
  const k=selected?.action||ui.action||(ui.skills?skillList(u).find(k=>choices.some(a=>a.action===k))||skillList(u)[0]:'attack');
  ui.range=skillRange(pv.state,v,k);
  ui.effectKey=k;highlightEffect();
  const part='이동 비용 '+pv.cost+'/'+u.move+' · '+danger;
  if(selected){
   const after=project(pv,ui.id,selected);
   ui.projection=after;
   const risk=forecast(after,pos(after.units[ui.id]),after.units[ui.id]);
   const change='이동 비용 '+pv.cost+' · '+(danger===risk?risk:danger+' → '+risk);
   hint=detail(selected,u)+'<br><small>'+change+' · 남은 행동 '+allies(s).filter(w=>!w.acted&&w.id!==u.id).length+'</small>';
   if(selected.chance?.amount&&s.units[selected.target]?.enemy)hint=duel(selected,pv,after);
   if(selected.action==='swap')hint=swapLine(after,ui.id,selected.target);
   if(selected.action==='pass'&&pv.state.operation?.carrier===ui.id){
    const relay=relayOrder(after,selected.target);
    if(relay)hint='<b>'+after.units[selected.target].name+'에게 인계 · '+relay.title+'</b><br><small>'+
     relay.hint+(relay.win?'':' · '+u.name+' '+risk)+'</small>';
   }
   ui.targets=[targetCell(selected)].filter(Boolean);
   const positions=ui.attackTarget&&ui.positions?.length>1?btn('positions','자리 비교 '+ui.positions.length,'stance-open'):'';
   opts=cancel+positions+btn('confirm',selected.secret?'발동 · HP −'+selected.secret.cost:names[selected.action]+' 확정','primary'+(selected.secret?' release':''));
  }else if(ui.aim){
   const list=choices.filter(a=>targetCell(a)===ui.aim);
   ui.targets=[ui.aim];
   hint='<b>'+(at(pv.state,ui.aim)?.name||relative(pv.p,ui.aim))+'</b> · 사용할 기술을 골라 주세요.';
   opts=list.map(a=>btn('choice:'+choices.indexOf(a),a.secret?a.secret.name+' · HP −'+a.secret.cost:names[a.action],'accent')).join('')+cancel;
  }else if(ui.action){
   const list=choices.filter(a=>a.action===ui.action);
   ui.targets=list.map(targetCell);
   const helpText=k==='swap'?'자리를 바꿀 동료를 고르세요. 그 동료는 아직 행동할 수 있어요.':techniqueNames[k]?describeSkill(k):help[k]||'표시된 대상을 선택하세요.';
   hint='<b>'+names[k]+' · '+radius(pv.state,v,k)+'칸</b>　'+part+'<br>'+(list.length?helpText+' · 금색 사거리 / 하늘색 효과':'지금은 대상이 없어요. 취소하면 다시 선택할 수 있어요.');
   if(k==='secret')hint='<b>'+art.name+' · HP −'+art.cost+'</b>　'+art.range+'칸 이내<br>'+art.desc;
   if(k==='attack'&&list.length)hint=attackHint();
   opts=list.map(a=>{
    const target=s.units[a.target],hit=styled(a);
    const effect=hit.chance?.amount?.[0];
    return btn('choice:'+choices.indexOf(a),'<span>'+(target?.name||names[k])+'<small>'+relative(pv.p,targetCell(a))+(effect?' · '+(k==='heal'?'회복 ':'피해 ')+effect:'')+'</small></span>','move-order');
   }).join('')+cancel;
  }else{
   const can=k=>choices.some(a=>a.action===k);
   const wait=!ui.skills&&pv.state.operation?.carrier===u.id&&choices.find(a=>a.action==='wait');
   const escort=wait&&escortOrder(s,project(pv,u.id,wait),u.id);
   ui.escort=escort;
   const msg=ui.skills?({neo:'종지기나 우두머리에 인접해 예고 취소',yun:'인접한 적의 방어 감소 · 이동 봉쇄',yeoni:!s.bridge?'세 칸 안의 적 이동 봉쇄':'중앙을 잇거나 적 이동 봉쇄',luna:'두 칸 이내 회복 · 두 칸 거리에서 당기기'})[jobOf(u.id)]:
    can('pass')?(pv.state.operation?.carrier===u.id?(pv.state.operation.kind==='cargo'?'수송':'호위')+' 인계 가능':'열쇠 전달 가능'):tileName[tile(s,pv.p)]+(support(pv.state,v)?' · 인연 '+support(pv.state,v):'');
   ui.targets=[...new Set(choices.filter(a=>a.action===k).map(targetCell).filter(Boolean))];
   const actionButton=k=>{
    if(k==='wait'&&escort)return btn('act:wait','<span>'+escort.label+'<small>'+escort.note+'</small></span>','move-order '+(escort.win?'primary exit-order':'guard-order'),false,escort.win?'flag':'wait');
    const resting=techniqueNames[k]&&v.skillRest>=s.round;
    const r=radius(pv.state,v,k);
    const note=resting?'재사용 대기':!can(k)?'대상 없음':k==='wait'?'방어 +2':r?r+'칸':'즉시 사용';
    const label=k==='pass'&&pv.state.operation?.carrier===u.id?'인계':names[k];
    return btn('act:'+k,'<span>'+label+'<small>'+note+'</small></span>','move-order '+(k==='wait'?'guard-order':can(k)?'strike-order':''),resting||!can(k));

   };
   if(pv.win){hint='귀환 지점에 도착했어요.';opts=cancel+btn('act:return','귀환','primary')}
   else if(ui.skills)hint='<b>'+skillName(v)+'</b> · '+msg+'<br>기술을 고르면 사거리와 대상이 표시돼요.';
   else if(escort)hint='<b>'+escort.title+'</b><br>'+(ui.note||escort.hint);
   else hint='<b>'+part+'</b><br>'+(ui.note||msg)+' · 사거리 '+reach(pv.state,v)+'칸';
   if(!pv.win)opts=ui.skills?skillList(u).map(actionButton).join('')+cancel:
    (escort?.win?actionButton('wait'):'')+actionButton('attack')+invokeButton(pv.state,v,can('secret'))+btn('skills','<span>'+skillName(u)+'<small>기술 선택</small></span>','move-order skill-order')+(can('scout')?actionButton('scout'):'')+(can('pass')?actionButton('pass'):'')+
    (can('swap')?btn('act:swap','<span>교대<small>자리 바꾸기</small></span>','move-order exchange-order'):'')+(escort?.win?'':actionButton('wait'))+cancel;
  }
 }
 ui.pins=rangePins.overlay(ui.projection||pv?.state||s);
 if(ui.pins&&!u&&!ui.inspect&&!s.pendingLink&&!s.history.length&&!ui.note)
  hint='<b>동료를 선택하세요</b><br>보라색 ◆는 고정한 사거리, 빨간 칸은 이번 공격이에요.';
 $('hint').innerHTML=hint;$('opts').innerHTML=opts;uniforms();
 if(rangePins.count){
  const info=$('opts').querySelector('[data-op=forecast]');
  if(info){
   info.textContent='범위 '+rangePins.count;
   info.title='적 '+rangePins.count+'명 사거리 고정 · 공격 예고와 전체 해제';
   info.setAttribute('aria-label',info.textContent+' · '+info.title);
  }
 }
 const current=u&&!u.acted&&!s.result&&!s.pendingLink&&!ui.inspect?(pv||ui.here):null;
 const menu=current&&!(ui.aiming||ui.action&&!ui.choice)?fieldOrders(s,ui,current,skillList(u),pv?pv.actions.filter(a=>a.action==='attack'):ui.reachableEnemies):'';
 if(lastOrders!==menu){
  floating.innerHTML=menu;lastOrders=menu;
 }
 coach();
 lab.classList.toggle('dueling',!!$('wings').innerHTML);
 if(fieldCenter&&!$('wings').innerHTML){Object.assign(cam,fieldCenter);fieldCenter=null}
 const looking=ui.inspect||ui.id;
 displayProbe(ui.hover||ui.cursor);
 const cursor=ui.inspect?pos(s.units[ui.inspect]):ui.cursor||pv?.p||(ui.id&&pos(u));
 canvas.setAttribute('aria-label',cursor?(at(s,cursor)?.name||tileName[tile(s,cursor)]):'전장');
 readGround(pv?.p||ui.hover||ui.cursor||ui.ground||ui.beacon||(looking&&pos(s.units[looking])));
 draw(canvas,s,ui);
 positionMenu();
 if(ui.reply){
  const w=s.units[ui.reply],[x,y]=center(pos(w));
  const reply=fieldReply(w,s);
  if(floating.childElementCount&&floating.style.visibility==='visible')floating.querySelector('strong').textContent=reply;
  else replyAt(canvas,cam.left+x*cam.size/100,cam.top+(y-91)*cam.size/100,reply,pref.reduce);
  positionMenu();
  if(!pref.reduce)document.querySelector('#party .on :is(.face,.badge)')?.animate([{translate:'0 0'},{translate:'0 -4px'},{translate:'0 0'}],{duration:280});
  ui.reply=null;
 }
 scheduleFlow();
}
function select(id){
 resetUI();ui.id=id;
 if(overview())revealAlly(cam,canvas.getBoundingClientRect(),center(pos(s.units[id])));
 else focus(pos(s.units[id]));
 if(ui.cursor)ui.cursor=pos(s.units[id]);
 const w=s.units[id];
 if(!w.acted){
  ui.stops=reachable(s,w).stops;
  ui.here=preview(s,id,pos(w));
  ui.reachableEnemies=attackable(s,id,ui.stops);
  ui.reachableSecrets=secretTargets(s,id,ui.stops);
 }
 cue('ally');
 if(coaching&&!w.acted&&!overview()){
  const p=lesson(s,ui).p;
  if(p){const [x,y]=center(p);cam.x=(cam.x+x)/2;cam.y=(cam.y+y)/2}
 }
}
// 하단 명령의 개수가 줄어도 재생 중 전장 크기와 발 위치가 바뀌지 않게 한다.
const orders=$('opts').closest('.orders');
function holdOrders(){
 orders.style.height=orders.getBoundingClientRect().height+'px';
}
function releaseOrders(){orders.style.removeProperty('height')}
window.addEventListener('resize',releaseOrders);
let walking=false;
async function destination(p){
 const pv=preview(s,ui.id,p);
 if(!pv||busy)return;
 cue('move');
 ui.moving=ui.aiming=false;ui.style='attack';
 floating.replaceChildren();lastOrders='';
 ui.note=null;ui.hover=null;ui.skills=false;ui.choice=ui.action=ui.aim=null;
 if(pv.path.length&&!pref.reduce){
  holdOrders();busy=walking=true;skip=false;
  $('cellInfo').hidden=$('coach').hidden=true;
  $('hint').textContent='이동 중 · '+pv.cost+' / '+s.units[ui.id].move;
  $('opts').innerHTML=btn('cancel','이동 취소');
  // 원본과 명령 기록은 확정 때까지 보존한다. 연출은 별도 복제본에서만 한다.
  const event={kind:'move',id:ui.id,path:pv.path};
  try{
   await animate(structuredClone(s),[event],{
    paint:fx=>draw(canvas,s,{route:[pos(s.units[ui.id]),...pv.path]},fx),
    hint:()=>{},report,pref,skip:()=>skip||!walking
   });
  }finally{releaseOrders();busy=false}
  if(!walking){select(ui.id);render();return}
  walking=false;
 }
 ui.preview=pv;ui.stops=null;ui.chosenCell=p;if(ui.cursor)ui.cursor=p;
 render();
}
function styled(a){
 if(a.action!=='attack'||!ui.style||ui.style==='attack')return a;
 return attackStyle(a,s.units[a.target],ui.style)||a;
}
function execute(a){
 if(!a||!ui.preview||busy||s.result)return;
 const move=styled(a);
 return send(command(s,ui.id,ui.preview.p,move.action,move.target,move.to));
}
// 마우스로 가리킨 자리와 실제 명령을 일치시킨다. 선택·이동·자세가 바뀌면 다시 계산한다.
function quickPlan(target){
 const last=ui.quick;
 if(last&&last.state===s&&last.target===target&&last.style===ui.style&&last.pv===ui.preview)return last.plan;
 const plan=directAttack(s,ui,target);
 ui.quick={state:s,target,style:ui.style,pv:ui.preview,plan};
 return plan;
}
function previewAttack(target){
 const plan=quickPlan(target);
 if(!plan){cue('bad');return render()}
 const {action}=plan.choice;
 selectAttack(target,plan.preview.p,action);
 return render();
}
function selectAttack(target,p,style=ui.style){
 const plan=attackPlan(s,ui.id,target,p,style);
 if(!plan){ui.note='이번 이동으로는 닿지 않아요. 적을 길게 눌러 상태를 확인하세요.';cue('bad');return false}
 Object.assign(ui,plan,{hover:null,inspect:null,stops:null,action:'attack',aim:null,aiming:false,skills:false,moving:false,style:plan.choice.action,framed:null,note:null});
 if(ui.cursor)ui.cursor=pos(s.units[target]);
 cue('target');return true;
}
function chooseAction(a){
 if(!a)return;
 if(a.action!=='attack'&&a.action!=='secret'&&a.target)cue('target');
 if(a.action==='secret')selectAttack(a.target,ui.preview.p,'secret');
 else if(a.action==='attack'){
  if(armed(ui))return previewAttack(a.target);
  selectAttack(a.target,ui.preview.p);
 }
 else if(a.target){ui.action=a.action;ui.choice=a;ui.aim=null;ui.hover=null}
 else return execute(a);
 render();
}
function choose(k){
 ui.style='attack';
 const list=ui.preview.actions.filter(a=>a.action===k);
 ui.action=k;ui.choice=list.length===1&&!radius(ui.preview.state,s.units[ui.id],k)?list[0]:null;
 if(list.length===1&&(['wait','return','scout','bridge'].includes(k)||ui.choice))execute(list[0]);
}
function back(){
 clearReply();
 ui.framed=null;
 ui.hover=null;ui.note=null;
 if(ui.inspect){ui.inspect=null}
 else if(ui.attackTarget){
  const {id,chosenCell}=ui;select(id);
  if(chosenCell){
   ui.preview=preview(s,id,chosenCell);ui.chosenCell=chosenCell;ui.stops=null;
  }
 }
 else if(ui.moving||ui.aiming){ui.style='attack';ui.moving=ui.aiming=false;ui.note=null}
 else if(ui.choice){ui.choice=null;if(['wait','scout','return'].includes(ui.action))ui.action=null}
 else if(ui.action||ui.aim)ui.action=ui.aim=null;
 else if(ui.skills)ui.skills=false;
 else if(ui.preview)select(ui.id);
 else resetUI();
}
function tap(p){
 clearReply();
 if(busy||s.result||modal.open)return;
 if(!s.board[p]){cue('bad');return}
 ui.ground=p;ui.hover=null;
 const w=at(ui.preview?.state||s,p);
 if(ui.inspect){const same=ui.inspect===w?.id;ui.inspect=null;render();if(same||!w?.enemy&&!ui.stops?.[p])return}
 if(s.pendingLink){if(s.pendingLink.cells.includes(p))send({type:'link',to:p});else cue('bad');return}
 if(ui.choice&&targetCell(ui.choice)===p){
  if(ui.choice.secret)return $('opts').querySelector('[data-op="confirm"]')?.focus({preventScroll:true});
  return execute(ui.choice);
 }
 if(ui.attackStops?.has(p)){selectAttack(ui.attackTarget,p);return render()}
 if(w?.enemy&&ui.id&&!s.units[ui.id].acted&&(!ui.action||ui.action==='attack')&&!ui.skills){
  if(armed(ui)&&ui.targets.includes(p))return previewAttack(w.id);
  if(!canStrikeHere(ui,w.id)||!selectAttack(w.id,ui.preview?.p))ui.inspect=w.id;
  return render();
 }
 if(w?.enemy&&(!ui.action||!ui.targets.includes(p)||ui.choice)){
  ui.inspect=w.id;ui.reply=null;cue('target');
 }else if(ui.preview&&ui.targets.includes(p)){
  const list=ui.preview.actions.filter(a=>targetCell(a)===p&&(!ui.action||ui.action===a.action));
  if(list.length===1)return chooseAction(list[0]);
  else if(list.length){ui.action=null;ui.aim=p}
 }else if(ui.preview&&p===ui.preview.p)back();
 else if(ui.preview){cue('bad');ui.note='우클릭이나 취소로 이동할 칸을 다시 고르세요.'}
 else if(ui.stops?.[p])destination(p);
 else if(w&&!w.enemy){select(w.id);ui.reply=w.id}

 else if(ui.id&&preview(s,ui.id,p))destination(p);
 else{
  const note=tileName[tile(s,p)]+' · '+probe(s,ui,p).body;
  if(ui.preview)select(ui.id);
  if(ui.id)cue('bad');
  ui.note=note;
 }
 render();
}
function report(e){
 const w=s.units[e.id],target=s.units[e.target]?.name||'';
 switch(e.kind){
  case 'oath':return (e.burst?'달꽃만개':e.art||'월정서약')+' → '+target+' · 피해 '+e.amount+(e.imprint?' · '+e.imprint:'')+(e.shield?' · 전원 보호 +'+e.shield:'')+(e.countered?' · 대응 성공':'');
  case 'incident':return narrative(s,e.text);
  case 'arrival':return w.name+' 등장';
  case 'talk':return '<b>'+w.name+'</b>　'+e.a+'<br><b>'+s.units[e.other].name+'</b>　'+e.b;
  case 'rewind':return '<b>영냥이</b> 한 수 전으로 돌아왔다. · '+e.left+'회 남음';
  case 'meal':return w.name+' · '+meals[e.crop].name+' 사용';
  case 'pack':return meals[e.crop].name+' 준비';
  case 'action':return e.secret?w.name+' · '+e.secret.name+' · HP −'+e.secret.cost:w.name+' · '+names[e.action]+' '+target+' '+(e.to?side(s,e.to):'')+(e.chance?' · 회심 '+e.chance.F+'% '+(e.rank?ultimate(w,e.action)+' “'+e.line+'”':'일반'):'');
  case 'xp':return w.name+' +'+e.amount+' EXP';
  case 'level':return w.name+' Lv.'+e.level+'<br>'+statNames.map((k,i)=>e.after[i]>e.before[i]?'<em>'+k+' '+e.before[i]+' → '+e.after[i]+'</em>':'').filter(Boolean).join(' · ')+'<br>'+(e.learned?'기술 습득 · '+names[e.learned]:e.level===3?'특성 습득 · '+passive[w.id]:'');
  case 'hit':return w.name+(e.counter?' 반격':'')+(e.retargeted?' 재조준':'')+' → '+target+' · 피해 '+e.amount+(e.guarded?' · 방어 '+e.guarded:'')+(e.absorbed?' · 보호막 '+e.absorbed:'');
  case 'heal':case 'shield':return w.name+' → '+target+' '+(e.kind==='shield'?'보호막 ':'+')+e.amount;
  case 'miss':return w.name+(e.dodge?' · 수풀 회피':' 빗나감');
  case 'gate':return w.name+' · 수문 개방';
  case 'take':case 'drop':return w.name+' · 열쇠 '+(e.kind==='drop'?'낙하':'획득');
  case 'move':return w.name+' '+e.path.length+'칸 이동';
  default:return '';
 }
}
function growthRow(id){
 const u=s.units[id],levels=s.levels.filter(e=>e.id===id);
 const {fresh,total,active,bonus}=growthReceipt(s,id);
 const saved=s.initialProfile?.[id];
 const level=fresh?u.level:saved?.level??1,xp=fresh?u.xp:saved?.xp??0;
 const line=!fresh?(s.result==='win'?'이미 받은 보상':'저장된 경험치 유지'):
  total?[active?'활동 +'+active:'',bonus?'첫 승리 +'+bonus:''].filter(Boolean).join(' · '):'최고 레벨';
 const condition=u.hp?'HP '+u.hp:'이탈';
 const head=badge(u)+'<span><strong>'+u.name+'　Lv.'+level+'</strong> <small>'+(level===30?'MAX':xp+'/100')+'</small>'+
  '<span class="xp"><i style="width:'+(level===30?100:xp)+'%"></i></span><small>'+condition+' · '+line+'</small></span><b>'+(total?'EXP +'+total:'')+'</b>';
 if(!fresh||!levels.length)return '<div class="growth">'+head+'</div>';
 return '<details><summary class="growth">'+head+'</summary>'+
  levels.map(e=>'<p>'+report(e)+'</p>').join('')+'</details>';
}
function result(){
 const won=s.result==='win',reason=defeatReason(s);
 if(practice)return pop('<h2>모의전 · '+(won?'승리':s.result==='quit'?'철수':'패배')+'</h2><p>'+s.round+'턴　'+(reason||'')+'</p><p>모의전 결과는 원정 기록에 남지 않아요. 다른 배치와 필살기도 시험해 보세요.</p>',
  (canRewind(s)?btn('rewind','되감기'):'')+btn('retry','다시 도전','primary')+'<a href="'+world+'">타이틀로</a>');
 const dest=won&&nextBattle(data.career.wins),lock=dest&&lockFor(dest);
 const payout=requestPayout(readCafe(),s);
 const notice=({detached:'출전한 카페에서만 사례금과 보급을 받을 수 있어요.',waiting:'카페가 영업 준비 상태일 때 의뢰 보상을 받을 수 있어요.',paid:'이 의뢰의 사례금과 보급은 이미 받았어요.'})[payout]||'';
 const client=request(mode);
 const pay=payout==='ready'?'<span class="resident-line">'+portrait(client.face)+'<span><b>'+client.client+' · 의뢰 성공</b>'+client.thanks+'</span></span>'+
  '<span class="request-pay">귀환 시 +'+money(client.gold)+' · '+routeSeal(zoneOf(mode)).name+' 1개 · 보급 상자 1개</span>':notice?'<span>'+notice+'</span>':'';
 const reward=lock?routeNo(dest)+'전 출전 조건 · '+lock:pay?'':group.some(id=>growthReceipt(s,id).fresh)?'동료의 성장을 저장했어요.':'첫 승리의 성장은 이미 반영됐어요.';
 const next=retryAdvice(s)||(canRewind(s)?'직전의 한 수를 되돌리거나 같은 배치로 다시 도전할 수 있어요.':'부대를 다시 꾸리려면 원정 지도로 돌아가세요.');
 pop('<div class="outcome '+(won?'victory':'retreat')+'">'+glyph(won?'flag':'moon')+'<h2>'+title+' · '+(won?'승리':s.result==='quit'?'철수':'패배')+'</h2></div>'+
 '<p class="epilogue"><b>'+difficulties[s.difficulty]+' · '+s.round+'턴</b>　'+(reason?reason+' ':'')+encounterEnding(mode,s.result,data.career,next,currentLetter(localStorage))+'</p>'+trialReport(s)+
 starPanel(data.career,mode,s,priorStars)+
 '<div class="growth-list">'+group.map(growthRow).join('')+'</div>'+(s.levels.length?btn('growth','레벨 업 기록 보기','level-review'):'')+
 '<p class="prize">'+(won?pay+reward+(previousCareer?oathSpoils(data.career,mode,previousCareer):'')+(mode==='river'?'<span>다음 출전부터 청토끼가 첫 턴을 정찰해 줘요.</span>':''):'이번 전투의 성장은 저장되지 않아요.')+'</p>',
 (canRewind(s)?btn('rewind','되감기 '+(5-s.rewinds)):'')+btn('retry','재도전')+
 (dest&&!lock?'<a href="lab.html?dev=1&stage=world&at='+dest+'&open=route">이야기 '+routeNo(dest)+'전</a>':'')+
 '<a href="'+world+'">원정 지도</a>'+'<a class="primary" href="./?dev=1&visit=home&story=return">카페로 귀환하기</a>');
 curtainCall(modal,s,group);
}
function confirmEnd(){
 const plan=previewEnd(s);
 if(!plan)return;
 const title=plan.lost?'이대로 마치면 패배해요':plan.result==='win'?'이대로 마치면 승리해요':
  plan.out?'동료 '+plan.out+'명이 이탈해요':'턴을 마칠까요?';
 const cards=plan.party.map(({id,hp,after,waiting})=>{
  const u=s.units[id];
  return '<div class="turn-ally'+(!after?' fallen':'')+'">'+badge(u)+'<b>'+u.name+'</b>'+
   vitality(u,'turn-vita',after)+'<span>'+hp+' → <strong>'+(after||'이탈')+'</strong></span><small>'+(waiting?'대기 방어 +2':'행동 완료')+'</small></div>';
 }).join('');
 pop('<div class="end-turn"><h2>'+title+'</h2>'+
  (plan.advice?'<p class="turn-advice'+(plan.lost?' danger':'')+'">'+plan.advice+'</p>':'')+
  '<div class="turn-caption">적 차례 후 예상 HP<span>'+plan.waiting+'명 대기</span></div>'+
  '<div class="turn-party">'+cards+'</div>'+
  (plan.responses.length?'<p class="turn-replies">'+plan.responses.map(report).join('<br>')+'</p>':'')+'</div>',
  btn('close',plan.lost?'다시 선택':'취소',plan.lost?'primary':'')+btn('do:end','턴 종료',plan.lost?'':'primary'));
}
function panel(op){
 const close=btn('close','닫기');
 if(op==='meal')mealPanel(close);
 if(op==='result')result();
 if(op==='rewind'&&canRewind(s))pop('<h2>영냥이의 달빛 되감기</h2><p>직전 결정을 취소하고 그 뒤에 일어난 일도 되돌려요. 남은 횟수 '+(5-s.rewinds)+'/5</p>',close+btn('do:rewind','되감기','primary'));
 if(op==='terrain'){
  const rows=s.history.flatMap(h=>terrainEffects(s,h.events));
  const list=Object.keys(s.board).filter(p=>explain(s,p)).filter((p,i,a)=>a.findIndex(q=>tile(s,q)===tile(s,p)&& (p===s.objective.ground)===(q===s.objective.ground))===i);
  pop('<h2>지형 수첩</h2><p>길게 누르거나 방향키로 가리킨 뒤 I를 눌러라. '+objectiveTip(s)+'</p>'+
   list.map(p=>'<p><b>'+side(s,p)+' '+(s.objective.ground===p?'열쇠':tileName[tile(s,p)])+'</b> · '+explain(s,p)+'</p>').join('')+
   '<h3>본 안내</h3><p>'+(read.map(k=>tileName[k]).filter(Boolean).join(' · ')||'아직 없음')+'</p><h3>이번 전투의 회복·회피·개통</h3><p>'+(rows.map(row=>row[1]).join('<br>')||'아직 없음')+'</p>',
   close+btn('terrainOn','지형 안내 다시 보기','accent')+btn('terrainOff','건너뛰기'));
 }
 if(op==='guide')pop('<h2>전술 안내</h2><p>'+objectiveTip(s)+' 이동하기 전에 칸을 가리키면 조준한 적과 도착 후의 예상 체력을 볼 수 있어요. 연화 나루의 열쇠는 수문을 여는 데 써요. 돌다리와 덩굴길도 이용할 수 있어요.</p><p>발자국이나 청록색 모서리가 있는 칸을 눌러 이동하세요. 붉은 칸은 이동할 수 있어도 공격받을 수 있어요. 금빛 점선은 사거리, 밝은 테두리는 대상, 하늘색은 효과가 닿는 칸이에요. 적을 누르면 이동 경로와 붉게 표시한 공격 칸이 보여요. HP는 회심 없이 적의 다음 공격까지 받은 예상치예요.</p>'+(s.prep.secret?'<p>필살기는 동료마다 전투 중 한 번, 최대 HP의 25%를 올림해 소모해요. HP가 1 이상 남아야 해요. 대상을 고른 뒤 발동을 눌러야 소모돼요.</p>':'')+'<p> 달빛 되감기는 전투마다 5회 쓸 수 있어요.</p><p>드래그로 이동하고 휠이나 두 손가락으로 확대하세요. 축소도를 누르면 해당 위치로 이동해요.</p>'+
 '<h3>공격할 자리</h3><p>적을 누르면 예상 피해가 보여요. 공격할 칸과 방식을 고른 뒤 같은 적을 다시 누르거나 확정하세요. 필살기는 발동 버튼으로만 쓸 수 있어요.</p>'+(s.prep.counter===1?'<p>피격 후 살아 있고 공격자가 기본 사거리 안에 있으면 한 번 반격해요. 반격 피해는 기본 피해의 절반을 올림해요. 반격에는 다시 반격하지 않아요. 적 턴 피해는 즉시 반격과 별도로 표시돼요.</p>':'')+'<p>자리 비교에서 다른 공격 지점의 예상 HP도 볼 수 있어요.</p>'+
 '<h3>자리 교대</h3><p>아직 행동하지 않은 동료 옆으로 이동한 뒤 교대를 누르세요. 자리를 바꾼 동료는 새 위치에서 움직일 수 있어요. 먼저 교대를 건 쪽은 행동을 마치며 대기의 방어 보너스가 없어요.</p>'+
 '<p>적을 길게 눌러 사거리를 고정할 수 있어요. 방향키나 WASD로 이동하고 Enter나 Space로 선택하세요. Tab으로 행동을 고르고 우클릭이나 Esc로 취소할 수 있어요.</p>',close+btn('terrain','지형 수첩')+(s.result?'':btn('teach','영냥이와 연습하기','accent')));
 if(op==='forecast'){
  const board=ui.preview?.state||s;
  const count=rangePins.count;
  const pinInfo=count?'보라색 ◆는 고정한 적 '+count+'명의 사거리예요. 숫자는 그 칸에 닿는 적의 수예요.':'적을 눌러 사거리를 고정하면 동료를 고른 뒤에도 범위를 볼 수 있어요.';
  const legend=s.prep.pursuit===1?'아군이 움직이면 적이 다시 길을 잡아요. 적 차례에 붉은 표식의 동료 한 명을 공격해요. 보스의 특수기는 예고한 칸에만 닿아요.':s.prep.retarget?'빨간 칸에 맞힐 동료가 없으면 주황 점선 안에서 한 명을 다시 노려요. 보스의 특수기는 예고한 칸에만 닿아요.':'조준한 칸은 바뀌지 않아요. 빈칸의 숫자는 방어 적용 전 공격력이에요.';
  pop('<h2>이번 적 차례</h2><p>'+pinInfo+' 제자리와 예고된 이동 뒤의 범위를 합쳐 보여요. 빨간 조준점이 이번 공격이에요.</p><p>'+legend+'</p>'+board.intents.map(i=>{
   const targets=i.hits.map(h=>(at(board,h.p)?.name||side(s,h.p))+' '+(h.amount===null?'공격 '+h.attack:'피해 '+(h.loss??h.amount))+
    (h.counter?' → 반격 '+h.counter.amount:'')).join(' / ');
   return '<article><b>'+(rangePins.has(i.id)?'◆ ':'')+s.units[i.id].name+' · '+(i.retargeted?'재조준':narrative(s,i.reason))+'</b><br>'+i.route.length+'칸 이동 · '+(targets||(i.fallbackCells?.length?'사거리 안으로 들어오면 공격':'공격 없음'))+'</article>';
  }).join(''),close+(count?btn('clearRanges','고정 전체 해제','accent'):''));
 }
 if(op==='stats')openCompanions(modal,{state:s,ids:group,selected:ui.id||group[0],battle:true,reduce:pref.reduce});
 if(op==='menu')pop('<h2>전장 메뉴</h2>'+btn('intro','대화 다시 보기')+(sightings(s).length?btn('recon','영냥이의 작전 퀴즈'):'')+btn('stats','동료 상세')+
 Object.entries({fast:'빠르게 보기',reduce:'연출 생략',stillCamera:'화면 흔들림 줄이기',...(innerWidth>=1000||canvas.clientHeight>=400?{tactical:'전술 시점 · 동료 선택 시 시점 유지'}:{})}).map(([k,label])=>'<label><input type="checkbox" data-pref="'+k+'" '+((k==='stillCamera'?quiet:k==='tactical'?tactical:pref[k])?'checked':'')+'>'+label+'</label>').join('')+scoreControls()+
 '<h3>전투 기록</h3>'+s.history.slice().reverse().map(h=>'<article><b>'+h.round+'라운드</b><br>'+h.events.map(report).filter(Boolean).join('<br>')+'</article>').join(''),
 close+btn('guide','전술 안내')+(s.result?btn('new','새 시드 전투'):btn('quit','전투 포기')));
}
async function send(cmd){
 if(busy)return;
 if(cmd.type==='retry')cmd.prep=s.prep;
 const arrived=cmd.type==='turn'&&ui.preview?.path.length&&ui.chosenCell===ui.preview.p?ui.preview.state:null;
 const old = arrived||s,r=dispatch(s,{...cmd,revision:s.revision});
 if(!r.ok){cue('bad');return}
 // 보관하지 못한 승리나 보상은 화면에서도 확정하지 않는다.
 const beforeCareer=data.career;
 const beforeWin=!practice&&r.state.result==='win'?starCard(data.career,mode):null;
 try{if(!practice)save(r.state)}catch(e){
  cue('bad');
  return pop('<h2>원정 기록을 저장하지 못했어요.</h2><p>'+e.message+'</p><p>마지막에 저장한 수까지 남아 있어요.</p>',
   btn('close','닫기')+btn('reload','기록 다시 열기','primary'));
 }
 if(!practice&&r.state.result==='win')rememberWin(localStorage,mode);
 $('cellInfo').hidden=true;canvas.style.cursor='';
 priorStars=beforeWin;previousCareer=beforeWin?beforeCareer:null;
 if(!pref.reduce)holdOrders();
 $('growthOpen').hidden=true;
 busy=true;skip=false;modal.close();resetUI();s=r.state;
 rangePins.sync(s,cmd.type==='retry');
 floating.replaceChildren();lastOrders='';
 if(coaching&&(s.result||r.events.some(e=>e.kind==='enemy')))stopLesson();
 $('coach').hidden=true;readGround(null);
 const pausedControls=[...lab.querySelectorAll('header button:enabled,#dispatch,.lens button:enabled')];
 for(const b of pausedControls)b.disabled=true;
 $('wings').innerHTML='';lab.classList.remove('dueling');
 $('opts').innerHTML=btn('skip','연출 건너뛰기','primary');
 $('party').querySelectorAll('button').forEach(b=>b.disabled=true);
 $('hint').textContent='행동을 보여 주고 있어요.';
 try{
  if(pref.reduce)battleCue(r.events.find(e=>['hit','miss','heal','shield','rewind','gate','enemy','level'].includes(e.kind))||r.events[0]||{});
  else view=structuredClone(old);
  if(!pref.reduce)await animate(view,arrived&&r.events[0]?.kind==='move'?r.events.slice(1):r.events,{
   paint:fx=>draw(canvas,view,ui,fx),hint:t=>$('hint').textContent=narrative(s,t),flash:$('flash'),face,report,pref:{...pref,quiet},skip:()=>skip,
   announce:u=>$('hint').insertAdjacentHTML('beforeend',claim(view,u)),
   enemyTurn:()=>{$('clock').textContent='적 차례 · '+units(s).filter(w=>w.enemy).length+'명 남음'}
  });
 }finally{
  releaseOrders();
  for(const b of pausedControls)b.disabled=false;
  scoreScene(mode,s.result);
  // 적 추격 연출 뒤 첫 행동자의 머리나 체력계가 잘린 축만 되돌린다. 확대율은 유지한다.
  if(!s.result&&!quiet&&r.events.some(e=>e.kind==='enemy')){
   const lead=allies(s).find(w=>!w.acted);
   if(lead)revealAlly(cam,canvas.getBoundingClientRect(),center(pos(lead)));
  }
  busy=false;$('flash').innerHTML='';delete $('flash').dataset.scene;render();
  if(s.result)result();
  else if(cmd.type==='retry'){home();render();canvas.focus({preventScroll:true})}
  else if(s.pendingLink||ui.cursor)canvas.focus({preventScroll:true});
  // 새 적도 정찰 수첩에서 직접 살핀다.
 }
}
function handle(op){
 clearReply();
 if(walking&&op==='cancel'){walking=false;return}
 if(op==='skip'){skip=true;return}
 if(busy)return;
 const [k,arg]=op.split(':');
 if(k==='growth'&&s.levels.length){
  const index=arg===undefined?s.levels.length-1:Number(arg);
  if(!s.levels[index])return;
  pop(growthPage(s,index),btn(s.result?'result':'close',s.result?'결과로':'전장으로','primary'));
  const tab=modal.querySelector('nav [aria-pressed=true]');
  if(tab)tab.focus();
  else modal.querySelector('footer button').focus();
  return;
 }
 if(k==='oath'&&!ui.preview)return showOath(s,send,pref.reduce);
 if(k==='briefing')return pop(briefing(s)+trialReport(s,true)+(practice?'<p>모의전에서는 보상과 기록이 남지 않아요.</p>':starPanel(data.career,mode)),btn('close','돌아가기','primary'));
 if(k==='reload')return location.reload();
 if(k==='lens'){
  const folded=lab.querySelector('.lens').classList.toggle('folded');
  $('lensToggle').setAttribute('aria-expanded',String(!folded));positionMenu();return;
 }
 if(k==='terrainOn'||k==='terrainOff'){
  muted=k==='terrainOff';if(!muted){read=[];ui.seenAtSelection=[]}
  remember();modal.close();return render();
 }
 if(k==='dismiss'){stopLesson();return render()}
 if(k==='teach'){coaching=true;modal.close();return render()}
 if(k==='out'||k==='in')return zoom(k==='in'?1.2:1/1.2);
 if(k==='center'){home();return render()}
 if(k==='pack')return pop('<h2>'+meals[arg].name+'</h2><p>'+effect(arg)+' · 이번 전투에 가져갈까요? 선택하면 바꿀 수 없어요.</p>',btn('meal','다시 고르기')+btn('bring:'+arg,'챙기기','primary'));
 if(k==='bring')return send({type:'pack',crop:arg});
 if(k==='serve')return pop('<h2>'+s.units[arg].name+' · '+meals[s.packed].name+'</h2><p>'+effect(s.packed)+'</p>',btn('meal','취소')+btn('eat:'+arg,'사용하기','primary'));
 if(k==='eat')return send({type:'eat',id:arg});
 if(k==='tale'&&ui.inspect){survey(ui.inspect);return}
 if(k==='pinRange'&&(arg||ui.inspect)){
  rangePins.toggle(s,arg||ui.inspect);if(arg)modal.close();
  cue('target');return render();
 }
 if(k==='clearRanges'){rangePins.clear();modal.close();return render()}
 if(k==='recon'){modal.close();survey();return}
 if(k==='intro'){modal.close();encounterIntro(mode,resumeAfterIntro,data.career,s);return}
 if(k==='close'){modal.close();return}
 if(k==='new')return send({type:'retry',seed:crypto.getRandomValues(new Uint32Array(1))[0]});
 if(k==='retry')return send({type:'retry'});
 if(k==='end')return confirmEnd();
 if(k==='quit')return pop('<h2>전투를 포기할까요?</h2><p>이번 전투의 임시 성장만 사라져요.</p>',btn('close','취소')+btn('do:quit','포기하기','primary'));
 if(k==='do')return send({type:arg});
 if(k==='link')return send({type:'link',to:arg||null});
 if(k==='style'&&armed(ui)){ui.style=arg;return render()}
 if(k==='positions'&&ui.positions?.length&&ui.attackTarget){
  pop(comparePositions(s,ui,face),btn('close','돌아가기'));uniforms();
  return;
 }
 if(k==='stance'&&ui.attackStops?.has(arg)&&modal.open){
  modal.close();
  selectAttack(ui.attackTarget,arg);
  return render();
 }
 if(k==='strike'&&ui.preview&&ui.choice){
  if(selectAttack(ui.choice.target,ui.preview.p,arg))return render();
  return;
 }
 if(k==='compare'&&ui.inspect&&ui.preview){
  const move=ui.preview.actions.find(a=>a.action==='attack'&&a.target===ui.inspect);
  if(!move)return;
  selectAttack(move.target,ui.preview.p,'attack');return render();
 }
 if(k==='target'){
  const p=pos(s.units[ui.inspect]);
  ui.inspect=null;ui.aim=p;ui.action=ui.choice=null;ui.skills=false;ui.style='attack';return render();
 }
 if(k==='confirm'){
  const a=ui.choice;if(!a||!ui.preview)return;
  return send(command(s,ui.id,ui.preview.p,a.action,a.target,a.to));
 }
 if(k==='cancel')back();
 else if(k==='move'){select(ui.id);ui.moving=true;ui.note='붉은 칸도 청록색 모서리가 있으면 이동할 수 있어요.'}
 else if(k==='invoke'){
  if(ui.preview)choose('secret');
  else{ui.aiming=ui.style='secret';ui.moving=false}
 }
 else if(k==='aimEnemy'){
  if(ui.preview)choose('attack');
  else{ui.aiming=true;ui.style='attack';ui.moving=false}
 }
 else if(k==='unit'){select(arg);ui.reply=arg}
 else if(k==='stay')destination(pos(s.units[ui.id]));
 else if(k==='skills'){if(!ui.preview){ui.preview=ui.here;ui.stops=null}ui.skills=true}
 else if(k==='act'){choose(arg);if(busy||!ui.preview)return}
 else if(k==='choice'){return chooseAction(ui.preview.actions[Number(arg)])}
 else return panel(k);
 if(ui.aiming&&(k==='invoke'||k==='aimEnemy')&&!overview()){
  const targets=ui.aiming==='secret'?ui.reachableSecrets:ui.reachableEnemies;
  [cam.x,cam.y]=aimCenter(pos(s.units[ui.id]),targets,canvas.getBoundingClientRect(),cam.size);
 }
 render();
}
floating.addEventListener('click',e=>{
 const b=e.target.closest('[data-field-order]');
 if(!b||b.disabled||busy||modal.open||lab.inert)return;
 const op=b.dataset.fieldOrder;
 if(op.startsWith('act:')&&!ui.preview){ui.preview=ui.here;ui.stops=null}
 handle(op);
 if(e.detail===0&&!busy&&!modal.open)(floating.querySelector('button:enabled')||canvas).focus({preventScroll:true});
});
lab.addEventListener('click',e=>{
 const b=e.target.closest('[data-op]');
 if(!b||b.disabled||!lab.contains(b))return;
 const keyboard=e.detail===0;
 handle(b.dataset.op);
 if(keyboard&&!busy&&!modal.open)(document.querySelector('#opts button:not(:disabled)')||canvas).focus();
});
modal.onchange=e=>{
 const k=e.target.dataset.pref;if(!k)return;
 if(k==='tactical'){tactical=e.target.checked;home()}
 else if(k==='stillCamera')quiet=e.target.checked;else pref[k]=e.target.checked;
 try{localStorage.setItem(key+'.'+k,e.target.checked?'1':'0')}catch{}
 ui.hover=null;render();
};
function survey(only){
 scouting(ui.preview?.state||s,true,only);
}
function home(){
 const p=pos(allies(s).find(u=>!u.acted)||allies(s)[0]||s.units[group[0]]);
 focus(p);cam.y-=s.operation?.kind==='defend'?155:215;
 cam.zoom=1;
 if(innerWidth<1000&&canvas.clientHeight<260){
  // 가로로 짧은 화면에서도 첫 동료와 정면의 적이 명령창 뒤에 가려지지 않도록 맞춘다.
  const h=canvas.clientHeight,base=Math.max(44,canvas.clientWidth/17.4);
  cam.zoom=Math.max(.65,Math.min(1,h/(5*base)));
  cam.y=Math.max(cam.y,center(p)[1]+70-h*50/(base*cam.zoom));
 }
 if(innerWidth<1000&&s.round===1&&!s.commandLog.length){
  const xs=allies(s).map(u=>center(pos(u))[0]);
  cam.x=(Math.min(...xs)+Math.max(...xs))/2;
 }
 if(innerWidth>=1000){
  const r=canvas.getBoundingClientRect();
  const xs=units(s).map(u=>u.x),ys=units(s).map(u=>u.y);
  for(const pin of [s.operation?.site,s.operation?.exit])if(pin){const {x,y}=xy(pin);xs.push(x);ys.push(y)}
  // 호위 중 귀환로를 적이 막아도 하단 명령창 위에서 남쪽 우회로를 찾을 수 있게 한다.
  if(tactical&&s.operation?.exit&&['rescue','cargo'].includes(s.operation.kind))
   ys.push(Math.min(s.height-1,xy(s.operation.exit).y+2));
  const mid=a=>(Math.min(...a)+Math.max(...a)+1)*50;
  const span=a=>Math.max(...a)-Math.min(...a)+2;
  cam.x=mid(xs);cam.y=mid(ys);
  const base=Math.min(124,Math.max(44,r.height/10.4,r.width/17.4));
  cam.zoom=Math.max(32/base,Math.min(1,r.height/span(ys)/base,(r.width-260)/span(xs)/base));
 }
}
function pointerAt(x,y){
 const r=canvas.getBoundingClientRect();
 ui.cursor=null;
 hover(x>=r.left&&x<r.right&&y>=r.top&&y<r.bottom?cell(canvas,x,y):null,true);
}
function zoom(f,x,y,wheel){
 zoomCamera(cam,canvas.getBoundingClientRect(),f,x,y);
 draw(canvas,s,ui);positionMenu();
 if(wheel)pointerAt(x,y);else hover(null,true);
}
function inspectAt(x,y){
 const p=cell(canvas,x,y);
 if(!s.board[p])return;
 showCell(p);
}
function showCell(p){
 const state=ui.preview?.state||s,w=at(state,p);
 const info=w?'<p>HP '+w.hp+' / '+w.maxHp+' · 공격 '+w.atk+' · 방어 '+w.def+'</p><p>이동 '+w.move+' · 사거리 '+reach(state,w)+' · '+(w.enemy?weakness(w)||'적군':w.acted?'행동 완료':'행동 가능')+'</p>':'';
 const ground=tileName[tile(state,p)]+' · '+(isFinite(cost(state,p))?'이동 비용 '+cost(state,p):'통행 불가');
 const pin=w?.enemy&&!s.result?btn('pinRange:'+w.id,rangePins.has(w.id)?'고정 해제':'사거리 고정','accent'):'';
 cue('target');
 pop('<h2>'+(w?w.name:tileName[tile(state,p)])+'</h2>'+claim(state,w)+info+'<p>'+ground+'</p><p>'+(explain(state,p,state.units[ui.id],ui.stops?.[p])||'')+'</p>',pin+btn('close','닫기'));
}
gestures(canvas,(dx,dy)=>{
 ui.cursor=null;hover(null);
 cam.x-=100*dx/cam.size;cam.y-=100*dy/cam.size;draw(canvas,s,ui);positionMenu();
},zoom,singleClick((x,y)=>{ui.cursor=null;tap(pressedCell||cell(canvas,x,y))}),
 ()=>busy||modal.open||lab.inert?null:ui,inspectAt,pointerAt);
canvas.addEventListener('contextmenu',e=>{
 e.preventDefault();
 if(lab.inert||modal.open||s.result||s.pendingLink)return;
 if(walking){walking=false;return}
 if(!busy){back();render()}
});
function displayProbe(p){
 const tip=$('cellInfo');
 tip.hidden=true;canvas.style.cursor='';ui.blocked=false;ui.arrival=null;delete tip.dataset.risk;
 ui.quickPath=null;
 if(!s.board[p]||busy||modal.open||lab.inert||s.result||ui.inspect)return;
 const enemy=armed(ui)&&ui.targets?.includes(p)&&at(s,p);
 const quick=enemy?.enemy&&quickPlan(enemy.id);
 if(!quick&&ui.effect?.includes(p))return;
 const {title,body,blocked}=probe(ui.preview?.state||s,ui,p),step=ui.stops?.[p];
 ui.blocked=!!blocked;canvas.style.cursor=blocked?'not-allowed':'pointer';
 const header=document.createElement('strong');
 header.style.cssText='display:block;color:#ffe7ac;font-size:15px';header.textContent=title;
 tip.replaceChildren(header,body);
 if(quick){
  const best=quick.positions.find(o=>o.p===quick.preview.p);
  const route=quick.preview.path;
  ui.quickPath=route.length?[pos(s.units[ui.id]),...route]:null;
  const report=document.createElement('em');
  report.textContent=(route.length?'이동 '+route.length+'칸':'제자리')+(best.counter?' · 반격 '+best.counter.amount:'')+' · '+(best.lethal?'쓰러질 위험':'예상 HP '+best.remaining);
  tip.dataset.risk=best.lethal?'lethal':best.loss?'hit':'clear';
  tip.replaceChildren(header,names[quick.choice.action]+' 피해 '+best.damage+' → 적 HP '+best.enemyHp,report);
 }else if(step&&!blocked&&!ui.inspect){
  const pv=preview(s,ui.id,p);
  if(pv){
   const plan=compareArrival(pv.state,p,pv.state.units[ui.id]);
   ui.arrival=plan;tip.dataset.risk=plan.risk;
   const report=document.createElement('em');
   report.textContent=pv.win?'목표 달성':plan.text;
   tip.append(report);
  }
 }
 tip.style.background=blocked||tip.dataset.risk==='lethal'?'#70293afa':'#10373ffa';tip.hidden=false;
 const [cx,cy]=center(p),x=cam.left+cx*cam.size/100,y=cam.top+cy*cam.size/100;
 const gap=cam.size*.61,W=tip.offsetWidth,H=tip.offsetHeight;
 tip.style.left=Math.max(3,Math.min(canvas.clientWidth-W-3,x+gap+W<canvas.clientWidth?x+gap:x-gap-W))+'px';
 tip.style.top=Math.max(3,Math.min(canvas.clientHeight-H-3,y-H/2))+'px';
}
function hover(p,refresh=false){
 if(busy||modal.open||lab.inert||s.result)return;
 const target=s.board[p]?p:null;
 if(ui.hover===target&&!refresh)return;
 // 커서만 움직일 때는 전투 예측과 명령 버튼을 다시 만들지 않는다.
 const changed=ui.hover!==target;
 ui.hover=target;highlightEffect();displayProbe(target);
 readGround(target||ui.preview?.p||ui.cursor||ui.beacon||(ui.id&&pos(s.units[ui.id])));
 if(changed){coach();draw(canvas,s,ui)}
}
// 안내문이 접히며 모바일 캔버스 높이가 변해도 처음 누른 칸을 유지한다.
let pressedCell;
canvas.addEventListener('pointerdown',e=>{
 if(e.button===0)pressedCell=cell(canvas,e.clientX,e.clientY);
 $('cellInfo').hidden=true;
});
canvas.addEventListener('pointermove',e=>{
 if(e.pointerType==='mouse'&&!e.buttons)hover(cell(canvas,e.clientX,e.clientY));
});
canvas.addEventListener('pointerleave',()=>hover(null));
$('mini').onclick=e=>{
 if(busy||modal.open||lab.inert)return;
 const r=$('mini').getBoundingClientRect();
 cam.x=s.width*100*(e.clientX-r.left)/r.width;cam.y=s.height*100*(e.clientY-r.top)/r.height;render();
};
document.addEventListener('keydown',e=>{
 if(document.querySelector('.scouting-book[open]'))return;
 if(walking&&e.key==='Escape'){walking=false;return}
 if(lab.inert||modal.open||busy||e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.code==='KeyM'&&!e.repeat&&!$('mooncards').disabled){e.preventDefault();handle('oath');return}
 if(e.key.toLowerCase()==='i'&&e.target===canvas&&ui.cursor){showCell(ui.cursor);return}
 if(e.key==='Escape'){back();render();canvas.focus();return}
 const delta={arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]}[e.key.toLowerCase()];
 if(delta){
  e.preventDefault();ui.hover=null;canvas.focus();
  const start=ui.preview?.p||pos(s.units[ui.id||group[0]]),{x,y}=xy(ui.cursor||start),p=coord(x+delta[0],y+delta[1]);
  ui.cursor=s.board[p]?p:ui.cursor||start;focus(ui.cursor);
  render();
 }else if(['Enter',' '].includes(e.key)&&e.target===canvas){
  e.preventDefault();if(e.repeat)return;
  ui.cursor||=ui.preview?.p||pos(s.units[ui.id||group[0]]);tap(ui.cursor);
 }
});
onArtLoaded(()=>{if(!busy&&!document.hidden&&!lab.inert){draw(canvas,view,ui);uniforms()}});
// 화면을 돌리거나 PC 창 너비를 크게 바꾼 경우만 전장을 다시 맞춘다.
// 명령창이 접히거나 공격을 연출하는 동안은 줌을 유지한다.
const fieldLayout=()=>innerWidth>=1000?'wide':innerHeight>innerWidth?'portrait':'compact';
let layout=fieldLayout();
new ResizeObserver(()=>{
 if(busy||lab.inert)return;
 const next=fieldLayout();
 if(layout!==next&&!s.result&&!ui.choice){
  layout=next;fieldCenter=null;home();
  if(innerWidth<1000&&ui.id)focus(ui.preview?.p||pos(s.units[ui.id]));
 }
 draw(canvas,view,ui);positionMenu();
}).observe(canvas);
// 입력, 카메라, 전투 연출이 모두 같은 시계를 쓴다. 다시 그려도 대기 자세가 첫 컷으로 돌아가지 않는다.
function draw(canvas,state,selection,fx){
 paintField(canvas,state,selection,{...fx,flow:pref.reduce?0:performance.now()/18});
}
let flowTimer=0,lastFrame=0;
function canAnimate(){
 return !document.hidden&&!busy&&!modal.open&&!lab.inert&&!pref.reduce&&!s.result;
}
function scheduleFlow(){
 if(flowTimer||!canAnimate())return;
 flowTimer=requestAnimationFrame(now=>{
  flowTimer=0;
  if(!canAnimate())return;
  // 정지 중에는 30fps, 실제 이동과 공격은 theater의 화면 갱신 주기를 따른다.
  if(now-lastFrame>=32){
   lastFrame=now;
   draw(canvas,s,ui,{idleFrame:true});
  }
  scheduleFlow();
 });
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)skip=true;else scheduleFlow()});
modal.addEventListener('close',scheduleFlow);
// 대화가 전장을 가린 동안 준비된 원화를 반영한다. 연출 생략 시에도 첫 프레임이 필요하다.
function resumeAfterIntro(){
 draw(canvas,view,ui);uniforms();positionMenu();scheduleFlow();
}
resetUI();render();home();render();
if(s.result)result();
else if(moonPractice)handle('oath');
else if(!practice&&!s.commandLog.length){
 const seen=key+'.intro.'+mode;
 if(localStorage.getItem(seen)!=='1')encounterIntro(mode,()=>{
  try{localStorage.setItem(seen,'1')}catch{}
  resumeAfterIntro();
 },data.career,s);
}
