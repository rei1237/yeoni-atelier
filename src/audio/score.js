import {program,streamMusic} from './service-bgm.js';
import {loadSamples} from './soundtrack.js';
import {compose,interval,themeFor} from './score-notes.js';
import {battleSound,cafeEffect,effects,buttons} from './score-fx.js';

// 원정 장부나 일반 카페 음악실에 쓰지 않는다. 이전 효과음 끄기는 처음 한 번만 반영한다.
const cafeOnly=new URL(import.meta.url).searchParams.has('cafe');
const key=cafeOnly?'yeoni-atelier.cafe.score.v1':'yeoni-atelier.dev-expedition.score.v1';
const names={music:'배경음악',sfx:'효과음',air:'환경음'};
export function mixSettings(input,oldMute=false){
 const value={music:.52,sfx:oldMute?0:.68,air:.36,mute:input?.mute===true};
 for(const k of Object.keys(names))if(Number.isFinite(input?.[k]))value[k]=Math.min(1,Math.max(0,input[k]));
 return value;
}
function read(){
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  // 일반 카페의 이전 음량 0을 새 장면 음악과 환경음에도 반영한다.
  if(cafeOnly&&!saved&&Number(JSON.parse(localStorage.getItem('yeoni-atelier.audio.v1'))?.volume)===0)
   return mixSettings({music:0,air:0});
  return mixSettings(saved,!cafeOnly&&localStorage.getItem('yeoni-atelier.dev-expedition.v4.mute')==='1');
 }
 catch{return mixSettings()}
}
const mix=read();
let buffers=new Map();
let ctx,buses,noise,waves,active,retiring,timer,controller,theme='title',reserved=false;
let musicScene=theme;
const effectsPlaying=new Set(),last=new Map(),subscribers=new Set();
export function scoreVolume(channel){return mix.mute?0:mix[channel]}
export function onMixChange(handler){subscribers.add(handler);return ()=>subscribers.delete(handler)}
export function effectsBus(){return buses?.sfx}
export function scoreStatus(){
 return {theme,source:active?.stream?.id||(active?.recording?'destinycafe-05':'score'),streaming:!!active?.stream?.id,samples:buffers.size,playing:!!timer,context:ctx?.state||'locked',voices:effectsPlaying.size,
  notes:(active?.notes.size||0)+(retiring?.notes.size||0),mix:{...mix}};
}
export function scoreControls(){
 const rows=Object.entries(names).map(([k,label])=>{
  const n=Math.round(100*mix[k]);
  return `<label style="display:grid;grid-template-columns:4em minmax(64px,1fr) 44px;gap:10px;align-items:center;padding:0;min-height:44px">${label}<input style="width:100%;height:40px;accent-color:#975036;margin:0" type="range" min="0" max="100" step="1" data-score="${k}" aria-label="${label} 음량" value="${n}"><span style="text-align:right" aria-hidden="true">${n}%</span></label>`;
 }).join('');
 return `<div class="score-mix" role="group" aria-label="소리 설정"><label style="min-height:44px;display:flex;align-items:center"><input type="checkbox" data-score="mute" ${mix.mute?'checked':''}>전체 음소거</label><small>${active?.stream?.name||(active?.recording?'Moonlit Tea House':'장면 음악')} · 가사 없는 연주곡</small>${rows}</div>`;
}
function change(e){
 const el=e.target,k=el.dataset?.score;
 if(!Object.hasOwn(mix,k))return;
 if(k==='mute')mix.mute=el.checked;
 else{
  mix[k]=Number(el.value)/100;
  if(el.nextElementSibling)el.nextElementSibling.textContent=el.value+'%';
 }
 try{localStorage.setItem(key,JSON.stringify(mix))}catch{}
 volumes();
 for(const handler of subscribers)handler();
 if(k==='sfx')cue('tap');
}
function volumes(){
 if(!buses)return;
 if(active?.stream)active.stream.setVolume(scoreVolume('music'));
 else if(active)startStream(active);
 for(const k in names)buses[k].gain.setTargetAtTime(scoreVolume(k),ctx.currentTime,.009);
}
const partials={
 piano:[1,.32,.14,.08,.02],felt:[1,.2,.035],guitar:[1,.42,.19,.18,.074,.02],
 string:[1,.38,.21,.14,.08,.04],bow:[1,.31,.12,.04],flute:[1,.084,.042],
 brass:[1,.55,.33,.16,.073],bass:[1,.25,.066],box:[1,0,.085,.027,.13],wood:[1,.18,0,.079]
};
function gain(output,value=1){
 const bus=ctx.createGain();bus.gain.value=value;bus.connect(output);return bus;
}
function setup(){
 const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
 if(!Audio)return;
 ctx=new Audio();
 const owner=ctx;loadSamples(owner).then(s=>{if(ctx===owner)buffers=s});
 const limiter=ctx.createDynamicsCompressor();
 limiter.threshold.value=-11;limiter.ratio.value=5;limiter.connect(ctx.destination);
 buses=Object.fromEntries(Object.keys(names).map(k=>[k,gain(limiter,scoreVolume(k))]));
 // 135 ms의 짧은 반사음. 장면을 겹쳐도 잔향 회로는 하나다.
 const delay=ctx.createDelay(.3);delay.delayTime.value=.135;
 const send=gain(limiter,.16);
 buses.music.connect(delay);delay.connect(send);
 if(ctx.createStereoPanner){
  const side=ctx.createStereoPanner(),early=ctx.createDelay(.1);
  early.delayTime.value=.029;side.pan.value=-.63;
  buses.music.connect(early);early.connect(side);side.connect(gain(limiter,.22));
 }
 waves={};
 for(const [type,values] of Object.entries(partials)){
  const odd=Float32Array.of(0,...values);
  waves[type]=ctx.createPeriodicWave(new Float32Array(odd.length),odd);
 }
 noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*1.2),ctx.sampleRate);
 const samples=noise.getChannelData(0);
 // 게임 난수와 독립적인 고정 파형.
 let seed=13;
 for(let i=0;i<samples.length;i++){seed=Math.imul(seed,1664525)+1013904223|0;samples[i]=seed/2147483648}
}
function play(output,voices,type,freq,level,len,t,air=false){
 const airy=air&&type==='noise'&&len>.3;
 const rise=airy?len*.37:Math.min(len*.33,({swoop:.14,bow:.32,flute:.065,brass:.029,string:.024})[type]||.006);
 const env=gain(output,0),end=t+len;
 let source,filter;
 if(type==='noise'){
  source=ctx.createBufferSource();source.buffer=noise;source.loop=true;
  filter=ctx.createBiquadFilter();filter.type='bandpass';filter.Q.value=airy?.48:.86;
  filter.frequency.setValueAtTime(freq,t);
  filter.frequency.exponentialRampToValueAtTime(freq*(airy?1.75:.26),end);
  source.connect(filter);filter.connect(env);
 }else{
  source=ctx.createOscillator();
  if(waves[type])source.setPeriodicWave(waves[type]);
  source.frequency.setValueAtTime(freq,t);
  const bend=({kick:.31,chirp:1.46,swoop:2.66,drop:.173,wood:.76,bow:1.003})[type];
  if(bend)source.frequency.exponentialRampToValueAtTime(freq*bend,end);
  source.connect(env);
 }
 const a=env.gain;
 a.setValueAtTime(0,t);a.linearRampToValueAtTime(level,t+rise);
 if(airy||['bow','brass','flute','string'].includes(type)){
  a.linearRampToValueAtTime(level*.66,t+len*.67);a.linearRampToValueAtTime(0,end);
 }else{
  if(['piano','box','guitar','felt'].includes(type))a.exponentialRampToValueAtTime(level*.26,t+len*.38);
  a.exponentialRampToValueAtTime(.00012,end);
 }
 voices.add(source);
 source.onended=()=>{voices.delete(source);source.disconnect();filter?.disconnect();env.disconnect()};
 source.start(t);source.stop(end+.004);
}
function silence(voices){
 for(const source of voices){source.onended?.();source.stop()}
}
function dispose(track){
 if(!track)return;
 track.stream?.stop();
 silence(track.notes);track.music.disconnect();track.air.disconnect();
}
function ramp(bus,to,duration){
 const a=bus.gain,t=ctx.currentTime;
 if(a.cancelAndHoldAtTime)a.cancelAndHoldAtTime(t);
 else {const value=a.value;a.cancelScheduledValues(t);a.setValueAtTime(value,t)}
 a.linearRampToValueAtTime(to,t+duration);
}
// 55ms마다 짧게 예약한다. 프레임이 밀렸다면 지나간 음표를 몰아서 재생하지 않는다.
function schedule(){
 if(!active||ctx.state!=='running')return;
 if(retiring&&ctx.currentTime>=retiring.ends){dispose(retiring);retiring=null}
 const part=active;
 if(part.next<ctx.currentTime)part.next=ctx.currentTime+.01;
 while(part.next<=ctx.currentTime+.19){
  compose(part.id,part.index++,part.next,(kind,f,level,dur,at,air)=>{
   if(!air&&(part.loading||part.recording||(part.stream&&!part.stream.failed)))return;
   if(!scoreVolume(air?'air':'music'))return;
   play(air?part.air:part.music,part.notes,kind,f,level,dur,at,air);
  });
  part.next+=interval(part.id);
 }
}
function stop(){
 clearInterval(timer);timer=null;
 dispose(retiring);dispose(active);active=retiring=null;
}
// 서비스 음원을 한 번만 디코딩한다. 늦은 응답은 은퇴한 장면에서 재생하지 않는다.
let recording;
async function playTeaHouse(part){
 const owner=ctx;
 part.loading=true;
 try{
  recording??=fetch(new URL('../../art/lantern/moonlit-tea-house.mp3',import.meta.url),{signal:AbortSignal.timeout(4500)})
   .then(r=>{if(!r.ok)throw Error('music');return r.arrayBuffer()})
   .then(bytes=>owner.decodeAudioData(bytes))
   .catch(err=>{recording=null;throw err});
  const buffer=await recording;
  if(active!==part||owner!==ctx)return;
  const source=owner.createBufferSource();
  source.buffer=buffer;source.loop=true;
  const level=gain(part.music,0);
  source.connect(level);
  const offset=13.8;
  source.start(0,Math.min(offset,buffer.duration*.7));
  ramp(level,.49,.45);part.notes.add(source);part.recording=true;
 }catch{/* 로컬 파일을 읽을 수 없으면 다음 박부터 장면 악보가 이어진다. */}
 finally{part.loading=false}
}
function startStream(part){
 if(part.program&&scoreVolume('music')>0&&typeof Audio!=='undefined'){
  part.stream=streamMusic(part.program,scoreVolume('music'));
 }
}
function arrange(){
 if(!ctx||reserved||document.hidden)return;
 const tracks=program(musicScene);
 if(active?.id===theme&&active.program===tracks)return;
 // 영업 준비·영업·피버 사이에는 같은 곡을 끊지 않는다.
 if(tracks&&active?.program===tracks&&active.stream&&!active.stream.failed){
  active.id=theme;return;
 }
 dispose(retiring);retiring=active;
 if(retiring){
  retiring.stream?.stop();retiring.stream=null;
  retiring.ends=ctx.currentTime+.61;
  ramp(retiring.music,0,.59);ramp(retiring.air,0,.59);
 }
 const level=retiring?0:.75;
 active={id:theme,program:tracks,music:gain(buses.music,level),air:gain(buses.air,level),notes:new Set(),index:0,next:ctx.currentTime+.012};
 if(!cafeOnly&&theme==='battle')playTeaHouse(active);
 else startStream(active);
 ramp(active.music,1,retiring?.56:.18);ramp(active.air,1,.67);
 if(!timer)timer=setInterval(schedule,55);
 schedule();
}
export function unlockScore(){
 if(globalThis.document?.hidden)return;
 try{
  if(!ctx)setup();
  if(!ctx)return;
  if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().then(schedule).catch(()=>{});
  arrange();
  return ctx;
 }catch{stop()}
}
function suspend(){
 if(!ctx)return;
 stop();silence(effectsPlaying);
 ctx.suspend().catch(()=>{});
}
function release(e){
 suspend();
 if(e.persisted)return;
 controller?.abort();controller=null;subscribers.clear();
 ctx?.close().catch(()=>{});ctx=buses=waves=noise=null;buffers.clear();
}
function buttonSound(e){
 const button=e.target.closest?.('button,a,.nv-box');
 if(!button||button.disabled||button.hasAttribute('data-action'))return;
 if(button.matches('.nv-box'))return cue('paper');
 const op=(button.dataset.op||button.dataset.nv||'').split(':')[0];
 cue(Object.hasOwn(buttons,op)?buttons[op]:'tap');
}
function listen(){
 if(controller||!globalThis.document)return;
 controller=new AbortController();
 const {signal}=controller;
 for(const type of ['pointerdown','keydown','click'])document.addEventListener(type,unlockScore,{capture:true,signal});
 document.addEventListener('click',buttonSound,{capture:true,signal});
 document.addEventListener('input',change,{signal});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else if(ctx)unlockScore()},{signal});
 window.addEventListener('pagehide',release,{signal});
 window.addEventListener('pageshow',e=>{if(e.persisted&&ctx)unlockScore()},{signal});
}
export function scoreScene(id,result){
 listen();theme=themeFor(id==='deep'?'pursuit':id,result);musicScene=id==='deep'&&!result?'deep':theme;arrange();
}
// 공연과 선곡 스트리밍이 직접 재생하는 동안 배경음과 환경음 모두 양보한다.
export function reserveScore(on){
 if(on===reserved)return;
 reserved=on;
 if(on)stop();else arrange();
}
export function cue(kind){
 if(!ctx||!scoreVolume('sfx')||document.hidden||!Object.hasOwn(effects,kind))return;
 const t=ctx.currentTime;
 const gap=({paw:.08,hoof:.08,step:.063,tap:.062,rhythm:.033,hit:.07,paper:.096,door:.82})[kind]||.129;
 if(t-(last.get(kind)??-1)<gap||effectsPlaying.size+effects[kind].length>24)return;
 last.set(kind,t);
 if(buffers.has(kind)){
  const source=ctx.createBufferSource(),out=gain(buses.sfx,kind==='tap' ? .19 : .26);
  source.buffer=buffers.get(kind);source.connect(out);effectsPlaying.add(source);
  source.onended=()=>{effectsPlaying.delete(source);source.disconnect();out.disconnect()};
  source.start(t);return;
 }
 for(const [sound,f,vol,len,delay=0] of effects[kind])play(buses.sfx,effectsPlaying,sound,f,vol,len,t+delay+.003);
}
export function battleCue(e){
 if(e?.kind==='action'&&e.rank)cue('charge');
 cue(battleSound(e));
}
export function cafeCue(e){cue(cafeEffect(e))}
