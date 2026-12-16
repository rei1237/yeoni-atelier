import test from 'node:test';
import assert from 'node:assert/strict';
import {program,streamMusic} from '../src/audio/service-bgm.js';
import {MUSIC_CATALOG} from '../src/data/music-catalog.js';

test('카페와 사냥은 연주곡만 자동 재생하며 피버 중에도 순서를 유지한다',()=>{
 assert.equal(program('cafe'),program('shift'));
 assert.deepEqual(program('cafe'),['destinycafe-03','destinycafe-05','destinycafe-02']);
 const tracks=['journey','pursuit','deep','pursuitBoss','return','siege'].map(key=>program(key)[0]);
 assert.deepEqual(tracks.map(id=>MUSIC_CATALOG.find(t=>t.id===id).name),['Moonlit Strategy Map','The war','White Lion','The Moonlit War Room','Dream','Moonlit War Command Chamber']);
 for(const key of ['title','cafe','shift','farm','journey','pursuit','deep','pursuitBoss','boss','return','siege','eclipse']){
  assert.ok(program(key).every(id=>MUSIC_CATALOG.some(t=>t.id===id)&&!['destinycafe-06','destinycafe-04'].includes(id)));
 }
 assert.equal(program('unknown'),null);
});
test('늦은 재생 응답이 중단한 장면을 다시 켜지 않고 오류 시 악보로 넘긴다',t=>{
 let media;
 const prev=globalThis.Audio;
 t.after(()=>{globalThis.Audio=prev});
 globalThis.Audio=class{
  constructor(){media=this}
  play(){return Promise.resolve()}
  pause(){this.paused=true}
  removeAttribute(){this.src=''}
  load(){}
 };
 const music=streamMusic(program('cafe'),.3);
 media.onplaying();assert.equal(music.id,'destinycafe-03');
 media.onended();media.onplaying();assert.equal(music.id,'destinycafe-05');
 music.setVolume(0);assert.equal(media.muted,true);
 const late=media.onplaying;
 media.onerror();late();assert.ok(music.failed&&media.paused);assert.equal(music.id,'');
});
