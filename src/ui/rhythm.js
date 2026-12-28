import {ribbons,rehearsal} from './encore.js';
import {expeditionLink} from './expedition-link.js';
import {rhythmSteps} from './visit-lessons.js';
import {activityVolume,cafeSound} from './audio.js';
import {PERFORMANCE_TRACKS,DIFFICULTIES,chartFor} from '../data/rhythm-charts.js';
import {mountReview} from './recital-review.js';
import {mountWarmup} from './rhythm-warmup.js';
import {villagePreview,villageBreakdown} from './village-bonus.js';
import {createPlay,advancePlay,applyInput,WINDOWS,summarizePlay} from '../game/rhythm.js';
import {audibleTime,inputTime,timingReport} from './rhythm-clock.js';
import {stageField} from './rhythm-field.js';
import {QUARTET_TRACK,quartetReady} from '../data/quartet.js';
import {quartetURL} from '../audio/quartet.js';
import {quartetStage,members} from '../render/quartet-stage.js';
import {stageModes,quartetSelector,groupPoster,quartetResult} from './rhythm-quartet.js';
import {startCalibration} from './rhythm-calibration.js';
import {original,bandSong,recording,albums} from '../data/album.js';
import {openAlbum} from './album-picker.js';
import {loadAlbum} from '../audio/album-source.js';
import {stageHits} from '../audio/stage-hits.js';
import {esc} from './dom.js';

