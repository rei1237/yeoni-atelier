import {expeditionLink} from './expedition-link.js';
import {activityVolume} from './audio.js';
import {CLOCK,MAPS,PIECES,ENEMIES,DIRECTIONS,terrain,stats,upgradeCost,MAX_RANK,firstBonus,rewardBase,scheduleFor,isHero} from '../data/tactics.js';
import {canDeploy,deployCost} from '../game/tactics.js';
import {mountField} from '../render/tactics-view.js';
const tileName={entry:'출현구',exit:'보호 목표',rock:'장식 지형',high:'고지',road:'길'};
const dirName={north:'위',east:'오른쪽',south:'아래',west:'왼쪽'};
const btn=(op,label,attrs='')=>`<button type="button" data-tac="${op}" ${attrs}>${label}</button>`;
const option=(id,name,selected)=>`<option value="${id}" ${selected?'selected':''}>${name}</option>`;
const art=(id,visit=false)=>{
  const p=PIECES[id];
  if(visit&&p.actor)return `<img class="tc-portrait" src="assets/illustrated/portraits/${id==='seohanbi'?id:p.actor}.webp" alt="">`;
  return p.actor?`<span class="tc-face" style="background-image:url('assets/illustrated/actors/${p.actor}.webp')"></span>`:`<img class="tc-object" src="assets/illustrated/objects/${p.object}.webp" alt="">`;};
