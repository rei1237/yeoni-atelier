import test from 'node:test';
import assert from 'node:assert/strict';
import {MUSIC_CATALOG} from '../src/data/music-catalog.js';
let serial=0;

test('공연 선곡·일시정지는 카페 설정을 덮어쓰지 않고 종료하면 복원한다',async()=>{
 const {audio:a,player:p}=await fixture({track:'destinycafe-06'});a.unlockAudio();a.setAudioScene('cafe');
 a.setStagePlayback('dest1nova-20');assert.equal(a.audioStatus().current,'dest1nova-20');assert.equal(a.audioStatus().cafeTrack,'destinycafe-06');
 p.currentTime=8;a.setStagePlayback('dest1nova-20',true);assert.equal(p.paused,true);assert.equal(p.currentTime,8);
 a.setStagePlayback('dest1nova-20',false);assert.equal(p.paused,false);a.audioAction('music');assert.equal(p.paused,true);
 a.setStagePlayback(null);assert.equal(a.audioStatus().music,false);a.audioAction('music');assert.equal(a.audioStatus().current,'');
});
async function fixture(saved={}) {
 const events=new Map(),store=new Map([['yeoni-atelier.audio.v1',JSON.stringify(saved)]]),players=[];
 globalThis.localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};
 globalThis.document={hidden:false,addEventListener:(k,fn)=>events.set(k,fn)};
 globalThis.Audio=class {
  constructor(){this.paused=true;this.duration=100;this.currentTime=0;this.handlers={};players.push(this);}
  addEventListener(k,fn){this.handlers[k]=fn;}
  pause(){this.paused=true;}
  play(){this.paused=false;return this.defer?new Promise((resolve,reject)=>{this.resolve=resolve;this.reject=reject;}):Promise.resolve();}
  load(){}
  ended(){this.paused=true;this.currentTime=this.duration;this.handlers.ended();}
 };
 const audio=await import('../src/ui/audio.js?controls='+serial++);
 return {audio,player:players[0],players,store,events};
}
test('셔플 이전·다음은 재생 이력을 따라가고 같은 순회에서 중복 곡을 고르지 않는다',async()=>{
 const {audio:a,players}=await fixture();a.unlockAudio();a.audioAction('track',MUSIC_CATALOG[0].id);a.audioAction('shuffle');const visited=[a.audioStatus().current];
 for(let i=0;i<8;i++){a.audioAction('next');visited.push(a.audioStatus().current);}
 assert.equal(new Set(visited).size,visited.length);a.audioAction('previous');assert.equal(a.audioStatus().current,visited.at(-2));a.audioAction('next');assert.equal(a.audioStatus().current,visited.at(-1));assert.equal(players.length,1);
});
test('셔플과 예전 반복 설정도 직접 고른 한 곡만 허용한다',async()=>{
 const {audio:a,player:p}=await fixture({repeat:'one',shuffle:true});a.unlockAudio();
 a.audioAction('track',MUSIC_CATALOG[0].id);assert.equal(p.loop,false);
 p.ended();assert.equal(a.audioStatus().current,'');assert.equal(a.audioStatus().music,true);
});
test('취소된 재생의 늦은 실패가 새 재생이나 일시정지 상태를 오염시키지 않는다',async()=>{
 const {audio:a,player:p}=await fixture();p.defer=true;a.unlockAudio();a.audioAction('track',MUSIC_CATALOG[0].id);const reject=p.reject;a.audioAction('music');reject(new Error('old request failed'));await new Promise(setImmediate);assert.equal(a.audioStatus().error,'');assert.equal(p.paused,true);p.defer=false;a.audioAction('music');await new Promise(setImmediate);assert.equal(a.audioStatus().playing,true);assert.equal(a.audioStatus().error,'');
});
test('저장된 음악 켜짐도 사용자 입력 전에는 재생하지 않고 숨김 중에는 멈춘다',async()=>{
 const {audio:a,player:p,events}=await fixture({music:true,track:MUSIC_CATALOG[3].id,volume:.5});a.setAudioScene('cafe');assert.equal(p.paused,true);assert.equal(a.audioStatus().unlocked,false);a.unlockAudio();assert.equal(p.paused,true);a.audioAction('track',MUSIC_CATALOG[3].id);await new Promise(setImmediate);assert.equal(p.paused,false);assert.equal(p.volume,.5);document.hidden=true;events.get('visibilitychange')();assert.equal(p.paused,true);document.hidden=false;events.get('visibilitychange')();await new Promise(setImmediate);assert.equal(p.paused,false);
});

test('이전 선곡·스트리밍 설정과 영업 시작으로 외부 음원을 켜지 않는다',async()=>{
 const {audio:a,player:p}=await fixture({music:true,stream:true,track:'destinycafe-06',huntTrack:'battle',titleTrack:'opening'});
 a.unlockAudio();
 for(const s of ['title','world','cafe','farm','story','hunt','huntBoss','huntResult','outfits']){
  a.setAudioScene(s);assert.equal(p.src,undefined);assert.equal(a.audioStatus().current,'');
 }
 a.startShiftMusic();assert.equal(p.src,undefined);
 a.audioAction('shiftMusic','off');assert.equal(a.startShiftMusic(),false);
 assert.equal(a.audioStatus().music,false);
});
test('사냥·공연·오류 뒤 수동 곡을 자동으로 재개하지 않는다',async()=>{
 const {audio:a,player:p}=await fixture();a.unlockAudio();a.setAudioScene('cafe');
 a.audioAction('track','yeoni-08');assert.equal(p.paused,false);
 a.setAudioScene('audio');a.setAudioScene('cafe');assert.equal(p.paused,false);
 a.setAudioScene('hunt');assert.equal(p.paused,true);
 a.audioAction('track','yeoni-04');a.setAudioScene('cafe');assert.equal(p.paused,true);
 a.audioAction('track','yeoni-08');p.handlers.error();assert.equal(a.audioStatus().current,'');
 a.audioAction('retry');assert.equal(a.audioStatus().current,'yeoni-08');
 a.reserveActivityAudio(true);a.reserveActivityAudio(false);assert.equal(p.paused,true);
});
test('음악실은 또렷한 닫기와 이름 붙은 재생 버튼을 달밤 카드 안에 둔다',async()=>{
 const {audio:a}=await fixture();const html=a.audioSheet();
 assert.match(html,/class="close ghost" data-action="sheet.close" title="닫기" aria-label="닫기"/);
 const now=html.slice(html.indexOf('class="music-now"'),html.indexOf('</section>',html.indexOf('class="music-now"')));
 for(const name of ['이전 곡','재생','다음 곡'])assert.match(now,new RegExp(`aria-label="${name}"`));
 assert.match(now,/data-audio-input="seek"/,'탐색 막대도 재생 카드 안에 있다');
});

test('저장된 음소거는 대기 화면 첫 입력과 월드 진입에서도 유지한다',async()=>{
 const {audio:a,player:p,events}=await fixture({music:false});
 events.get('keydown')();a.setAudioScene('world');assert.equal(p.paused,true);assert.equal(a.audioStatus().music,false);
 a.setAudioScene('title');assert.equal(p.paused,true);
});
