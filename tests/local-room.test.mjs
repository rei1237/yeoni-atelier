import test from 'node:test';
import assert from 'node:assert/strict';
import {LOCAL_GAMES,createLocalRoom,localRoomId,localRoomKey} from '../src/game/local-room.js';
import {localRoomLinks} from '../src/ui/game-room.js';
import {createGame} from '../src/game/state.js';
import {dispatch,tick} from '../src/game/engine.js';
import {serialize,deserialize,SAVE_KEYS,memoryStorage,saveGame,loadGame} from '../src/core/save.js';
import {HOST_DEMO_SAVE_KEY} from '../src/game/host-demo.js';
import {stageCheck} from '../src/game/fans.js';
import {guideForContext} from '../src/ui/tutorials.js';
import {placeLock} from '../src/game/unlocks.js';

test('외부 공연 화면 위에 지명 입문 안내가 끼어들지 않는다',()=>{
 const s=createLocalRoom('stage');s.paused=false;s.tutorials.localroom=true;s.tutorials.host=false;
 s.customers.test={state:'requesting'};
 assert.equal(guideForContext(s,{dev:true,sheet:{kind:'terrace'}}),'terrace');
 assert.equal(guideForContext(s,{dev:true,sheet:null}),'host');
});

test('로컬에서만 여섯 체험을 표시하고 저장 키를 모두 분리한다',()=>{
 assert.equal(localRoomLinks('example.com'),'');
 assert.equal(localRoomId('example.com','?room=stage'),null);
 assert.equal(localRoomId('127.0.0.1','?room=unknown'),undefined);
 const keys=[...Object.values(SAVE_KEYS),HOST_DEMO_SAVE_KEY,...LOCAL_GAMES.map(g=>localRoomKey(g.id))];
 assert.equal(new Set(keys).size,keys.length);
 const storage=memoryStorage(),normal=createGame();saveGame(storage,SAVE_KEYS.normal,normal);
 const before=storage.getItem(SAVE_KEYS.normal);
 for(const g of LOCAL_GAMES){
  assert.match(localRoomLinks('localhost'),new RegExp('room='+g.id));
  const s=createLocalRoom(g.id);assert.equal(placeLock(s,'farm'),'');assert.equal(placeLock(s,'hunt'),'');
  assert.equal(guideForContext(s,{dev:true}),s.paused?null:'localroom');
  assert.ok(dispatch(s,{type:'tutorial.seen',id:'localroom'}).ok);
  const gold=s.gold;saveGame(storage,localRoomKey(g.id),s);
  const loaded=loadGame(storage,localRoomKey(g.id)).state;
  assert.equal(loaded.gold,gold);assert.equal(loaded.meta.localRoom,g.id);
  assert.notEqual(guideForContext(loaded,{dev:true}),'localroom');
 }
 assert.equal(storage.getItem(SAVE_KEYS.normal),before);
});
test('공연·방어전은 본편 시간과 명령으로 시작하고 복원해도 시작 자원을 다시 주지 않는다',()=>{
 const stage=createLocalRoom('stage');assert.equal(stage.shift.durationMs,600000);
 assert.ok(stageCheck(stage).ok);assert.ok(dispatch(stage,{type:'resume'}).ok);
 assert.ok(dispatch(stage,{type:'stage.perform'}).ok);
 assert.equal(dispatch(stage,{type:'stage.perform'}).ok,false);
 const restored=deserialize(serialize(stage)).state;assert.deepEqual(restored.stage,stage.stage);
 const d=createLocalRoom('defense');assert.equal(d.shift.defense,undefined);
 assert.equal(d.outdoor.items.filter(x=>['barrier','lantern','bell'].includes(x.id)).length,3);
 assert.ok(dispatch(d,{type:'resume'}).ok);tick(d,1100);assert.equal(d.shift.defense.version,2);
 const gold=d.gold;assert.ok(dispatch(d,{type:'debt.repay',amount:100,requestId:'room-defense-first-payment'}).duplicate);assert.equal(d.gold,gold);
});