export function mountDefense(root,{state,send,exit,expedition=false}){
  let map=state.activity.battle?.map||'cafe',level=state.activity.battle?.level||Math.min(20,(state.defenseProgress?.highest||0)+1);
  let practice=false,showLobby=!state.activity.battle,piece='neo',selection=null,unitId=null,dir='north',notice='',confirmLeave=false,options=false,train=false;
  let pausedForExit=false,lesson=false;
  let lastPurchase=-Infinity;
  let last=0,lag=0,raf,dirty=true,lastKey='',audio,disposed=false,playhead=0,lastSound=0,preview;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const markup=`<section class="tc-room" aria-label="방어 의뢰판"><header class="tc-head"><div><small>연이의 아틀리에 · 방어 의뢰판</small><h2></h2></div><div class="tc-tools">${btn('options','설정')}${btn('exit','카페로')}</div></header><div class="tc-status" aria-label="전투 현황"></div><div class="tc-work"><div class="tc-front"><div class="tc-board"><canvas aria-label="전술 전장"></canvas><div class="tc-grid" aria-label="전장 타일"></div></div><div class="tc-legend">금빛 고지 · 황토색 길 · 붉은 출현구 · 푸른 보호 목표</div></div><section class="tc-panel" aria-label="전술 조작"></section></div><p class="tc-notice" role="status"></p></section>`;
  root.innerHTML=markup;
  const q=s=>root.querySelector(s),panel=q('.tc-panel'),grid=q('.tc-grid'),status=q('.tc-status'),field=mountField(q('canvas'),expedition);
  function action(op,fields={}){
    const b=state.activity?.battle;
    const r=send({type:'tactics.'+op,sessionId:state.activity?.id,runId:b?.runId,...fields});
    if(!r?.ok)notice=r?.reason||'명령을 저장하지 못했어요.';
    dirty=true;return r?.ok;
  }
  function previewFor(){
    if(!preview||preview.map!==map||preview.level!==level){
      preview={map,level,turn:0,clock:0,units:[],shots:[],effects:[],schedule:scheduleFor(level,map),settings:{intensity:0},enemies:[]};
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
    return JSON.stringify([showLobby,map,level,practice,piece,selection,unitId,dir,confirmLeave,options,train,notice,b?.phase,b?.paused,b?.speed,b?.dp,b?.wave,b?.nextSpawn,b?.gate,b?.metrics?.leaks,b?.units.map(u=>[u.uid,u.hp,Math.max(0,Math.ceil((u.skillAt-b.turn)/10)),u.auto]),Math.floor((b?.turn||0)/10)]);
  }
  function lobby(){
    const max=practice?20:Math.min(20,(state.defenseProgress?.highest||0)+1),list=previewFor().schedule;
    const foes=[...new Set(list.map(s=>s.id))];
    return `<h3>방어 의뢰 선택</h3>${state.meta.devData&&new URLSearchParams(globalThis.location?.search).get('dev')==='1'?expedition?expeditionLink():expeditionLink('title',true):''}<div class="tc-selects"><label>전장<select data-tac="map">${Object.entries(MAPS).map(([k,v])=>option(k,v.name,k===map)).join('')}</select></label><label>방어 레벨<select data-tac="level">${Array.from({length:max},(_,i)=>option(i+1,'Lv. '+(i+1),level===i+1)).join('')}</select></label></div><p>${MAPS[map].subtitle}</p><h4>예고된 적</h4><ul class="tc-foes">${foes.map(id=>`<li><strong>${ENEMIES[id].name}</strong><span>${ENEMIES[id].hint}</span></li>`).join('')}</ul><p class="tc-pay">승리 ${rewardBase(level)}G · 첫 클리어 +${firstBonus(level)}G<br><small>기지 잔여 HP에 따라 성적 보너스 최대 15%</small></p>${state.meta.devData?`<label class="tc-check"><input type="checkbox" data-tac="practice" ${practice?'checked':''}> 개발 전투실 · 전체 편성 · 무보상</label>`:''}${btn('prepare','편성·배치하기','class="tc-primary"')}`;
  }
  function settings(b){
    if(!b||showLobby)return '<p>전투를 준비하면 배속과 효과를 조절할 수 있어요.</p>'+btn('options','닫기');
    const s=b.settings;
    return `<h3>전투 연출</h3><label>효과 강도<select data-tac="intensity">${[[0,'끄기'],[.5,'잔잔하게'],[1,'기본']].map(([v,n])=>option(v,n,s.intensity===v)).join('')}</select></label><label>효과음 음량<input type="range" data-tac="volume" min="0" max="1" step=".05" value="${s.volume}"></label>${['shake','flash'].map(k=>`<label class="tc-check"><input type="checkbox" data-tac="${k}" ${s[k]?'checked':''}> ${k==='shake'?'화면 흔들림':'피격 밝기 효과'}</label>`).join('')}${btn('options','설정 닫기')}`;
  }
  function lessonCard(){
    return `<section class="visit-lesson">
     <h3>꽃길의 첫 방어</h3>
     <p>루나　연이 언니, 대문에서 발소리가 나! 난 길 위에 서 있을게.</p>
     <ol><li>편성 화면에서 영냥이를 골라요. 빗금이 있는 칸은 지금 가진 배치 포인트로 놓을 수 있어요.</li>
     <li>금빛 고지를 누르고 적이 올 길을 향해 방향을 골라요. 범위를 확인하고 배치를 확정해요.</li>
     <li>루나는 길에서 적을 막아요. 습격을 시작하고 마지막 웨이브까지 카페의 HP를 지켜요.</li></ol>
     ${btn('lesson','의뢰로 돌아가기','class="tc-primary"')}
    </section>`;
  }
  function markTiles(b){
    const active=b&&!unitId&&!options&&!confirmLeave&&!train&&b.phase!=='result'&&!b.paused;
    for(const cell of grid.children){
      const x=+cell.dataset.x,y=+cell.dataset.y;
      const open=!!active&&canDeploy(b,piece,x,y).ok;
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
    return `<h3>${b.won?'방어 성공':'기지 방어 실패'}</h3><p>처치 ${b.metrics.kills} · 누출 ${b.metrics.leaks} · 남은 기지 HP ${b.gate}/6</p><p class="tc-pay">${r.gold||0}G<br><small>기본 ${r.base||0} · 첫 클리어 ${r.first||0} · 성적 ${r.merit||0}</small></p><p>${b.practice?'개발 전투실 기록':`개방한 최고 레벨 ${Math.min(20,(state.defenseProgress.highest||0)+1)}`}</p><div class="tc-row">${btn('retry','같은 의뢰 재도전','class="tc-primary"')}${btn('lobby','의뢰 선택')}${btn('exit','카페 복귀')}</div>`;
  }
  function controls(b){
    const u=b.units.find(u=>u.uid===unitId),id=u?.id||piece,p=stats(id,b.training[id]),cost=deployCost(b,id),v=selection;
    const cooldown=Math.max(0,Math.ceil(((b.returnAt[id]||0)-b.turn)/10));
    const cards=b.roster.map(k=>{
      const cd=Math.max(0,Math.ceil(((b.returnAt[k]||0)-b.turn)/10));
      const placed=expedition&&isHero(k)&&b.units.some(actor=>actor.id===k);
      const need=deployCost(b,k)-b.dp;
      const badge=placed?'배치됨':cd?cd+'초':expedition&&need>0?need+' 부족':deployCost(b,k)+' DP';
      return btn('piece',`${art(k,expedition)}<span>${PIECES[k].name}</span><small>${badge}</small>`,`class="tc-card" data-id="${k}" aria-pressed="${!u&&k===id}"`);
    }).join('');
    const directions=Object.keys(DIRECTIONS).map(k=>btn('dir',dirName[k],`data-dir="${k}" aria-pressed="${dir===k}"`)).join('');
    const placeCheck=v&&canDeploy(b,id,v.x,v.y);
    return `<div class="tc-row tc-run">${b.phase==='ready'?btn('launch','습격 시작','class="tc-primary"'):btn('pause',b.paused?'전투 재개':'일시정지')}${btn('speed',b.speed+'배속')}${b.phase==='ready'&&!b.practice&&!b.units.length?btn('train','영구 훈련'):''}${b.phase==='ready'&&b.paused?btn('pause','배치 재개'):''}</div><div class="tc-deck">${cards}</div><div class="tc-detail"><h3>${p.name} <small>${p.role}</small></h3><p>${p.tile==='road'?'지상':'고지'} · 사거리 ${p.range} · 저지 ${p.block} · ${u?u.hp+'/'+u.maxHp+' HP':cost+' DP'}</p><p>${p.passive}${p.skill?' · '+p.skill:''}</p>${u?`<div class="tc-row">${p.skill?btn('skill',u.skillAt>b.turn?'기술 '+Math.ceil((u.skillAt-b.turn)/10)+'초':p.skill,b.paused||b.phase!=='fighting'||u.skillAt>b.turn?'disabled':'')+btn('auto',u.auto?'기술 자동':'기술 수동'):''}${btn('retreat','퇴각 +'+Math.floor(u.paid*CLOCK.refund)+' DP',b.paused?'disabled':'')}</div>`:v?`<div class="tc-row tc-dir" aria-label="배치 방향">${directions}</div><div class="tc-row">${btn('confirm',placeCheck.ok?'배치 확정':placeCheck.reason,placeCheck.ok?'class="tc-primary"':'disabled')}${btn('cancel','취소')}</div>`:`<p class="tc-tip">${cooldown?'재배치까지 '+cooldown+'초':'전장에서 '+(p.tile==='high'?'금빛 고지':'길')+'를 선택하세요.'}</p>`}</div>`;
  }
  function render(){
    if(disposed)return;
    const b=state.activity?.battle,model=showLobby||!b?previewFor():b;
    const selectedUnit=b?.units.find(u=>u.uid===unitId);
    const selected=selectedUnit||selection, p=PIECES[selectedUnit?.id||piece],ms=stats(selectedUnit?.id||piece,b?.training?.[selectedUnit?.id||piece]);
    field.draw(model,!showLobby&&selected?{...selected,range:ms.range,dir:selectedUnit?.dir||dir,omni:!p.actor}:null);
    const key=signature(b);if(!dirty&&key===lastKey)return;dirty=false;lastKey=key;
    const focus=focusKey(document.activeElement),scroll=panel.scrollTop;
    q('h2').textContent=MAPS[model.map].name;
    q('.tc-notice').textContent=notice;
    const current=b&&!showLobby;
    const next=current?b.schedule[b.nextSpawn]:null,upcoming=next?(ENEMIES[next.id].name+' · '+(MAPS[b.map].routes.length===1?'대문':(next.lane===0?'첫째 길':'둘째 길'))):'마지막 방어';
    status.innerHTML=current?`<b>HP ${b.gate}/6</b><span>웨이브 ${b.wave}/${b.schedule.at(-1).wave}</span><span>남은 적 ${b.schedule.length-b.nextSpawn+b.enemies.length+b.summons.length}</span><b>${b.dp} DP</b><small>${b.paused?'일시정지':next?'다음 '+upcoming:upcoming}</small>`:`<b>Lv. ${level}</b><span>${model.schedule.at(-1).wave} 웨이브</span><span>기본 ${rewardBase(level)}G</span>`;
    if(grid.dataset.map!==model.map||grid.dataset.active!==String(!!current)){
      grid.dataset.map=model.map;grid.dataset.active=String(!!current);
      grid.innerHTML=Array.from({length:42},(_,i)=>{const x=i%7,y=Math.floor(i/7),t=terrain(model.map,x,y);return btn('tile','',`data-x="${x}" data-y="${y}" aria-label="${x+1}열 ${y+1}행 ${tileName[t]}" ${!current||t==='rock'?'disabled':''}`);}).join('');
    }
    panel.innerHTML=confirmLeave?`<h3>방어전을 중단할까요?</h3><p>이번 전투의 승리 보상은 지급되지 않아요.</p>${btn('leave','중단하고 카페 복귀')}${btn('stay','전장에 머물기')}`:options?settings(b):!current?lobby():b.phase==='result'?result(b):train?upgrades(b):controls(b);
    if(expedition){
      if(!current&&!options&&!confirmLeave){
        if(lesson)panel.innerHTML=lessonCard();
        else panel.querySelector('.tc-selects').insertAdjacentHTML('beforebegin',
          '<div class="tc-letter">루나　대문 쪽 좀 봐! 카페까지 오기 전에 막아 줘.'+btn('lesson','방어 방법')+'</div>');
      }
      markTiles(current?b:null);
      status.classList.toggle('tc-crisis',!!current&&b.phase==='fighting'&&b.gate<=2);
      if(current&&b.phase==='fighting'&&b.gate<=2)q('.tc-notice').textContent='입구가 위험해요! '+(notice||'길에 방책을 세우거나 동료의 기술을 써 보세요.');
    }
    panel.scrollTop=scroll;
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
    if(!audio&&['launch','confirm','pause'].includes(op)){try{const A=window.AudioContext||window.webkitAudioContext;if(A)audio=new A();}catch{}}
    if(audio?.state==='suspended')audio.resume().catch(()=>{});
    notice='';
    switch(op){
      case 'lesson':lesson=!lesson;panel.scrollTop=0;break;
      case 'prepare':case 'retry':prepare();break;
      case 'lobby':showLobby=true;level=Math.min(20,(state.defenseProgress.highest||0)+1);break;
      case 'tile':{const x=+el.dataset.x,y=+el.dataset.y,hit=b?.units.find(v=>v.x===x&&v.y===y);unitId=hit?.uid||null;selection={x,y};
        if(expedition&&!hit){const check=canDeploy(b,piece,x,y);notice=check.ok?'공격할 방향을 고른 뒤 배치를 확정하세요.':check.reason;}
        break;}
      case 'hero':case 'piece':piece=el.dataset.id;unitId=null;selection=null;
        if(expedition&&op==='piece'){
          const existing=isHero(piece)&&b.units.find(actor=>actor.id===piece);
          if(existing){unitId=existing.uid;selection={x:existing.x,y:existing.y};}
          else if(deployCost(b,piece)>b.dp)notice='배치 포인트가 '+(deployCost(b,piece)-b.dp)+' 더 필요해요.';
          else notice=PIECES[piece].tile==='high'?'빗금이 있는 고지를 누르세요.':'빗금이 있는 길을 누르세요.';
        }
        break;
      case 'dir':dir=el.dataset.dir;break;
      case 'confirm':if(selection&&action('place',{id:piece,...selection,dir})){
        const placed=expedition&&b.units.find(v=>v.x===selection.x&&v.y===selection.y);
        unitId=placed?.uid||null;
        if(!placed)selection=null;
        notice='배치를 마쳤어요.';
      }break;
      case 'cancel':selection=null;unitId=null;break;
      case 'retreat':if(u&&action('retreat',{uid:u.uid})){unitId=null;selection=null;}break;
      case 'skill':if(u)action('skill',{uid:u.uid});break;
      case 'auto':if(u)action('auto',{uid:u.uid,on:!u.auto});break;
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
    if(expedition){
      if(op==='tile')panel.scrollTop=panel.scrollHeight;
      if(['prepare','confirm','cancel','retry','launch','piece','lobby'].includes(op))panel.scrollTop=0;
      if(op==='lesson')q('[data-tac="lesson"]')?.focus({preventScroll:true});
    }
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
    if(e.key!=='Escape')return;
    e.preventDefault();e.stopImmediatePropagation();
    if(options)options=false;else if(lesson)lesson=false;else if(confirmLeave)dismissExit();else if(selection){selection=null;unitId=null;}else{q('[data-tac="exit"]').click();return;}
    dirty=true;render();
  }
  function conceal(){if(document.hidden){const b=state.activity?.battle;if(b?.phase==='fighting'&&!b.paused)action('pause',{on:true});last=0;lag=0;}}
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
    if(dirty||t-playhead>=100){render();playhead=t;}
    raf=requestAnimationFrame(loop);
  }
  root.addEventListener('click',click);root.addEventListener('change',change);
  window.addEventListener('keydown',escape,true);document.addEventListener('visibilitychange',conceal);
  if(reduced&&state.activity.battle&&!state.defenseProgress?.settings)action('settings',{settings:{...state.activity.battle.settings,intensity:0,shake:false,flash:false}});
  render();raf=requestAnimationFrame(loop);
  return ()=>{disposed=true;cancelAnimationFrame(raf);root.removeEventListener('click',click);root.removeEventListener('change',change);window.removeEventListener('keydown',escape,true);document.removeEventListener('visibilitychange',conceal);audio?.close().catch(()=>{});field.dispose();root.replaceChildren();};
}
