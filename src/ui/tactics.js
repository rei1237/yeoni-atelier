import {perform} from '../render/lantern-art.js';
import {loadAssetImages} from '../render/assets.js';
import {defenseForm} from '../render/stride-art.js';
import {delivery} from '../data/deliveries.js';
import {routeGuests} from '../game/referrals.js';
import {defenders} from './defenders.js';
import {allySheets} from '../render/ensemble.js';
import {expeditionLink} from './expedition-link.js';
import {defenseSteps} from './visit-lessons.js';
import {activityVolume} from './audio.js';
import {CLOCK,invasion,threat,dispatchLine,MAPS,PIECES,DIRECTIONS,terrain,stats,upgradeCost,MAX_RANK,firstBonus,rewardBase,scheduleFor,isHero} from '../data/tactics.js';
import {canDeploy,deployCost} from '../game/tactics.js';
import {mountField} from '../render/tactics-view.js';
import {scoutHighGround,routeCounts,nextDefenseGoal} from './defense-plan.js';
import {defenseKey} from './defense-keys.js';
import {morph} from './dom.js';
import {lifeMeter} from './life-meter.js';
import {villagePreview,villageBreakdown} from './village-bonus.js';
const tileName={entry:'출현구',exit:'보호 목표',rock:'장식 지형',high:'고지',road:'길'};
const dirName={north:'위',east:'오른쪽',south:'아래',west:'왼쪽'};
const btn=(op,label,attrs='')=>`<button type="button" data-tac="${op}" data-key="${op}" ${attrs}>${label}</button>`;
const option=(id,name,selected)=>`<option value="${id}" ${selected?'selected':''}>${name}</option>`;
const art=id=>{
  const p=PIECES[id];
  if(p.actor){
    const name=allySheets[p.actor];
    return '<span class="tc-face" style="background-image:url(art/lantern/'+name+'.png);background-size:600% 600%;background-position:0 0"></span>';
  }
  return `<img class="tc-object" src="assets/illustrated/objects/${p.object}.webp" alt="">`;};
