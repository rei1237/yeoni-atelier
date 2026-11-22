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
 const s=createLocalRoom('stage');assert.ok(dispatch(s,{type:'shift.start'}).ok);s.tutorials.localroom=true;s.tutorials.host=false;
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
test('공연·방어전 체험은 카페 준비에서 열리고 시설·지갑은 재접속 뒤 그대로다',()=>{
 for(const [room,kind] of [['stage','performance'],['defense','defense']]){
  const s=createLocalRoom(room),before=s.gold;
  assert.equal(s.mode,'prep');
  assert.equal(s.shift,null);
  assert.ok(dispatch(s,{type:'session.open',kind}).ok);
  assert.equal(dispatch(s,{type:'session.open',kind}).ok,false);
  const back=deserialize(serialize(s)).state;
  assert.equal(back.gold,before);
  if(room==='defense'){
   assert.equal(back.outdoor.items.filter(x=>['barrier','lantern','bell'].includes(x.id)).length,3);
   if(back.activity)assert.ok(dispatch(back,{type:'session.close',sessionId:back.activity.id}).ok);
   assert.ok(dispatch(back,{type:'debt.repay',amount:100,requestId:'room-defense-first-payment'}).duplicate);
   assert.equal(back.gold,before);
  }
 }
});
