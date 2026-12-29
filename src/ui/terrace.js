import {titleFont,readingFont} from '../render/canvas-font.js';
import {STAGE_LYRICS} from '../data/stage-lyrics.js';
import {DEFAULT_STAGE_SONG,lyricPages,stageComment} from '../data/stage-show.js';
import {audioStatus} from './audio.js';
import {btn,esc} from './dom.js';
import {drawActor} from '../render/sprite-renderer.js';
import {imageFor,loadAssetImages} from '../render/assets.js';
import {stageActive,concertCheck,concertQuote,DEST1NOVA_IDS} from '../game/fans.js';
import {terraceLevel,terraceOffer,terraceSeats,performanceVenueLock} from '../game/terrace.js';
import {outdoorStagePositions} from '../render/stage-positions.js';
import {personName} from '../game/state.js';
import {TEMP} from '../config/balance.temp.js';
import {terraceScenery} from '../render/terrace-scenery.js';
export function loadTerraceArt(){return loadAssetImages(undefined,{keys:[...DEST1NOVA_IDS.map(id=>'actors/'+id+'_stage'),'buildings/cafe_original','effects/stage_fx']});}
export function terraceSheet(s,ui){
 const level=terraceLevel(s),offer=terraceOffer(s),on=stageActive(s),concert=concertCheck(s),q=concertQuote(s),lock=performanceVenueLock(s);
 const preview=ui.terraceConcert&&performance.now()-ui.terraceConcert.at<9000;
 const songId=on?(s.stage.songId||DEFAULT_STAGE_SONG):preview?ui.terraceConcert.songId:ui.terraceSong||DEFAULT_STAGE_SONG,pages=lyricPages(songId),page=Math.min(pages.length-1,ui.terraceLyricPage||0);
 const elapsed=on?s.shift.elapsedMs-(s.stage.activeUntil-TEMP.STAGE.DURATION_MS):ui.terraceConcert?performance.now()-ui.terraceConcert.at:0,audio=audioStatus();
 const show=on||(ui.terraceConcert&&elapsed<9000),voice=on?(s.stage.performers.includes('neo')?'neo':s.stage.performers[0]):'neo';
 const comment=show?`${personName(s,voice)} · ${stageComment(songId,elapsed<8000?0:elapsed<24000?1:2)}${audio.error?' 음악 연결을 확인해 주세요.':!audio.music?' (음악 꺼짐)':!audio.playing?' (음악 준비 중)':''}`:'곡을 고르고 야외 무대를 시작해 주세요.';
 const songControls=`<label class="terrace-song-label" for="terrace-song">오늘의 선곡</label><select id="terrace-song" ${on||preview?'disabled':''}>${Object.entries(STAGE_LYRICS).map(([id,x])=>`<option value="${id}" ${id===songId?'selected':''}>${esc(x.name)}</option>`).join('')}</select>`;
 const lyrics=`<section class="terrace-songbook"><p class="terrace-comment" aria-live="polite">${esc(comment)}</p><details><summary>가사 수첩 · ${esc(STAGE_LYRICS[songId]?.name||'')}</summary><p class="small">달빛 음악 원문 · 가사는 직접 넘겨 볼 수 있어요.</p><p class="terrace-verse">${esc(pages[page]?.text||'')}</p><div class="terrace-lyric-nav">${btn({action:'terrace.lyric',args:{step:-1},label:'이전 가사',disabled:page<=0})}<span>${page+1} / ${pages.length}</span>${btn({action:'terrace.lyric',args:{step:1},label:'다음 가사',disabled:page>=pages.length-1})}</div></details></section>`;
 const lineup=on?s.stage.performers:ui.terraceConcert?.performance?ui.terraceConcert.performers:q.members;
 return `<section class="terrace-room"><h2>달빛 야외 테라스${btn({action:'sheet.close',cls:'close ghost',label:'카페로',title:'카페로 돌아가기'})}</h2><p class="terrace-location">카페 밖 · ${level?level+'단계 테라스 · 관람 '+terraceSeats(s)+'석':'공연 테라스 건설 전'}</p>${songControls}<canvas class="terrace-canvas" width="640" height="480" role="img" aria-label="카페 외부 전용 공연장. ${lineup.map(id=>esc(personName(s,id))).join(', ')}의 무대"></canvas>${lyrics}<p class="terrace-status" role="status">${on?`야외 공연 · ${Math.max(0,Math.ceil((s.stage.activeUntil-s.shift.elapsedMs)/1000))}초 남음 · 응원금 ${s.stage.gold.toLocaleString()}G`:ui.terraceConcert?`${ui.terraceConcert.performance?'야외 공연':'정기 콘서트'} 종료 · ${ui.terraceConcert.seats}석 · 수입 ${ui.terraceConcert.gold.toLocaleString()}G`:ui.terraceResult?`공연 종료 · 출연자마다 팬 +${ui.terraceResult.fans}명 · 응원금 ${ui.terraceResult.gold.toLocaleString()}G`:lock||'무대와 객석이 준비됐어요.'}</p><p class="small">일반 공연은 언제든 연주할 수 있어요. ${s.calendar.edition==='five'?(q.members.length>=2?'이달의 '+(q.members.length===2?'듀엣':q.members.length+'인 무대')+' · 예상 '+q.gold.toLocaleString()+'G · 멤버마다 팬 +'+q.fans+'명':'멤버가 합류할수록 월간 무대의 관객과 수입도 늘어요.'):'이달의 콘서트는 테라스 개최 조건을 따라요.'}</p><div class="terrace-actions">${s.paused?btn({action:'resume',label:'계속하기',cls:'primary'}):''}${btn({action:'stage.perform',label:'리듬 공연 시작',cls:'primary'})}${btn({action:'concert.hold',label:'이달의 콘서트',disabled:!concert.ok,title:concert.ok?`행동력 ${TEMP.CONCERT.AP} · ${q.seats}석 · 예상 ${q.gold.toLocaleString()}G`:concert.reason})}</div>${offer?`<div class="terrace-expand"><h3>${level?'테라스 확장':'외부 공연장 짓기'}</h3><p>${offer.level}단계 · 관람 ${offer.seats}석 · ${offer.cost.toLocaleString()}G</p><p class="small">외부 공사비는 같은 단계 실내 증축보다 높아요. 가격은 게임 골드 임시값이에요.</p>${btn({action:'terrace.expand',args:{level:offer.level},label:level?'비용 확인 후 확장':'비용 확인 후 건설',disabled:s.mode!=='prep'||s.gold<offer.cost,title:s.mode!=='prep'?'영업 준비 때 확장할 수 있어요':s.gold<offer.cost?'골드가 부족해요':''})}</div>`:'<p>가장 넓은 테라스예요.</p>'}<p class="small">정원 가구는 꾸미기 → 외부에서 배치해요. 공연 무대와 객석은 별도 구역이에요.</p></section>`;
}
// 실제 음원 재생 시각으로 노래·춤·인사를 재생한다. 가사 타임코드는 아니다.
export function stageMotion(elapsed,reduced=false){const phase=Math.floor(Math.max(0,elapsed)/3000)%3;return {state:['sing','dance','greet'][phase],frame:reduced?0:Math.floor(Math.max(0,elapsed)/200)%4};}
function drawStageLights(ctx,elapsed,reduced){
 const colors=['#ffe5a2','#f3acd1','#a9d7ff'],beat=reduced?0:Math.sin(elapsed/260);
 ctx.save();ctx.globalCompositeOperation='screen';
 for(let i=0;i<3;i++){
  const base=[112,320,528][i],x=base+(reduced?0:Math.sin(elapsed/1700+i*2.2)*48),top=37,spread=70+beat*8;
  const beam=ctx.createLinearGradient(x,top,x,350);beam.addColorStop(0,colors[i]+'66');beam.addColorStop(1,colors[i]+'00');
  ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(x-5,top);ctx.lineTo(x+5,top);ctx.lineTo(x+spread,350);ctx.lineTo(x-spread,350);ctx.closePath();ctx.fill();
  const glow=ctx.createRadialGradient(x,338,8,x,338,90);glow.addColorStop(0,colors[i]+'35');glow.addColorStop(1,colors[i]+'00');ctx.fillStyle=glow;ctx.fillRect(x-92,246,184,184);
 }
 ctx.restore();
 // 박자에 맞춰 무대 위 꽃잎 조각이 별빛처럼 반짝인다.
 for(let i=0;i<18;i++){const x=48+(i*137)%540,y=108+(i*71+Math.floor((reduced?0:elapsed/36)))%250,twinkle=.25+Math.abs(Math.sin((reduced?0:elapsed/300)+i*2.4))*.55;ctx.globalAlpha=twinkle;ctx.fillStyle=colors[i%3];ctx.save();ctx.translate(x,y);ctx.rotate(i*.61);ctx.beginPath();ctx.moveTo(0,-3);ctx.lineTo(2,0);ctx.lineTo(0,3);ctx.lineTo(-2,0);ctx.closePath();ctx.fill();ctx.restore();}
 ctx.globalAlpha=1;
}
function drawStageCelebration(ctx,img,elapsed,reduced){
 if(!img)return;
 for(let i=0;i<14;i++){
  const phase=reduced?450+(i%4)*90:(elapsed+i*237)%2200,row=i%3,frame=reduced?i%4:Math.floor(phase/150)%4;
  const x=34+(i*83)%572+Math.sin(i*1.9)*12,y=440-phase/2200*350,size=row===0?34:row===1?27:20;
  ctx.save();ctx.globalAlpha=Math.max(0,Math.min(.9,(phase/300)*(1-phase/2500)));ctx.drawImage(img,frame*128,row*128,128,128,x-size/2,y-size/2,size,size);ctx.restore();
 }
}
export function drawTerrace(s,ui,now,reduced=false){
 const canvas=document.querySelector('.terrace-canvas');if(!canvas)return;
 const ctx=canvas.getContext('2d'),w=640,h=480;
 const on=stageActive(s),preview=ui.terraceConcert&&now-ui.terraceConcert.at<9000;
 const ids=on?s.stage.performers:preview?(ui.terraceConcert.performance?ui.terraceConcert.performers:ui.terraceConcert.members):[];
 const elapsed=on?s.shift.elapsedMs-(s.stage.activeUntil-TEMP.STAGE.DURATION_MS):preview?now-ui.terraceConcert.at:0;
 const songId=on?(s.stage.songId||DEFAULT_STAGE_SONG):preview?ui.terraceConcert.songId:ui.terraceSong||DEFAULT_STAGE_SONG,audio=audioStatus();
 const playing=audio.playing&&audio.current===songId&&!s.paused;
 const motion=stageMotion(playing?audio.time*1000:0,reduced||!playing),level=terraceLevel(s);
 canvas.dataset.motion=motion.state;canvas.dataset.frame=String(motion.frame);canvas.dataset.song=songId;canvas.dataset.audioTime=String(audio.time);
 ctx.drawImage(terraceScenery(level,imageFor('buildings/cafe_original')),0,0);
 if(ids.length)drawStageLights(ctx,elapsed,reduced);
 if(!ids.length){ctx.fillStyle='#fff1d8';ctx.font=titleFont(26);ctx.textAlign='center';ctx.fillText(level?'DEST1NOVA · 야외 무대':'공연 테라스 예정지',320,225);ctx.font=readingFont(18,600);ctx.fillText(level?'노래와 춤을 준비하고 있어요':'기존 정원 옆으로 넓혀요',320,260);}
 const positions=outdoorStagePositions(ids);
 for(const [id,p]of Object.entries(positions)){
  const x=p.x*w,y=p.y*h,size=126;
  drawActor(ctx,id+'_stage',{x,y,size,state:motion.state,animationFrame:motion.frame,t:elapsed,facing:'down',reducedMotion:reduced});
  ctx.fillStyle='#fff4db';ctx.beginPath();ctx.roundRect(x-42,y+8,84,27,8);ctx.fill();ctx.fillStyle='#43323b';ctx.font=readingFont(19);ctx.textAlign='center';ctx.fillText(personName(s,id),x,y+28,74);
 }
 // 관객의 응원봉과 리듬을 만드는 객석 실루엣.
 for(let i=0;i<Math.min(15,terraceSeats(s));i++){const x=44+i*39,color=['#ffd77c','#f0a7d4','#8ed8ff'][i%3],pulse=reduced?0:Math.sin(elapsed/180+i*1.8);if(ids.length){const halo=ctx.createRadialGradient(x+12,405,1,x+12,405,23);halo.addColorStop(0,color+'88');halo.addColorStop(1,color+'00');ctx.fillStyle=halo;ctx.fillRect(x-10,381,44,48);ctx.fillStyle='#efd3bb';ctx.beginPath();ctx.arc(x+12,421+pulse*2,5,0,Math.PI*2);ctx.fill();ctx.fillStyle='rgba(33,35,48,.8)';ctx.beginPath();ctx.ellipse(x+12,431+pulse*2,9,7,0,Math.PI,Math.PI*2);ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(x+12,414+pulse*2);ctx.lineTo(x+12+(i%2?3:-3),395+pulse*2);ctx.stroke();ctx.fillStyle='#fff4ce';ctx.beginPath();ctx.arc(x+12+(i%2?3:-3),395+pulse*2,2,0,Math.PI*2);ctx.fill();}ctx.fillStyle='rgba(9,20,25,.25)';ctx.beginPath();ctx.ellipse(x+12,465,16,4,0,0,7);ctx.fill();ctx.fillStyle='#a38c72';ctx.fillRect(x+2,446,3,17);ctx.fillRect(x+19,446,3,17);ctx.fillStyle=i%2?'#b7a08c':'#899e91';ctx.beginPath();ctx.roundRect(x,433,24,17,5);ctx.fill();ctx.fillStyle='#d1bd9b';ctx.fillRect(x,451,24,3);}
 if(preview)drawStageCelebration(ctx,imageFor('effects/stage_fx'),elapsed,reduced);
}