export function mountDefense(root,{state,send,exit,expedition=false}){
  let map=state.activity.battle?.map||'cafe',level=state.activity.battle?.level||Math.min(20,(state.defenseProgress?.highest||0)+1);
  let practice=false,showLobby=!state.activity.battle,piece='neo',selection=null,unitId=null,dir='north',notice='',confirmLeave=false,options=false,train=false;
  let pausedForExit=false,lesson=false;
  let hover=null;
  let lastPurchase=-Infinity;
  let last=0,lag=0,raf,dirty=true,lastKey='',audio,disposed=false,playhead=0,lastSound=0,preview;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const markup=`<section class="tc-room lantern" aria-label="방어 의뢰판"><header class="tc-head"><div><small>연이의 아틀리에 · 방어 의뢰판</small><h2></h2></div><div class="tc-tools">${btn('options','설정')}${btn('exit','카페로')}</div></header><div class="tc-status" aria-label="전투 현황"></div><div class="tc-work"><div class="tc-front"><div class="tc-board"><canvas aria-label="전술 전장"></canvas><div class="tc-grid" aria-label="전장 타일"></div></div><div class="tc-legend">금빛 고지 · 황토색 길 · 붉은 출현구 · 푸른 보호 목표</div></div><section class="tc-panel" aria-label="전술 조작"></section></div><p class="tc-notice" role="status"></p></section>`;
  root.innerHTML=markup;
  const q=s=>root.querySelector(s),panel=q('.tc-panel'),grid=q('.tc-grid'),status=q('.tc-status'),field=mountField(q('canvas'),expedition);
  // 첫 방문이 방어 의뢰일 때도 농장 화면을 먼저 열 필요 없이 원화를 불러온다.
  void loadAssetImages(undefined,{keys:['backgrounds/farm_ground']});
  function action(op,fields={}){
    const b=state.activity?.battle;
    const r=send({type:'tactics.'+op,sessionId:state.activity?.id,runId:b?.runId,...fields});
    if(!r?.ok)notice=r?.reason||'명령을 저장하지 못했어요.';
    dirty=true;return r?.ok;
  }
  function previewFor(){
    if(!preview||preview.map!==map||preview.level!==level){
      preview={chapter:invasion(state),map,level,turn:0,clock:0,units:[],shots:[],effects:[],schedule:scheduleFor(level,map),settings:{intensity:0},enemies:[]};
    }
    return preview;
  }
  function sound(b){
    if(!audio||audio.state!=='running'||!b.settings.volume)return;
    const f=b.effects.at(-1);
    if(!f||f.turn<=lastSound||b.turn-f.turn>3||!['moon','bolt','heal','leak','shock','slash'].includes(f.kind))return;
    lastSound=f.turn;
    const volume=activityVolume('sfx',b.settings.volume);
    if(!volume)return;
    const osc=audio.createOscillator(),gain=audio.createGain(),at=audio.currentTime;
    osc.frequency.value=f.kind==='leak'?128:f.kind==='heal'?620:345;
    osc.frequency.exponentialRampToValueAtTime(osc.frequency.value*.55,at+.07);
    gain.gain.setValueAtTime(volume*.085,at);gain.gain.exponentialRampToValueAtTime(.0001,at+.08);
    osc.connect(gain);gain.connect(audio.destination);osc.onended=()=>{osc.disconnect();gain.disconnect();};
    osc.start(at);osc.stop(at+.08);
  }
  function focusKey(el){return el?.dataset.tac?el.dataset.tac+'|'+(el.dataset.id||el.dataset.dir||el.dataset.x+','+el.dataset.y):null;}
  function signature(b){
    return JSON.stringify([showLobby,map,level,practice,piece,selection,unitId,dir,confirmLeave,options,train,notice,b?.phase,b?.paused,b?.speed,b?.dp,b?.wave,b?.nextSpawn,b?.gate,b?.metrics?.leaks,b?.orderWave,b?.enemies.length,b?.summons.length,b?.units.map(u=>[u.uid,u.hp,Math.max(0,Math.ceil((u.skillAt-b.turn)/10)),u.auto]),Math.floor((b?.turn||0)/10)]);
  }
  // 명단은 출현 순서대로. 포인터를 올리거나 탭한 적만 움직인다.
  let scoutRows=[],focusFoe='',sampleAt=0;
  function inspectFoe(e){
    const el=e.target.closest('[data-foe]');
    if(!el||focusFoe===el.dataset.foe)return;
    focusFoe=el.dataset.foe;
    sampleAt=performance.now();
    for(const row of scoutRows)row.button.setAttribute('aria-pressed',String(row.id===focusFoe));
    q('.tc-counter').textContent=counterText(focusFoe);
    drawScout(sampleAt,true);
  }
  for(const type of ['pointerover','focusin','click'])panel.addEventListener(type,inspectFoe);
  function counterText(id){
    const foe=threat(invasion(state),id);
    return foe.name+' · '+foe.hint;
  }
  function drawScout(now,refresh=false){
    const phase=(now-sampleAt)%2100;
    for(const row of scoutRows){
      const active=!reduced&&row.id===focusFoe;
      if(!active&&row.ready&&!refresh)continue;
      const c=row.ctx;
      c.clearRect(0,0,120,120);
      const clip=!active||phase>1750?'idle':phase<650?'walk':'attack';
      const t=clip==='walk'?phase/650:clip==='attack'?(phase-650)/1100:0;
      row.ready=perform(c,row.form,2,clip,t,60,111,112);
    }
  }
  function prepareScout(){
    scoutRows=Array.from(panel.querySelectorAll('[data-foe]'),button=>{
      const id=button.dataset.foe,chapter=invasion(state);
      return {id,button,ctx:button.querySelector('canvas').getContext('2d'),form:defenseForm(chapter,id,threat(chapter,id))};
    });
    if(!scoutRows.length)return;
    focusFoe='';
    inspectFoe({target:scoutRows.at(-1).button});
  }
  function lobby(){
    const max=practice?20:Math.min(20,(state.defenseProgress?.highest||0)+1),list=previewFor().schedule;
    const foes=[...new Set(list.map(s=>s.id))].map(id=>({id,...threat(invasion(state),id)}));
    const {sender,request}=delivery(level);
    const again=state.defenseProgress?.clears?.[level];
    const extra=routeGuests(level)-routeGuests(state.defenseProgress?.highest||0);
    const bonus=practice?'':villagePreview(state,'defense',level);
    const pay=practice?'연습 · 보상 없음':`승리 ${rewardBase(level)}G${again?'':' · 첫 승리 +'+firstBonus(level)+'G'}<br><small>남은 HP에 따라 최대 15% 추가${extra>0?'<br>처음 길을 열면 매 영업에 소개 손님 +'+extra+'팀':''}</small>${bonus?'<br>'+bonus:''}`;
    return `<h3>방어 의뢰 선택</h3>${state.meta.devData&&new URLSearchParams(globalThis.location?.search).get('dev')==='1'?expedition?expeditionLink():expeditionLink('title',true):''}<div class="tc-selects"><label>전장<select data-tac="map">${Object.entries(MAPS).map(([k,v])=>option(k,v.name,k===map)).join('')}</select></label><label>방어 레벨<select data-tac="level">${Array.from({length:max},(_,i)=>option(i+1,'Lv. '+(i+1),level===i+1)).join('')}</select></label></div><div class="tc-post"><b>${sender} · ${again?'추가 배달':'부탁'}</b><p>${again?'지난번 배달을 받은 분들이 또 주문하셨어요. 이번에도 수레가 지나갈 때까지 길을 지켜 주세요.':request}</p></div><p>${MAPS[map].subtitle}</p>${practice?'':'<p class="trail-trial">빈틈없는 배달 · 돌파 없이 승리해 레벨별 도장을 모으세요.</p>'}${defenders(state,{practice,lobby:true})}<p class="tc-pay">${pay}</p><section class="tc-opponents"><div role="group" aria-label="출현 순서 · 적을 선택해 공격 확인">${foes.map(({id,name})=>`<button type="button" data-foe="${id}" aria-label="${name}" title="${name}"><canvas width="120" height="120"></canvas></button>`).join('')}</div><p class="tc-counter" aria-live="polite"></p></section>${state.meta.devData?`<label class="tc-check"><input type="checkbox" data-tac="practice" ${practice?'checked':''}> 개발 전투실 · 전체 편성 · 무보상</label>`:''}${btn('prepare','편성·배치하기','class="tc-primary"')}`;
  }
  function settings(b){
    if(!b||showLobby)return '<p>전투를 준비하면 배속과 효과를 조절할 수 있어요.</p>'+btn('options','닫기');
    const s=b.settings;
    return `<h3>전투 연출</h3><label>효과 강도<select data-tac="intensity">${[[0,'끄기'],[.5,'잔잔하게'],[1,'기본']].map(([v,n])=>option(v,n,s.intensity===v)).join('')}</select></label><label>효과음 음량<input type="range" data-tac="volume" min="0" max="1" step=".05" value="${s.volume}"></label>${['shake','flash'].map(k=>`<label class="tc-check"><input type="checkbox" data-tac="${k}" ${s[k]?'checked':''}> ${k==='shake'?'화면 흔들림':'피격 밝기 효과'}</label>`).join('')}${btn('options','설정 닫기')}`;
  }
  function lessonCard(){
    return `<section class="visit-lesson">
     <h3>꽃길의 첫 방어</h3>
     <p>루나　연이 언니, 마을 분들이 카페에 부탁을 남겼어. 꽃길로 돌아가는 길을 지켜 달래!</p>
     <ol>${defenseSteps.map(line=>'<li>'+line+'</li>').join('')}</ol>
     <p>‘추천 자리 보기’를 눌러 두 길이 사거리에 몇 칸씩 들어오는지 비교해 보세요. 방향을 바꿔도 배치를 확정하기 전에는 DP가 들지 않아요.</p>
     <p>숫자키로 앞에서부터 동료나 시설을 골라요. 방향키로 칸을 찾아 Enter로 선택하고, W A S D로 방향을 정한 뒤 Enter를 다시 눌러 확정해요.</p>
     <p>H 추천 자리 · G 습격 시작 · P 일시정지와 재개 · F 기술. 전투 중 동료를 돌리면 1 DP를 써요.</p>
     ${btn('lesson','의뢰로 돌아가기','class="tc-primary"')}
    </section>`;
  }
  function markTiles(b){
    const active=b&&!unitId&&!options&&!confirmLeave&&!train&&b.phase!=='result'&&!b.paused;
    const focusable=b&&!options&&!confirmLeave&&!train&&b.phase!=='result';
    const entry=grid.contains(document.activeElement)?document.activeElement:grid.querySelector('button:enabled');
    for(const cell of grid.children){
      const x=+cell.dataset.x,y=+cell.dataset.y;
      const open=!!active&&canDeploy(b,piece,x,y).ok;
      cell.tabIndex=focusable&&cell===entry?0:-1;
      cell.classList.toggle('tc-legal',open);
      cell.classList.toggle('tc-picked',active&&selection?.x===x&&selection?.y===y);
      const label=(x+1)+'열 '+(y+1)+'행 '+tileName[terrain(map,x,y)]+(open?' · 배치 가능':'');
      if(cell.getAttribute('aria-label')!==label)cell.setAttribute('aria-label',label);
    }
  }
  function upgrades(b){
    const heroes=b.roster.filter(isHero);if(!heroes.includes(piece))piece=heroes[0];
    const p=PIECES[piece],row=b.training[piece]||{rank:0,branch:0},cost=upgradeCost(row.rank),before=stats(piece,row),after=stats(piece,{...row,rank:Math.min(MAX_RANK,row.rank+1)});
    const labels={power:'피해',every:'공격 간격(0.1초)',range:'사거리',hp:'체력',heal:'회복',block:'저지',slow:'둔화 지속(0.1초)',radius:'광역 반경'};
    const effects=Object.keys(labels).filter(k=>(after[k]||0)!==(before[k]||0)).map(k=>`${labels[k]} ${before[k]||0} → ${after[k]}`);
    return `<h3>영구 훈련</h3><div class="tc-row">${heroes.map(id=>btn('hero',PIECES[id].name,`data-id="${id}" aria-pressed="${id===piece}"`)).join('')}</div><p>${p.name} · 훈련 ${row.rank}/${MAX_RANK} · 보유 ${state.gold}G</p><div class="tc-row">${p.branches.map((n,i)=>btn('branch',n,`data-id="${i}" aria-pressed="${row.branch===i}"`)).join('')}</div><p>${effects.join(' · ')||'현재 방향의 최대 단계'}<br><small>구매한 훈련 단계는 유지돼요. 방향 전환은 무료예요.</small></p>${btn('upgrade',row.rank===MAX_RANK?'최대 단계':`다음 단계 ${cost}G${state.gold<cost?' · '+(cost-state.gold)+'G 부족':''}`,row.rank===MAX_RANK||state.gold<cost?'disabled':'class="tc-primary" data-rank="'+(row.rank+1)+'"')}${btn('train','배치로 돌아가기')}`;
  }
  function result(b){
    const r=b.receipt||{};
    const {sender,reply}=delivery(b.level);
    const leak=b.metrics.lastLeak;
    const report=leak?routeName(b.map,leak.lane)+' 길로 '+threat(b.chapter,leak.id).name+' 통과 · '+threat(b.chapter,leak.id).hint:'';
    const again=b.won&&!r.first;
    const message=b.won?(again?'이번에도 무사히 도착했어요. 돌아가는 길에 빈 상자도 챙겨 갈게요.':reply):'짐은 잠시 맡겨 두고 다들 돌아왔어요. 다음에는 어느 쪽 길을 먼저 살필까요?';
    const count=routeGuests(b.level);
    const letter=b.practice?'':`<div class="tc-post"><b>${sender} · 답장</b><p>${message}</p>${r.first&&count>routeGuests(b.level-1)?'<strong>이제 배달길에서 매 영업 '+count+'팀을 소개해 줘요.</strong>':''}</div>`;
    return `<h3>${b.won?'방어 성공':'기지 방어 실패'}</h3>${b.won&&!b.practice&&!b.metrics.leaks?'<p class="trail-trial">빈틈없는 배달 ✓ 돌파 없이 방어 성공</p>':''}${letter}<p>처치 ${b.metrics.kills} · 돌파 허용 ${b.metrics.leaks} · 남은 기지 HP ${b.gate}/6</p>${report?'<p>'+report+'</p>':''}<p class="tc-pay">${(r.gold||0).toLocaleString()}G<br><small>기본 ${r.base||0} · 첫 클리어 ${r.first||0} · 성적 ${r.merit||0}</small>${r.village?'<br>'+villageBreakdown(r.village):''}</p><p>${b.practice?'개발 전투실 기록':`개방한 최고 레벨 ${Math.min(20,(state.defenseProgress.highest||0)+1)}`}</p><div class="tc-row">${btn('retry','같은 의뢰 재도전','class="tc-primary"')}${btn('lobby','의뢰 선택')}${btn('exit','카페 복귀')}</div>`;
  }
  const routeName=(map,lane)=>map==='garden'?(lane?'아래쪽':'위쪽'):(lane?'오른쪽':'왼쪽');
  function incoming(b){
    const remaining=b.schedule.slice(b.nextSpawn,b.nextSpawn+3);
    const first=remaining[0];
    if(!first)return '<div class="tc-scout">마지막 무리예요. 카페에 가장 가까운 적부터 막아 주세요.</div>';
    const guide=threat(b.chapter,first.id);
    return '<div class="tc-scout"><b>진입 예고</b><ol>'+remaining.map(s=>{
      const foe=threat(b.chapter,s.id);
      return '<li><small>'+routeName(b.map,s.lane)+' · '+Math.max(0,Math.ceil((s.at-b.turn)/10))+'초</small><strong>'+(s.elite?'정예 ': '')+foe.name+'</strong></li>';
    }).join('')+'</ol><p>'+guide.hint+'</p></div>';
  }
  function orders(b){
    if(b.phase!=='fighting')return '';
    if(b.orderWave===b.wave)return '<div class="tc-orders">이번 지휘 · '+(b.order==='bell'?'시간 정지':'긴급 보급')+' 사용</div>';
    return '<div class="tc-orders"><strong>무리당 한 번</strong>'+btn('freeze','종 울리기 · 2.5초',b.paused||!b.enemies.length?'disabled':'')+
      btn('supply','보급 +5 DP',b.paused||b.dp>=CLOCK.maxDp?'disabled':'')+'</div>';
  }
  function rotation(b,u){
    if(!isHero(u.id))return '';
    return '<div class="tc-row tc-dir"><small>방향'+(b.phase==='ready'?'':' · 1 DP')+'</small>'+
      Object.keys(DIRECTIONS).map(k=>btn('rotate',({north:'↑',east:'→',south:'↓',west:'←'})[k],
        'data-dir="'+k+'" aria-label="'+dirName[k]+' 보기" aria-pressed="'+(u.dir===k)+'" '+(u.dir===k||b.paused?'disabled':''))).join('')+'</div>';
  }
  const legend=q('.tc-legend');
  function point(e){
    const cell=e?.target.closest('[data-tac=tile]');
    const next=cell?{x:+cell.dataset.x,y:+cell.dataset.y}:null;
    if(next?.x===hover?.x&&next?.y===hover?.y)return;
    hover=next;draw(state.activity?.battle);
  }
  grid.addEventListener('pointerover',e=>{if(e.pointerType!=='touch')point(e)});
  grid.addEventListener('pointerleave',()=>point());
  grid.addEventListener('focusin',e=>{
    for(const cell of grid.children)cell.tabIndex=cell===e.target?0:-1;
    point(e);
  });
  grid.addEventListener('focusout',()=>point());
  function draw(b){
    const model=showLobby||!b?previewFor():b;
    const on=b&&!showLobby&&!options&&!train&&!confirmLeave&&b.phase!=='result';
    const hit=on&&hover&&b.units.find(u=>u.x===hover.x&&u.y===hover.y);
    const enemy=on&&hover&&b.enemies.find(e=>e.x===hover.x&&e.y===hover.y);
    const u=hit||b?.units.find(u=>u.uid===unitId);
    const id=u?.id||piece,ms=stats(id,b?.training?.[id]);
    const check=on&&hover&&!u&&canDeploy(b,piece,hover.x,hover.y);
    const target=u||hover||selection;
    const marker=on&&target?{...target,range:ms.range,dir:u?.dir||dir,omni:!ms.actor,invalid:check&&!check.ok}:null;
    field.draw(model,marker,on&&!b.paused&&b.phase==='fighting'?Math.min(.99,lag/100)*b.speed:0);
    const next=b?.schedule[b.nextSpawn];
    let info='금빛 단상에 동료를, 길 위에는 방책을 놓으세요.';
    if(on){
      info=b.phase==='result'?(b.won?'배달길을 지켰어요.':'다시 배치한 뒤 도전해 보세요.'):b.wave===2?delivery(b.level).call:dispatchLine(b.chapter,b.wave||1);
      const boss=b.enemies.find(e=>e.windup>b.turn);
      if(boss)info='돌진까지 '+((boss.windup-b.turn)/10).toFixed(1)+'초 · 붉은 칸 피해 '+(10+Math.floor(b.level/2))+(b.orderWave!==b.wave?' · 종으로 1초 늦추기':'');
      else if(enemy)info=threat(b.chapter,enemy.id).name+' · HP '+enemy.hp+'　'+threat(b.chapter,enemy.id).hint;
      else if(hit)info=ms.name+' · '+(ms.skill||ms.role)+' · 사거리 '+ms.range+' · 저지 '+ms.block;
      else if(check)info=tileName[terrain(b.map,hover.x,hover.y)]+' · '+(check.ok?ms.name+' 배치 가능 · '+dirName[dir]+'으로 사거리 '+ms.range:'배치 불가 · '+check.reason);
      else if(next&&next.wave>b.wave&&next.at-b.turn<45)info='곧 '+next.wave+'번째 무리　'+threat(b.chapter,next.id).hint;
    }
    if(legend.textContent!==info)legend.textContent=info;
    grid.style.cursor=check&&!check.ok?'not-allowed':'';
  }
  function controls(b){
    const u=b.units.find(u=>u.uid===unitId),id=u?.id||piece,p=stats(id,b.training[id]),cost=deployCost(b,id),v=selection;
    const cooldown=Math.max(0,Math.ceil(((b.returnAt[id]||0)-b.turn)/10));
    const cards=b.roster.map(k=>{
      const cd=Math.max(0,Math.ceil(((b.returnAt[k]||0)-b.turn)/10));
      const placed=isHero(k)&&b.units.some(actor=>actor.id===k);
      const need=deployCost(b,k)-b.dp;
      const returning=isHero(k)&&b.costUses[k]&&!placed&&!cd&&need<=0;
      const badge=returning?'복귀 '+deployCost(b,k)+' DP':placed?'배치됨':cd?cd+'초':need>0?need+' 부족':deployCost(b,k)+' DP';
      return btn('piece',`${art(k)}<span>${PIECES[k].name}</span><small>${badge}</small>`,`class="tc-card${returning?' tc-returning':''}" data-id="${k}" aria-pressed="${!u&&k===id}"`);
    }).join('');
    const directions=Object.keys(DIRECTIONS).map(k=>btn('dir',dirName[k],`data-dir="${k}" aria-pressed="${dir===k}"`)).join('');
    const placeCheck=v&&canDeploy(b,id,v.x,v.y);
    return `<div class="tc-row tc-run">${b.phase==='ready'?btn('launch','습격 시작','class="tc-primary"'):btn('pause',b.paused?'전투 재개':'일시정지')}${btn('speed',b.speed+'배속')}${b.phase==='ready'&&!b.practice&&!b.units.length?btn('train','영구 훈련'):''}${b.phase==='ready'&&b.paused?btn('pause','배치 재개'):''}</div><div class="tc-deck">${cards}</div>${orders(b)}<div class="tc-detail"><h3>${p.name} <small>${p.role}</small></h3><p>${p.tile==='road'?'지상':'고지'} · 사거리 ${p.range} · 저지 ${p.block} · ${u?u.hp+'/'+u.maxHp+' HP':cost+' DP'}</p><p>${p.passive}${p.skill?' · '+p.skill:''}</p>${u?`${rotation(b,u)}<div class="tc-row">${p.skill?btn('skill',u.skillAt>b.turn?'기술 '+Math.ceil((u.skillAt-b.turn)/10)+'초':p.skill,b.paused||b.phase!=='fighting'||u.skillAt>b.turn?'disabled':'')+btn('auto',u.auto?'기술 자동':'기술 수동'):''}${btn('retreat','퇴각 +'+Math.floor(u.paid*CLOCK.refund)+' DP',b.paused?'disabled':'')}</div>`:v?`<div class="tc-row tc-dir" aria-label="배치 방향">${directions}</div><div class="tc-row">${btn('confirm',placeCheck.ok?'배치 확정':placeCheck.reason,placeCheck.ok?'class="tc-primary"':'disabled')}${btn('cancel','취소')}</div>`:`<p class="tc-tip">${cooldown?'재배치까지 '+cooldown+'초':'전장에서 '+(p.tile==='high'?'금빛 고지를':'길을')+' 선택하세요.'}</p>`}</div>${incoming(b)}`;
  }
  function render(){
    if(disposed)return;
    const b=state.activity?.battle,model=showLobby||!b?previewFor():b;
    if(unitId&&!b?.units.some(u=>u.uid===unitId)){
      unitId=null;selection=null;
      notice='빈자리에 배치할 동료를 고르세요.';
    }
    draw(b);
    const key=signature(b);if(!dirty&&key===lastKey)return;dirty=false;lastKey=key;
    const focus=focusKey(document.activeElement),scroll=panel.scrollTop,deckLeft=q('.tc-deck')?.scrollLeft||0;
    q('h2').textContent=MAPS[model.map].name;
    const keyboard=b&&!showLobby&&!confirmLeave&&!options&&!train&&b.phase!=='result'&&matchMedia('(pointer:fine)').matches;
    const hint=b?.phase==='ready'?'숫자 선택 · 방향키 이동 · Enter 배치 · WASD 방향 · H 추천 · G 시작':'P 일시정지 · F 기술 · 숫자 선택 · 방향키 이동 · Enter 배치';
    q('.tc-notice').textContent=notice||(keyboard?hint:'');
    const current=b&&!showLobby;
    const next=current?b.schedule[b.nextSpawn]:null,upcoming=next?(threat(b.chapter,next.id).name+' · '+(MAPS[b.map].routes.length===1?'대문':(routeName(b.map,next.lane)))):'마지막 방어';
    morph(status,current?`<b>HP ${b.gate}/6${lifeMeter(b.gate,6,b.gate<=2,reduced||!b.settings.intensity)}</b><span>웨이브 ${b.wave}/${b.schedule.at(-1).wave}</span><span>남은 적 ${b.schedule.length-b.nextSpawn+b.enemies.length+b.summons.length}</span><b>${b.dp} DP</b><small>${b.paused?'일시정지':next?Math.max(0,Math.ceil((next.at-b.turn)/10))+'초 뒤 '+upcoming:upcoming}</small>`:`<b>Lv. ${level}</b><span>${model.schedule.at(-1).wave} 웨이브</span><span>기본 ${rewardBase(level)}G</span>`);
    if(grid.dataset.map!==model.map||grid.dataset.active!==String(!!current)){
      grid.dataset.map=model.map;grid.dataset.active=String(!!current);
      grid.innerHTML=Array.from({length:42},(_,i)=>{const x=i%7,y=Math.floor(i/7),t=terrain(model.map,x,y);return btn('tile','',`data-x="${x}" data-y="${y}" aria-label="${x+1}열 ${y+1}행 ${tileName[t]}" ${!current||t==='rock'?'disabled':''}`);}).join('');
    }
    const body=confirmLeave?`<h3>방어전을 중단할까요?</h3><p>이번 전투의 승리 보상은 지급되지 않아요.</p>${btn('leave','중단하고 카페 복귀')}${btn('stay','전장에 머물기')}`:options?settings(b):!current?lobby():b.phase==='result'?result(b):train?upgrades(b):controls(b);
    // DP와 남은 시간 갱신이 누르고 있는 버튼을 교체하면 손을 뗄 때 클릭이 사라진다.
    if(current&&b.phase==='fighting'&&!confirmLeave&&!options)morph(panel,body);
    else{morph(panel,'');panel.innerHTML=body}
    if(!current&&!options&&!confirmLeave){
      if(lesson)panel.innerHTML=lessonCard();
      else panel.querySelector('.tc-selects').insertAdjacentHTML('beforebegin',
        '<div class="tc-letter">'+(expedition?dispatchLine(invasion(state),1):'배달길 · '+(routeGuests(state.defenseProgress?.highest||0)?'매 영업 소개 '+routeGuests(state.defenseProgress.highest)+'팀':'첫 승리부터 소개 손님'))+btn('lesson','방어 방법')+'</div>');
    }
    if(current&&!options&&!confirmLeave&&!train){
      if(b.phase==='ready'&&!b.paused&&!unitId){
        const tip=panel.querySelector('.tc-tip');
        if(tip&&scoutHighGround(b,piece)){
          tip.insertAdjacentHTML('beforebegin',btn('suggest','추천 자리 보기','class="tc-recommend"'));
        }else if(selection&&isHero(piece)&&canDeploy(b,piece,selection.x,selection.y).ok){
          const lanes=routeCounts(b.map,selection,stats(piece,b.training[piece]).range,dir);
          const line=lanes.map((n,i)=>routeName(b.map,i)+' '+n+'칸').join(' · ');
          panel.querySelector('.tc-dir').insertAdjacentHTML('afterend','<p class="tc-tip">공격 범위　'+line+'</p>');
        }
      }else if(b.phase==='result'&&b.won){
        const line=nextDefenseGoal(b);
        panel.querySelector('h3').insertAdjacentHTML('afterend','<p class="trail-trial">'+line+'</p>');
      }
    }
    if(!current||scoutRows.length)prepareScout();
    markTiles(current?b:null);
    status.classList.toggle('tc-crisis',!!current&&b.phase==='fighting'&&b.gate<=2);
    if(current&&b.phase==='fighting'&&!options&&!confirmLeave){
      const returning=b.roster.find(id=>isHero(id)&&b.costUses[id]&&b.returnAt[id]<=b.turn&&deployCost(b,id)<=b.dp&&!b.units.some(u=>u.id===id));
      if(returning&&!selection&&!b.paused)q('.tc-notice').textContent=PIECES[returning].name+' 복귀 가능 · 동료를 눌러 금빛 단상에 다시 배치하세요.';
      else if(b.gate<=2)q('.tc-notice').textContent='입구가 위험해요! '+(notice||'길에 방책을 세우거나 동료의 기술을 써 보세요.');
    }
    panel.scrollTop=scroll;
    const deck=q('.tc-deck');if(deck)deck.scrollLeft=deckLeft;
    if(focus){const el=[...panel.querySelectorAll('[data-tac]')].find(el=>focusKey(el)===focus);if(el)el.focus({preventScroll:true});}
  }
  function updatePreview(){preview=null;dirty=true;render();}
  function prepare(){
    if(action('prepare',{map,level,practice})){if(reduced&&!state.defenseProgress?.settings)action('settings',{settings:{...state.activity.battle.settings,intensity:0,shake:false,flash:false}});showLobby=false;train=false;selection=null;unitId=null;piece='neo';lastSound=0;notice='초기 DP로 먼저 배치한 뒤 습격을 시작하세요.';}
  }
  function dismissExit(){
    confirmLeave=false;
    if(pausedForExit)action('pause',{on:false});
    pausedForExit=false;
  }
  function click(e){
    const el=e.target.closest('[data-tac]');if(!el||!root.contains(el)||!el.matches('button'))return;
    const b=state.activity?.battle,u=b?.units.find(u=>u.uid===unitId),op=el.dataset.tac;
    hover=null;
    if(!audio&&['launch','confirm','pause'].includes(op)){try{const A=window.AudioContext||window.webkitAudioContext;if(A)audio=new A();}catch{}}
    if(audio?.state==='suspended')audio.resume().catch(()=>{});
    notice='';
    switch(op){
      case 'lesson':lesson=!lesson;panel.scrollTop=0;break;
      case 'prepare':case 'retry':prepare();break;
      case 'lobby':showLobby=true;level=Math.min(20,(state.defenseProgress.highest||0)+1);break;
      case 'tile':{const x=+el.dataset.x,y=+el.dataset.y,hit=b?.units.find(v=>v.x===x&&v.y===y);unitId=hit?.uid||null;selection={x,y};
        if(hit)piece=hit.id;
        else{const check=canDeploy(b,piece,x,y);notice=check.ok?'공격할 방향을 고른 뒤 배치를 확정하세요.':check.reason;}
        break;}
      case 'hero':case 'piece':piece=el.dataset.id;unitId=null;selection=null;
        if(op==='piece'){
          const existing=isHero(piece)&&b.units.find(actor=>actor.id===piece);
          if(existing){unitId=existing.uid;selection={x:existing.x,y:existing.y};}
          else if(b.returnAt[piece]>b.turn)notice=Math.ceil((b.returnAt[piece]-b.turn)/10)+'초 후 다시 배치할 수 있어요.';
          else if(deployCost(b,piece)>b.dp)notice='배치 포인트가 '+(deployCost(b,piece)-b.dp)+' 더 필요해요.';
          else notice=PIECES[piece].tile==='high'?'금빛 고지를 누르세요.':'강조된 길을 누르세요.';
        }
        break;
      case 'suggest':{
        const plan=scoutHighGround(b,piece);
        if(!plan)break;
        selection={...plan.tile};dir=plan.dir;
        notice=PIECES[piece].name+' · '+(selection.x+1)+'열 '+(selection.y+1)+'행 · '+dirName[dir]+' 방향';
        break;
      }
      case 'dir':dir=el.dataset.dir;break;
      case 'confirm':if(selection&&action('place',{id:piece,...selection,dir})){
        const placed=b.units.find(v=>v.x===selection.x&&v.y===selection.y);
        unitId=placed?.uid||null;
        if(!placed)selection=null;
        notice='배치를 마쳤어요.';
      }break;
      case 'cancel':selection=null;unitId=null;break;
      case 'retreat':if(u&&action('retreat',{uid:u.uid})){unitId=null;selection=null;}break;
      case 'skill':if(u)action('skill',{uid:u.uid});break;
      case 'auto':if(u)action('auto',{uid:u.uid,on:!u.auto});break;
      case 'freeze':case 'supply':
        if(action('order',{order:op==='freeze'?'bell':'supply'}))notice=op==='freeze'?'적의 발을 묶었어요. 보스는 1초 뒤 움직여요.':'배치 포인트를 보충했어요.';
        break;
      case 'rotate':if(u&&action('rotate',{uid:u.uid,dir:el.dataset.dir}))notice=dirName[u.dir]+'으로 전환했어요.';break;
      case 'launch':action('launch');break;
      case 'pause':action('pause',{on:!b.paused});break;
      case 'speed':action('speed',{speed:b.speed===1?2:1});break;
      case 'train':train=!train;break;
      case 'upgrade':
        if(performance.now()-lastPurchase>=450&&e.detail<=1&&action('upgrade',{id:piece,rank:Number(el.dataset.rank)}))lastPurchase=performance.now();
        break;
      case 'branch':action('specialize',{id:piece,branch:+el.dataset.id});break;
      case 'options':options=!options;break;
      case 'exit':if(!showLobby&&b&&b.phase!=='result'){confirmLeave=true;pausedForExit=b.phase==='fighting'&&!b.paused;if(pausedForExit)action('pause',{on:true});}else exit();break;
      case 'leave':exit();return;
      case 'stay':dismissExit();break;
    }
    dirty=true;render();
    if(op==='tile'||op==='suggest'||op==='piece'&&unitId)q('.tc-detail')?.scrollIntoView({block:'nearest'});
    if((op==='piece'&&!unitId)||['prepare','cancel','retry','launch','lobby'].includes(op))panel.scrollTop=0;
    if(op==='lesson')q('[data-tac="lesson"]')?.focus({preventScroll:true});
  }
  function change(e){
    const el=e.target,op=el.dataset.tac,b=state.activity?.battle;
    if(op==='map')map=el.value;
    else if(op==='level')level=+el.value;
    else if(op==='practice'){practice=el.checked;level=1;}
    else if(b&&['shake','flash','volume','intensity'].includes(op))action('settings',{settings:{...b.settings,[op]:el.type==='checkbox'?el.checked:+el.value}});
    updatePreview();
  }
  function escape(e){
    if(e.key!=='Escape'){
      const b=state.activity?.battle;
      if(!disposed&&!showLobby&&!options&&!lesson&&!train&&!confirmLeave&&b&&b.phase!=='result')defenseKey(e,root,b,selection);
      return;
    }
    e.preventDefault();e.stopImmediatePropagation();
    if(options)options=false;else if(lesson)lesson=false;else if(confirmLeave)dismissExit();else if(selection){selection=null;unitId=null;}else{q('[data-tac="exit"]').click();return;}
    dirty=true;render();
  }
  function conceal(){if(document.hidden){const b=state.activity?.battle;if(b?.phase==='fighting'&&!b.paused)action('pause',{on:true});last=0;lag=0;}}
  let lastScout=0;
  function loop(t){
    if(disposed)return;
    const b=state.activity?.battle;
    if(b&&!showLobby&&b.phase==='fighting'&&!b.paused&&!document.hidden){
      if(last)lag+=Math.max(0,t-last);
      // 밀린 활성 시간은 다음 프레임으로 넘긴다. 느린 기기에서 판정 시간이 사라지지 않는다.
      for(let chunk=0;chunk<6&&lag>=CLOCK.step&&b.phase==='fighting';chunk++){
        const ms=Math.min(300,Math.floor(lag/CLOCK.step)*CLOCK.step);lag-=ms;
        const r=send({type:'tactics.tick',ms,sessionId:state.activity.id,runId:b.runId});
        if(!r?.ok){notice=r?.reason||'저장 상태를 확인해 주세요.';lag=0;break;}
      }
      sound(b);
    }else lag=0;
    last=t;
    if(!document.hidden&&(dirty||t-playhead>=(b?.phase==='fighting'&&!b.paused?100:250))){render();playhead=t;}
    else if(!document.hidden&&b?.phase==='fighting'&&!b.paused&&b.settings.intensity&&!showLobby)draw(b);
    if(scoutRows.length&&!document.hidden&&t-lastScout>=65){drawScout(t);lastScout=t;}
    raf=requestAnimationFrame(loop);
  }
  root.addEventListener('click',click);root.addEventListener('change',change);
  window.addEventListener('keydown',escape,true);document.addEventListener('visibilitychange',conceal);
  if(reduced&&state.activity.battle&&!state.defenseProgress?.settings)action('settings',{settings:{...state.activity.battle.settings,intensity:0,shake:false,flash:false}});
  render();raf=requestAnimationFrame(loop);
  return ()=>{disposed=true;cancelAnimationFrame(raf);root.removeEventListener('click',click);root.removeEventListener('change',change);window.removeEventListener('keydown',escape,true);document.removeEventListener('visibilitychange',conceal);audio?.close().catch(()=>{});field.dispose();root.replaceChildren();};
}