const keys=['KeyD','KeyF','KeyJ','KeyK'];
const timeLabel=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0');
const config={speed:[650,2600,1450],volume:[0,100,65],hits:[0,100,60],input:[-240,240,0],display:[-240,240,0]};
function readSettings(settingsKey){
  let data={};
  try{data=JSON.parse(localStorage.getItem(settingsKey))||{};}catch{}
  return Object.fromEntries(Object.entries(config).map(([key,[lo,hi,defaultValue]])=>[key,Number.isFinite(data[key])?Math.max(lo,Math.min(hi,data[key])):defaultValue]));
}
function button(action,label,cls=''){
  return '<button type="button" class="'+cls+'" data-rhythm="'+action+'">'+label+'</button>';
}
function settingsHtml(options){
  const labels={volume:'공연 음량',hits:'타격음',input:'입력 보정',display:'표시 보정',speed:'노트 이동 시간'};
  return '<details class="rh-settings"><summary>속도·음량·보정</summary>'+
    Object.entries(labels).map(([k,label])=>'<label>'+label+' <output data-for="'+k+'">'+options[k]+((k==='volume'||k==='hits')?'%':' ms')+'</output><input aria-label="'+label+'" type="range" data-option="'+k+'" min="'+config[k][0]+'" max="'+config[k][1]+'" step="'+(k==='speed'?50:k==='volume'?1:5)+'" value="'+options[k]+'"></label>').join('')+
    '<p>늦게 누르면 입력 보정을 높이세요. 표시 보정을 높이면 노트만 먼저 내려와요. 무대는 음악에 맞춰 움직여요.</p>'+button('calibrate','터치 박자 측정')+'</details>';
}
export function mountPerformance(root,{state,send,exit,monthly=false,expedition=false}){
  const abort=new AbortController(),signal=abort.signal;
  const settingsKey=expedition?'yeoni-atelier.dev-expedition.performance-settings.v1':'yeoni-atelier.performance-settings.v1';
  const options=readSettings(settingsKey);
  const localMedia=new Audio(),streamMedia=new Audio(),hits=stageHits();
  let media=streamMedia,albumURL,preparing;
  media.preload='auto';media.volume=activityVolume('music',options.volume/100);media.playsInline=true;
  const host=document.createElement('section');host.className='rh-stage';root.append(host);
  let track=PERFORMANCE_TRACKS[0],difficulty='normal',phase='select',run=null,play=null,log=[],raf=0,timer=0,loadTimer=0,generation=0,field=null,context=null,node=null,closed=false;
  let scoredPlay,scoredPoints,closeEcho,offsets=[],warm;
  let lastPaint=-1,playedUntil=0,info='',receipt=state.activity?.receipt||null,stopCalibration=null;
  const keyOwners=new Map(),pressed=new Map();
  const $=q=>host.querySelector(q);
  const quartet=()=>bandSong(track.id);
  const songById=id=>!monthly&&bandSong(id)?original(id)||QUARTET_TRACK:PERFORMANCE_TRACKS.find(t=>t.id===id);
  let localSong;
  const source=()=>track===QUARTET_TRACK?(localSong??=quartetURL()):albumURL||track.url;
  const bpm=()=>recording(track.id)?.bpm||track.bpm;
  const duration=()=>recording(track.id)?.duration||track.duration;
  function releaseAlbum(){
    preparing?.abort();preparing=null;
    if(albumURL?.startsWith('blob:'))URL.revokeObjectURL(albumURL);
    albumURL=null;
  }
  async function prepare(){
    if(preparing){preparing.abort();preparing=null;select();return;}
    if(phase!=='select'||!original(track.id))return;
    stopPreview();stopCalibration?.();stopCalibration=null;
    const controller=preparing=new AbortController();
    const button=$('[data-rhythm=prepare]');
    button.textContent='준비 취소';
    const lock=host.querySelectorAll('[data-level], [data-rhythm=preview], [data-rhythm=calibrate]');
    lock.forEach(key=>key.disabled=true);
    const limit=setTimeout(()=>controller.abort(),90000);
    try{
      const url=await loadAlbum(track.id,controller.signal,message);
      if(preparing!==controller){URL.revokeObjectURL(url);return;}
      preparing=null;albumURL=url;select();
      $('[data-rhythm=start]').focus({preventScroll:true});
    }catch{
      if(preparing!==controller)return;
      preparing=null;button.textContent='다시 준비';
      message('원곡을 분석하지 못했어요. 연결을 확인한 뒤 다시 시도해 주세요.');
    }finally{clearTimeout(limit);lock.forEach(key=>key.disabled=false)}
  }
  // 선곡 미리 듣기는 공연 세션을 열지 않는다. 동일 미디어를 비운 뒤에만 판정을 시작한다.
  let audition=0,previewing=false;
  function stopPreview(){
    if(!previewing)return;
    previewing=false;audition++;clearTimeout(timer);clearTimeout(loadTimer);
    media.pause();media.removeAttribute('src');media.load();
    const key=$('[data-rhythm="preview"]');
    if(key){key.setAttribute('aria-pressed','false');key.textContent='미리 듣기';}
  }
  async function preview(){
    if(phase!=='select'||preparing)return;
    if(previewing){stopPreview();return;}
    if($('.rh-calibration')){message('박자 측정을 끝낸 뒤 들어 주세요.');return;}
    if(!activityVolume('music',options.volume)){message('음소거와 공연 음량을 확인해 주세요.');return;}
    const token=++audition,key=$('[data-rhythm="preview"]');
    previewing=true;message('');key.textContent='준비 중 · 취소';key.setAttribute('aria-pressed','true');
    const error=()=>{
      if(token!==audition)return;
      stopPreview();message('미리 듣기가 끊겼어요. 연결을 확인해 주세요.');
    };
    loadTimer=setTimeout(error,12000);
    try{
      media.src=source();
      await media.play();
      if(token!==audition)return;
      clearTimeout(loadTimer);key.textContent='듣기 멈춤';
      timer=setTimeout(stopPreview,12000);
    }catch{error();}
  }
  function selectionTools(chart){
    const cover=$('.rh-cover');
    cover.removeAttribute('role');cover.removeAttribute('aria-label');
    cover.innerHTML='<b>'+(bpm()?bpm()+' BPM':albums[track.album])+'</b><div>'+button('preview','미리 듣기')+button('guide','연주 방법')+'</div>';
    $('[data-rhythm="preview"]').setAttribute('aria-pressed','false');
    $('[data-rhythm="guide"]').setAttribute('aria-expanded','false');
    $('.rh-head').insertAdjacentHTML('afterend','<section class="visit-lesson" hidden><h3>첫 박자를 맞춰 봐</h3>'+
      '<p>연이　짧은 음은 아래 판정선에 닿을 때 한 번, 꼬리가 있는 음은 끝까지 눌러 줘!</p>'+
      '<p>'+(quartet()?'곡 고르기에서 함께 부를 노래를 찾아요.':'위아래 방향키로 곡을 골라요.')+' 좌우는 난이도, Enter는 시작, P는 일시정지와 재개예요.</p>'+
      '<p>왼쪽부터 D · F · J · K 또는 네 칸을 눌러요. 오차가 '+WINDOWS.Perfect+'ms 안이면 Perfect, '+WINDOWS.Great+'ms 안이면 Great, '+WINDOWS.Good+'ms 안이면 Good이에요.</p>'+
      '<p>'+(original(track.id)?'원곡의 박자와 강약에 맞춰 음표가 내려와요. 두 줄이 함께 빛나면 두 손으로 눌러요.':quartet()?'네오가 네 박자를 짚어 주면 첫 음이 도착해요. 네 사람의 솔로가 끝나면 합주가 시작돼요.':rhythmSteps[2])+'</p>'+button('guide','선곡으로')+'</section>');
    warm=mountWarmup($('.visit-lesson'),chart,difficulty,DIFFICULTIES[difficulty]);
  }
  function heading(){
    host.classList.toggle('rh-quartet',quartet());
    const title=quartet()?'데스티노바':monthly?'월간 콘서트':'달빛 무대';
    const modes=phase==='select'&&!monthly?stageModes(quartet()):'';
    return '<header class="rh-head"><div><span>'+title+'</span><h2>'+(phase==='select'?'공연 선곡':esc(track.name))+'</h2></div>'+button('exit','카페로')+'</header>'+modes;
  }
  function message(text){
    info=text;const target=$('.rh-message');if(target)target.textContent=text;
  }
  function cleanupTime(){clearTimeout(timer);clearTimeout(loadTimer);cancelAnimationFrame(raf);timer=0;loadTimer=0;raf=0;}
  function clearSources(){
    stopPreview();
    if($('.rh-echo'))closeEcho?.();
    stopCalibration?.();stopCalibration=null;
    cleanupTime();generation++;phase='idle';media.pause();media.removeAttribute('src');media.load();
    if(localSong){URL.revokeObjectURL(localSong);localSong=null;}
    field?.dispose();field=null;keyOwners.clear();pressed.clear();
  }
  function select(){
    preparing?.abort();preparing=null;
    clearSources();run=null;play=null;log=[];phase='select';info='';
    media=albumURL?.startsWith('blob:')||track===QUARTET_TRACK?localMedia:streamMedia;
    media.volume=activityVolume('music',options.volume/100);media.playsInline=true;
    const chart=chartFor(track.id,difficulty);
    const ready=!!chart&&(!original(track.id)||!!albumURL);
    const last=ready&&state.performanceRecords?.[chart.key+'@'+chart.version];
    const practice=quartet()&&!quartetReady(state);
    if(quartet())host.innerHTML=heading()+quartetSelector({track,chart,ready,practice,difficulty,duration:ready?timeLabel(duration()):'',last,settings:settingsHtml(options),button});
    else host.innerHTML=heading()+'<div class="rh-selector"><div class="rh-cover" role="img" aria-label="달빛 음악실 일러스트"></div><div class="rh-program">'+(expedition?expeditionLink():'')+'<h3>'+(expedition?'맨 뒷줄까지 들려줄 곡':'오늘의 곡')+'</h3><div class="rh-tracklist">'+PERFORMANCE_TRACKS.map((s,i)=>'<button type="button" data-song="'+s.id+'" aria-pressed="'+(s===track)+'"><small>0'+(i+1)+'</small><span><b>'+s.name+'</b><em>'+s.artistName+'</em></span></button>').join('')+'</div><h3>난이도</h3><div class="rh-difficulties">'+Object.entries(DIFFICULTIES).map(([id,name])=>'<button type="button" data-level="'+id+'" aria-pressed="'+(id===difficulty)+'">'+name+'</button>').join('')+'</div><p class="rh-meta">'+timeLabel(chart.end)+' 무대 편곡 · '+chart.notes.length+'노트 · '+(last?'최고 '+last.score.toLocaleString():'첫 도전')+'</p>'+settingsHtml(options)+button('start','연주 준비하기','rh-primary')+'<p class="rh-message" role="status"></p></div></div>';
    selectionTools(chart);
    if(quartet())$('.rh-cover').insertAdjacentHTML('afterbegin','<strong class="qt-title">DEST1NOVA</strong>'+groupPoster()+
      '<p class="qt-story">'+(original(track.id)?'원곡의 박자에 맞춰 네 사람의 조명이 바뀌어요.':'마감 종이 울리면, 장부 속 빚을 한 줄씩 지워 가는 우리 카페의 노래.')+'</p>');
    if(!ready)return;
    const bonus=!practice&&!monthly&&villagePreview(state,'performance');
    if(bonus)$('.rh-meta').insertAdjacentHTML('afterend','<p class="rh-meta rh-village">'+bonus+'</p>');
    const record=state.encores?.[chart.key+'@'+chart.version];
    $('.rh-cover>div').insertAdjacentHTML('beforeend',button('echo','합주 연습'));
    if(practice)return;
    $('.rh-meta').insertAdjacentHTML('beforeend',ribbons(record?.marks));
    if(record) $('.rh-meta').insertAdjacentText('beforeend',' 최고 '+record.combo+' 콤보');
  }
  function showField(){
    phase='loading';
    host.innerHTML=heading()+'<div class="rh-session"><div class="rh-line"><span>'+DIFFICULTIES[difficulty]+'</span><b data-score aria-label="점수">0</b><strong data-combo>0 COMBO</strong><output data-judge aria-label="판정"></output>'+button('pause','잠시 멈춤')+'</div><progress class="rh-progress" aria-label="연주 진행" max="'+play.chart.end+'" value="0"></progress><div class="rh-board"><canvas aria-label="네 레인과 판정선"></canvas><div class="rh-curtain" role="status"></div></div><div class="rh-pads" aria-label="리듬 레인">'+['D','F','J','K'].map((k,i)=>'<button type="button" data-lane="'+i+'" aria-label="'+(i+1)+'번 레인 '+k+'">'+k+'</button>').join('')+'</div><p class="rh-message rh-time"><span data-stage-time>첫 음 준비</span><span>터치 또는 D · F · J · K</span></p></div>';
    if(quartet()){
      host.querySelectorAll('[data-lane]').forEach((key,i)=>{
        const member=members[track.members[i]];
        key.style.setProperty('--beam',member.color);
        key.insertAdjacentHTML('beforeend','<span>'+member.name+'</span>');
        key.setAttribute('aria-label',member.name+' · '+keys[i].slice(-1));
      });
      $('canvas').setAttribute('aria-label','데스티노바 네 멤버의 공연과 내려오는 네 줄의 음표');
    }
    field=quartet()?quartetStage($('canvas')):stageField($('canvas'),expedition);
    redraw(0);cover('음원을 준비하고 있어요.');
  }
  function cover(text,action,label){
    const el=$('.rh-curtain');if(!el)return;
    el.hidden=!text;el.replaceChildren();
    if(text){const p=document.createElement('b');p.textContent=text;el.append(p);}
    if(action)el.insertAdjacentHTML('beforeend',button(action,label,'rh-primary'));
    if(text&&(phase==='paused'||phase==='error'))el.insertAdjacentHTML('beforeend',button('abandon','곡 선택으로'));
  }
  function record(kind,lane,t){
    if(!run||!play)return;
    const time=Math.round(Math.max(0,Math.min(play.chart.end+499,Math.max(log.at(-1)?.t||0,t))));
    const event={kind,lane,t:time},previous=play.last,count=play.count;
    log.push(event);applyInput(play,event);
    playHits(count,kind==='down'?lane:-1);
    if(kind==='down'&&play.last!==previous&&play.last?.lane===lane&&Number.isFinite(play.last.offset)){
      offsets.push(play.last.offset);
      if(!quartet()&&expedition)cafeSound({type:'rhythmHit'});
    }
  }
  function playHits(previous,pressedLane=-1){
    if(!quartet()||previous===play.count)return;
    for(const hit of play.recent.slice(previous-play.count)){
      const release=hit.lane!==pressedLane||!Number.isFinite(hit.offset);
      hits.play(hit,activityVolume('sfx',options.hits/100),play.combo,release);
    }
  }
  function redraw(ms){
    if(!field||!play)return;
    field.draw(play,ms,options.speed,pressed,options.display);
    const combo=$('[data-combo]'),judge=$('[data-judge]'),bar=$('.rh-progress');
    if(scoredPlay!==play||scoredPoints!==play.earned){
      scoredPlay=play;scoredPoints=play.earned;
      $('[data-score]').textContent=summarizePlay(play).score.toLocaleString('ko-KR');
    }
    const c=play.combo+' COMBO';if(combo.textContent!==c)combo.textContent=c;
    const j=play.last&&play.time-play.last.at<430?play.last.judge:'';
    if(judge.textContent!==j)judge.textContent=j;
    if(Math.abs(bar.value-ms)>100){
      bar.value=ms;
      const part=play.chart.sections.filter(x=>x.at<=ms).at(-1);
      const label=(part?.name||'첫 음 준비')+'　'+timeLabel(ms)+' / '+timeLabel(quartet()?duration():play.chart.end);
      const clock=$('[data-stage-time]');
      if(clock.textContent!==label)clock.textContent=label;
    }
  }
  function complete(){
    phase='settling';cleanupTime();media.pause();
    const r=send({type:'rhythm.finish',performanceSessionId:run,events:log,playedUntil});
    if(!r.ok){phase='settle-error';cover(r.reason||'결과를 저장하지 못했어요.','settle','저장 다시 시도');return;}
    receipt=r.receipt;result();
  }
  function frame(now){
    if(closed||phase!=='playing')return;
    const ms=audibleTime(media,performance.now(),media===localMedia?context:null);
    playedUntil=Math.max(playedUntil,ms);
    if(ms>=play.chart.end){complete();return;}
    // 입력 이벤트 전달 순서가 한 프레임 뒤로 밀려도 판정 창을 먼저 닫지 않는다.
    const count=play.count;
    advancePlay(play,Math.max(0,ms-options.input-32));
    playHits(count);
    if(now-lastPaint>=15){redraw(ms);lastPaint=now;}
    raf=requestAnimationFrame(frame);
  }
  function interrupted(why){
    stopPreview();
    if(phase==='select')warm?.cancel();
    if(!['playing','countdown','starting','loading'].includes(phase))return;
    const wasPlaying=phase==='playing';
    if(wasPlaying)record('break',-1,Math.max(0,audibleTime(media,performance.now(),media===localMedia?context:null)-options.input));
    generation++;phase='paused';cleanupTime();media.pause();pressed.clear();keyOwners.clear();
    host.querySelectorAll('[data-lane]').forEach(el=>el.classList.remove('pressed'));
    cover(why,'resume','카운트다운 후 계속');
  }
  function failed(text){
    if(closed||!run||!['playing','loading','countdown','starting','paused','error'].includes(phase))return;
    if(phase==='playing')interrupted(text);
    phase='error';generation++;cleanupTime();media.pause();
    cover(text,'retry-audio','음원 다시 준비');
  }
  function timeoutLoad(){clearTimeout(loadTimer);loadTimer=setTimeout(()=>failed('음원을 기다리고 있어요. 연결을 확인한 뒤 다시 시도해 주세요.'),15000);}
  function countdown(){
    if(closed||!run||phase!=='loading')return;
    clearTimeout(loadTimer);
    if(document.hidden){interrupted('화면이 전환되어 잠시 멈췄어요.');return;}
    phase='countdown';const token=++generation;
    const countBeat=Math.max(330,Math.min(760,60000/bpm()));
    const deadline=performance.now()+countBeat*4;
    function count(){
      if(token!==generation||closed)return;
      const left=deadline-performance.now();
      if(left>0){cover(String(Math.ceil(left/countBeat)));timer=setTimeout(count,Math.min(left,110));return;}
      phase='starting';cover('음악을 시작하고 있어요.');timeoutLoad();
      media.play().then(()=>{
        if(closed||token!==generation)return;
        clearTimeout(loadTimer);phase='playing';cover('');lastPaint=-1;raf=requestAnimationFrame(frame);
      }).catch(()=>{if(token===generation)failed('음악을 재생할 수 없어요. 음원을 다시 준비해 주세요.');});
    }
    count();
  }
  async function prime(reload=false){
    if(!run||closed)return;
    if(quartet())hits.unlock();
    const token=++generation;
    phase='loading';cover('음원을 준비하고 있어요.');timeoutLoad();
    const position=reload?Math.max(0,playedUntil/1000):media.currentTime;
    try{
      if(!media.getAttribute('src')||reload){
        media.src=source();media.load();
      }
      // 같은 출처 스트림은 실제 출력 시각을 읽을 수 있는 Web Audio 경로를 쓴다.
      if(!context&&media===localMedia&&window.AudioContext){
        context=new AudioContext();node=context.createMediaElementSource(media);node.connect(context.destination);
        context.addEventListener('statechange',()=>{
          if(media===localMedia&&context.state!=='running'&&phase==='playing')interrupted('오디오 출력이 중단되었어요.');
        },{signal});
      }
      if(media===localMedia&&context?.state==='suspended')await context.resume();
      // 최초 터치 안에서 출력 허가를 받는다. 이후 카운트다운 동안 미디어는 정지한다.
      await media.play();
      if(token!==generation||closed)return;
      media.pause();
      if(!Number.isFinite(media.duration)||Math.abs(media.duration*1000-duration())>1800)throw Error('등록한 음원 버전과 재생 길이가 달라요.');
      if(Math.abs(media.currentTime-position)>.001)media.currentTime=position;
      if(media.seeking)await new Promise((resolve,reject)=>{
        const done=()=>{media.removeEventListener('seeked',done);media.removeEventListener('error',bad);resolve();};
        const bad=()=>{media.removeEventListener('seeked',done);media.removeEventListener('error',bad);reject(Error('음원 위치를 확인할 수 없어요.'));};
        media.addEventListener('seeked',done,{once:true,signal});media.addEventListener('error',bad,{once:true,signal});
      });
      if(token===generation)countdown();
    }catch(e){if(token===generation)failed(e.message?.includes('버전')?e.message:'음원을 재생할 수 없어요. 연결과 소리 설정을 확인해 주세요.');}
  }
  function begin(){
    if(phase!=='select')return;
    stopPreview();stopCalibration?.();stopCalibration=null;
    const r=send({type:'rhythm.begin',songId:track.id,difficulty});
    if(!r.ok){message(r.reason);return;}
    run=r.performanceSessionId;playedUntil=0;log=[];offsets=[];play=createPlay(chartFor(track.id,difficulty));
    showField();void prime();
  }
  function abandon(){
    if(run){const r=send({type:'rhythm.cancel',performanceSessionId:run});if(!r.ok){message(r.reason);return;}}
    select();
  }
  function result(){
    clearSources();phase='result';run=null;
    track=songById(receipt.songId)||track;difficulty=receipt.difficulty;
    if(quartet())host.innerHTML=heading()+quartetResult(receipt,button);
    else host.innerHTML=heading()+'<div class="rh-result"><div class="rh-rank">'+receipt.rank+'</div><h3>'+(receipt.record?'개인 최고 기록':'연주 완료')+'</h3><strong>'+receipt.score.toLocaleString()+'점</strong><p>'+DIFFICULTIES[difficulty]+' · 정확도 '+receipt.accuracy.toFixed(2)+'% · 최대 '+receipt.maxCombo+' 콤보</p><dl>'+Object.entries(receipt.counts).map(([j,n])=>'<div><dt>'+j+'</dt><dd>'+n+'</dd></div>').join('')+'</dl><p>공연 수입 +'+receipt.gold.toLocaleString()+'G · 최고 '+receipt.bestScore.toLocaleString()+'점</p>'+(receipt.score>0?'<p>“여기서 차도 팔아요?” 관객들이 다음 영업에 두 팀을 소개해 줬어요.</p>':'')+'<p>'+(receipt.missedBars.length?'다시 연습할 마디 · '+receipt.missedBars.join(' · '):'모든 노트를 연주했어요.')+'</p><div>'+(monthly?'':button('again','다시 연주','rh-primary')+button('select','다른 곡 선택'))+button('exit','카페로 돌아가기')+'</div></div>';
    if(receipt.village){
      const income=$('.rh-result .qt-quote')?.nextElementSibling||$('.rh-result dl').nextElementSibling;
      income.insertAdjacentHTML('afterend','<p class="rh-meta rh-village">'+villageBreakdown(receipt.village)+'</p>');
    }
    if(receipt.encore){
      const {marks,newMarks,bestCombo}=receipt.encore;
      $('.rh-result>strong').insertAdjacentHTML('afterend',ribbons(marks)+'<p>최고 '+bestCombo+' 콤보 · 새 도장 '+newMarks.filter(Boolean).length+'개</p>');
    }
    const timing=timingReport(offsets,options.input);
    if(timing){
      const note=document.createElement('p');note.className='rh-timing';note.textContent=timing;
      $('.rh-result dl').after(note);
    }
    const chart=chartFor(track.id,difficulty);
    if(chart&&chart.version===receipt.version)mountReview($('.rh-result'),chart,receipt,play);
  }
  function down(owner,lane,event){
    if(phase!=='playing'||keyOwners.has(owner)||pressed.has(lane))return;
    keyOwners.set(owner,lane);pressed.set(lane,owner);record('down',lane,inputTime(media,event,options.input,media===localMedia?context:null));
    host.querySelector('[data-lane="'+lane+'"]').classList.add('pressed');
  }
  function up(owner,event,kind='up'){
    if(!keyOwners.has(owner))return;
    const lane=keyOwners.get(owner);keyOwners.delete(owner);pressed.delete(lane);
    if(phase==='playing')record(kind,lane,inputTime(media,event,options.input,media===localMedia?context:null));
    host.querySelector('[data-lane="'+lane+'"]')?.classList.remove('pressed');
  }
  host.addEventListener('click',e=>{
    const el=e.target.closest('button');if(!el)return;
    const action=el.dataset.rhythm;
    if(phase==='select'&&!monthly&&(action==='classic'||action==='quartet')){
      if(quartet()===(action==='quartet'))return;
      releaseAlbum();track=quartet()?PERFORMANCE_TRACKS[0]:QUARTET_TRACK;
      select();$('.rh-modes [aria-pressed=true]').focus({preventScroll:true});
    }
    else if(action==='album'){stopPreview();if(preparing)select();openAlbum(host,track.id);}
    else if(action==='prepare')void prepare();
    else if(el.dataset.song){
      const next=songById(el.dataset.song);
      if(!next)return;
      if(track!==next)releaseAlbum();
      track=next;select();
      $(quartet()?'[data-rhythm=album]':'[data-song][aria-pressed=true]').focus({preventScroll:true});
    }
    else if(el.dataset.level){difficulty=el.dataset.level;select();$('[data-level][aria-pressed=true]').focus({preventScroll:true});}
    else if(action==='echo'){
      stopPreview();
      closeEcho=rehearsal(host,chartFor(track.id,difficulty),Math.max(420,60000/bpm()),activityVolume('music',options.volume/100));
    }
    else if(action==='preview')void preview();
    else if(action==='guide'){
      const guide=$('.visit-lesson'),toggle=$('.rh-cover [data-rhythm=guide]');
      guide.hidden=!guide.hidden;toggle.setAttribute('aria-expanded',String(!guide.hidden));
      warm.reset();
      if(guide.hidden)toggle.focus();else guide.querySelector('button').focus();
    }
    else if(action==='start')begin();
    else if(action==='calibrate'&&phase==='select'&&!host.querySelector('.rh-calibration')){
      stopPreview();
      if(!window.AudioContext){message('이 기기에서는 입력 보정 슬라이더로 맞춰 주세요.');return;}
      const box=document.createElement('section');box.className='rh-calibration';
      el.after(box);
      void startCalibration(box,{volume:activityVolume('music',options.volume/100),apply:value=>{
        options.input=value;
        host.querySelector('[data-option=input]').value=value;
        host.querySelector('[data-for=input]').textContent=value+' ms';
        try{localStorage.setItem(settingsKey,JSON.stringify(options));}catch{}
      },onClose:()=>{stopCalibration=null;el.focus();}}).then(stop=>{
        if(box.isConnected)stopCalibration=stop;else stop();
      }).catch(()=>message('기준음을 재생할 수 없어요. 입력 보정 슬라이더로 맞춰 주세요.'));
    }
    else if(action==='pause')interrupted('연주를 멈췄어요. 홀드는 같은 레인을 다시 눌러 이어 주세요.');
    else if(action==='resume')void prime();
    else if(action==='retry-audio')void prime(true);
    else if(action==='settle')complete();
    else if(action==='abandon')abandon();
    else if(action==='select')select();
    else if(action==='again'){select();if(original(track.id)&&!albumURL)void prepare();else begin();}
    else if(action==='exit'){if(run&&phase==='playing'){interrupted('카페로 돌아가면 이번 연주가 종료돼요.');return;}exit();}
  },{signal});
  host.addEventListener('input',e=>{
    const k=e.target.dataset.option;if(!Object.hasOwn(config,k))return;
    options[k]=Math.max(config[k][0],Math.min(config[k][1],Number(e.target.value)));
    media.volume=activityVolume('music',options.volume/100);
    host.querySelector('[data-for="'+k+'"]').textContent=options[k]+((k==='volume'||k==='hits')?'%':' ms');
    try{localStorage.setItem(settingsKey,JSON.stringify(options));}catch{}
  },{signal});
  host.addEventListener('pointerdown',e=>{
    const btn=e.target.closest('[data-lane]');
    if(!btn||phase!=='playing')return;e.preventDefault();btn.setPointerCapture(e.pointerId);
    down('p'+e.pointerId,Number(btn.dataset.lane),e);
  },{signal});
  host.addEventListener('pointerup',e=>up('p'+e.pointerId,e),{signal});
  host.addEventListener('pointercancel',e=>up('p'+e.pointerId,e,'cancel'),{signal});
  host.addEventListener('lostpointercapture',e=>up('p'+e.pointerId,e,'cancel'),{signal});
  document.addEventListener('keydown',e=>{
    if($('.rh-echo[open],.album-list[open]'))return;
    if(e.defaultPrevented||e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
    const editing=e.target.closest?.('select,input,textarea,[contenteditable],dialog');
    if(!editing&&e.code==='KeyP'&&['playing','countdown','paused'].includes(phase)){
      e.preventDefault();e.stopImmediatePropagation();
      if(!e.repeat)$('[data-rhythm='+(phase==='paused'?'resume':'pause')+']')?.click();
      return;
    }
    if(!editing&&phase==='select'&&$('.visit-lesson').hidden&&!$('.rh-calibration')&&!preparing){
      const axis={ArrowUp:'song',ArrowDown:'song',ArrowLeft:'level',ArrowRight:'level'}[e.code];
      if(axis){
        const choices=[...host.querySelectorAll('button[data-'+axis+']:enabled')];
        if(!choices.length)return;
        const index=choices.findIndex(el=>el.getAttribute('aria-pressed')==='true');
        const direction=e.code==='ArrowLeft'||e.code==='ArrowUp'?-1:1;
        e.preventDefault();e.stopImmediatePropagation();
        if(!e.repeat)choices[(index+direction+choices.length)%choices.length].click();
        return;
      }
      if(e.code==='Enter'&&(!e.target.closest?.('button,a')||e.target.closest?.('[data-song],[data-level]'))){
        const start=$('[data-rhythm=start]:enabled');
        if(start){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)start.click();return;}
      }
    }
    if(e.key==='Escape'&&phase==='select'&&!$('.visit-lesson').hidden){
      e.preventDefault();e.stopImmediatePropagation();$('.rh-cover [data-rhythm=guide]').click();return;
    }
    const lane=keys.indexOf(e.code);
    if(!editing&&lane>=0&&phase==='select'&&!$('.visit-lesson').hidden){
      e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)warm.press(lane);return;
    }
    if(lane>=0&&phase==='result'&&$('.rh-study[open]')){
      e.preventDefault();if(!e.repeat)$('[data-study="'+lane+'"]').click();return;
    }
    if(lane>=0&&phase==='playing'){e.preventDefault();if(!e.repeat)down(e.code,lane,e);}
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(['playing','countdown','starting','loading'].includes(phase))interrupted('연주를 멈췄어요.');else exit();}
  },{capture:true,signal});
  document.addEventListener('keyup',e=>{
    const lane=keys.indexOf(e.code);
    if(lane>=0&&phase==='select'&&!$('.visit-lesson').hidden){warm.release(lane);return}
    up(e.code,e);
  },{signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupted('화면이 전환되어 잠시 멈췄어요.');},{signal});
  window.addEventListener('blur',()=>interrupted('다른 화면으로 이동해 잠시 멈췄어요.'),{signal});
  window.addEventListener('pagehide',()=>interrupted('연주를 멈췄어요.'),{signal});
  for(const player of [localMedia,streamMedia]){
  for(const type of ['waiting','pause','stalled'])player.addEventListener(type,()=>{
    if(player!==media)return;
    if(phase==='playing'&&(type!=='stalled'||media.readyState<3)&&(type!=='pause'||media.paused))interrupted('음악이 중단되었어요.');
  },{signal});
  player.addEventListener('error',()=>{if(player===media)failed('음원 연결을 확인하고 다시 시도해 주세요.')},{signal});
  }
  if(receipt)result();else select();
  return ()=>{closed=true;abort.abort();clearSources();releaseAlbum();hits.close();node?.disconnect();if(context&&context.state!=='closed')void context.close().catch(()=>{});host.remove();};
}
