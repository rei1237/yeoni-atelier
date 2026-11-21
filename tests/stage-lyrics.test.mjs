import test from 'node:test';
import assert from 'node:assert/strict';
import {STAGE_LYRICS} from '../src/data/stage-lyrics.js';
import {lyricPages,stageComment} from '../src/data/stage-show.js';
import {MUSIC_CATALOG} from '../src/data/music-catalog.js';
import {createLocalRoom} from '../src/game/local-room.js';
import {dispatch} from '../src/game/engine.js';
import {serialize,deserialize} from '../src/core/save.js';
test('33곡 가사는 원곡 경로와 일치하고 두 줄로 읽으며 곡 멘트는 원문 후렴을 쓴다',()=>{
 assert.equal(Object.keys(STAGE_LYRICS).length,33);
 for(const [id,song] of Object.entries(STAGE_LYRICS)){
  assert.equal(MUSIC_CATALOG.find(t=>t.id===id).source,song.source);
  const pages=lyricPages(id);assert.ok(pages.length);assert.ok(pages.every(p=>p.text.split('\n').length<=2));
  const chorus=pages.find(p=>/chorus/i.test(p.section))||pages[0];assert.ok(stageComment(id,1).includes(chorus.text.split('\n')[0]));
 }
});
test('공연 저장의 선곡과 기존 보상을 보존한다',()=>{
 const s=createLocalRoom('stage');dispatch(s,{type:'resume'});assert.ok(dispatch(s,{type:'stage.perform',songId:'dest1nova-25'}).ok);
 const back=deserialize(serialize(s)).state;assert.equal(back.stage.songId,'dest1nova-25');assert.equal(dispatch(back,{type:'stage.perform'}).ok,false);
});
