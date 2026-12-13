import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bookmarkKey,readMark,writeMark,nextScene,destination} from '../src/rpg/bookmark.js';
import {SAVE_KEYS,serialize} from '../src/core/save.js';
import {createGame} from '../src/game/state.js';
import {completeStory} from '../src/ui/story-completion.js';
import {ASSETS,BOOT_ASSETS} from '../src/render/assets.js';

test('기존 카페와 원정은 새 도입을 강제하지 않고 전투가 진행 중이면 이어간다',()=>{
 assert.equal(destination(null,true,null),'cafe');
 assert.equal(destination(null,true,'hill'),'battle');
 assert.equal(destination({part:'opening'},false,null),'opening');
 assert.equal(destination({part:'arrival'},false,null),'cafe');
 assert.equal(destination({part:'journey'},true,null),'world');
 assert.equal(destination({part:'done'},true,null),'cafe');
});
test('읽기 위치 복원과 손상된 책갈피 모두 세이브 원문을 유지한다',()=>{
 const s=createGame({dev:true,seed:613}),raw=serialize(s),items=new Map([[SAVE_KEYS.dev,raw],[SAVE_KEYS.normal,'일반']]);
 const store={getItem:k=>items.get(k),setItem:(k,v)=>items.set(k,v)};
 assert.equal(readMark(store),null);
 const m={part:'night',index:8,owner:s.meta.createdAt};
 assert.ok(writeMark(store,m));assert.deepEqual(readMark(store),m);
 assert.equal(nextScene(m,s,false),'night');
 assert.equal(nextScene({...m,owner:0},s,true),undefined);
 for(const v of ['{','null','{"part":"return","index":-3}']){items.set(bookmarkKey,v);assert.equal(readMark(store),null)}
 assert.equal(items.get(SAVE_KEYS.dev),raw);assert.equal(items.get(SAVE_KEYS.normal),'일반');
 assert.equal(writeMark({setItem(){throw Error()}},m),false);
});
test('영업 도중에는 출발하지 않으며 귀환 대사는 승리 후 한 번이다',()=>{
 const s={meta:{createdAt:5,devData:true},stats:{shiftsCompleted:1},mode:'shift'},m={owner:5,part:'cafe'};
 assert.equal(nextScene(m,s,false),undefined);
 s.mode='prep';assert.equal(nextScene(m,s,false),'night');
 m.part='journey';assert.equal(nextScene(m,s,false),undefined);
 assert.equal(nextScene(m,s,true),'return');
 m.part='done';assert.equal(nextScene(m,s,true),undefined);
 const sent=[];completeStory('ev:hunt',cmd=>{sent.push(cmd);return {ok:true,destination:'hunt'}},{skip:true});
 assert.deepEqual(sent,[{type:'story.seen',id:'ev:hunt'}]);
});
test('편지 시트는 네 프레임이며 일반 카페 부팅에서 제외한다',()=>{
 assert.equal(BOOT_ASSETS.includes('expedition/yeoni_letter'),false);
 assert.deepEqual(ASSETS.expedition.yeoni_letter.dimensions,[4*480,576]);
});
