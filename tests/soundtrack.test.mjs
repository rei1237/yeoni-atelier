import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPlayer,trackFor,playlist} from '../src/rpg/soundtrack.js';

test('검증한 공개 OST 여섯 곡만 장면에 연결하고 프롤로그·이상 현상에는 악보를 유지한다',()=>{
 assert.equal(new Set(Object.values(playlist)).size,6);
 for(const scene of Object.keys(playlist))assert.equal(new URL(trackFor(scene).url).origin,'https://music.code-destiny.com');
 for(const scene of ['prologue','anomaly','eclipse','victory','defeat'])assert.equal(trackFor(scene),undefined);
});
test('같은 곡은 다시 시작하지 않고, 전환 뒤 늦게 온 응답과 오류를 무시한다',()=>{
 const events=[],audios=[];
 const create=()=>{
  const audio={play:async()=>{},pause(){this.paused=true},removeAttribute(){},load(){}};
  audios.push(audio);return audio;
 };
 const music=createPlayer(on=>events.push(on),create);
 try{
  music.sync('title',0);assert.equal(audios.length,0);
  music.sync('cafe',.5);const stale=audios[0].onplaying;
  music.sync('camp',.55);assert.equal(audios.length,1);
  stale();music.sync('title',.4);stale();
  assert.equal(audios[0].paused,true);
  audios[1].onplaying();audios[1].onwaiting();audios[1].onerror();
  music.sync('title',.4);
  assert.equal(audios.length,2);
  assert.equal(music.status().failed,trackFor('title').name);
  assert.deepEqual(events,[true,false,true,false]);
 }finally{music.stop()}
});
