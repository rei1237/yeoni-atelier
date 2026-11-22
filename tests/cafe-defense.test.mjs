import {legacyShiftDefense} from './fixtures/legacy-shift-show.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {dispatch,tick} from '../src/game/engine.js';
import {guideForContext} from '../src/ui/tutorials.js';
import {stepDefense,defensePower,defenseTowers,defenseRow} from '../src/game/cafe-defense.js';
import {serialize,deserialize} from '../src/core/save.js';

test('방어 기물은 실제 배치한 방향과 위치를 사용하고 진행은 저장 복원된다',()=>{
 let s=createGame();s.gold=10000;s.hostbar.open=true;s.repaidTotal=1;s.day=3;
 assert.ok(dispatch(s,{type:'grounds.begin'}).ok);assert.ok(dispatch(s,{type:'grounds.buy',id:'lantern'}).ok);assert.ok(dispatch(s,{type:'grounds.move',id:'lantern',x:1,y:4}).ok);assert.ok(dispatch(s,{type:'grounds.apply'}).ok);
 assert.equal(defensePower(s,0),2);assert.equal(defenseTowers(s)[0].row,3);assert.equal(defensePower(s,1),0);
 assert.ok(dispatch(s,{type:'shift.start'}).ok);s.shift.elapsedMs=120000;legacyShiftDefense(s);s.shift.elapsedMs+=1500;stepDefense(s);
 const d=s.shift.defense;assert.equal(d.enemies.length,1);assert.equal(dispatch(s,{type:'defense.repel',lane:0}).ok,false);assert.ok(dispatch(s,{type:'defense.repel',lane:1}).ok);
 s=deserialize(serialize(s)).state;assert.equal(s.shift.defense.enemies[0].hp,3);assert.equal(defensePower(s,0),2);
});
test('사거리 안의 기물이 용역을 저지하고 보상은 한 번만 지급된다',()=>{
 const s=createGame();s.hostbar.open=true;s.repaidTotal=1;s.day=3;s.outdoor={level:0,items:[{id:'bell',x:4,y:6},{id:'lantern',x:1,y:6},{id:'barrier',x:9,y:6}],floor:'grass',floors:['grass']};assert.ok(dispatch(s,{type:'shift.start'}).ok);s.shift.elapsedMs=120000;legacyShiftDefense(s);
 const d=s.shift.defense;for(let k=0;k<40&&!d.done;k++){tick(s,1500);if(d.enemies.length)dispatch(s,{type:'defense.repel',lane:d.enemies[0].lane});}
 assert.ok(d.done&&d.won);assert.equal(d.reward,300);const gold=s.gold;stepDefense(s);assert.equal(s.gold,gold);
});

test('영업 중 이전 습격 시각을 지나도 자동 방어가 시작되지 않는다',()=>{
 for(const [day,open,paid,free] of [[3,true,1,false],[3,true,0,false],[3,false,1,false],[2,true,1,false],[6,false,0,true]]){
   const s=createGame();s.day=day;s.hostbar.open=open;s.repaidTotal=paid;s.calendar.freePlay=free;if(free)s.debt=0;
   assert.ok(dispatch(s,{type:'shift.start'}).ok);s.shift.elapsedMs=119900;
   tick(s,99);assert.equal(s.shift.defense,undefined);tick(s,1);assert.equal(s.shift.defense,undefined);
   assert.equal(guideForContext(s,{sheet:{kind:'defense'}}),null);
 }
});

test('마지막 방어선에서 저장·복원해도 실패 비용과 보상이 없고 영업을 이어간다',()=>{
 let s=createGame();s.day=3;s.hostbar.open=true;s.repaidTotal=1;
 assert.ok(dispatch(s,{type:'shift.start'}).ok);s.shift.elapsedMs=120000;legacyShiftDefense(s);tick(s,1500);
 const lane=s.shift.defense.enemies[0].lane;
 assert.ok(dispatch(s,{type:'defense.repel',lane}).ok);assert.equal(dispatch(s,{type:'defense.repel',lane}).ok,false);
 const saved=serialize(s);s=deserialize(saved).state;const t=s.shift.elapsedMs;tick(s,2000);assert.equal(s.shift.elapsedMs,t);
 assert.ok(dispatch(s,{type:'resume'}).ok);assert.equal(dispatch(s,{type:'defense.repel',lane}).ok,false);
 assert.ok(dispatch(s,{type:'tutorial.seen',id:'defense'}).ok);
 assert.equal(deserialize(serialize(s)).state.tutorials.defense,true);
 const gold=s.gold,debt=s.debt,layout=structuredClone(s.interior.furniture);
 tick(s,45000);assert.equal(s.mode,'shift');assert.equal(s.shift.defense.won,false);assert.equal(s.shift.defense.integrity,0);
 assert.equal(s.gold,gold);assert.equal(s.debt,debt);assert.deepEqual(s.interior.furniture,layout);
 assert.equal(s.ledger.rewards['defense:'+s.shift.id],undefined);
});

test('앞선 용역이 쓰러지면 다음 기물은 살아 있는 적을 공격하고 기존 원장에 이중 지급하지 않는다',()=>{
 const s=createGame();s.hostbar.open=true;s.day=3;s.repaidTotal=1;s.outdoor={items:[{id:'bell',x:4,y:5},{id:'lantern',x:6,y:5}]};
 dispatch(s,{type:'shift.start'});s.shift.elapsedMs=120000;legacyShiftDefense(s);
 const d=s.shift.defense;d.spawned=9;d.enemies=[{id:7,lane:1,row:2,hp:1},{id:8,lane:1,row:1,hp:2}];
 const key='defense:'+s.shift.id;s.ledger.rewards[key]={gold:300};const gold=s.gold;tick(s,1500);
 assert.equal(d.defeated,2);assert.equal(d.won,true);assert.equal(s.gold,gold);assert.equal(dispatch(s,{type:'defense.repel',lane:1}).ok,false);
 assert.deepEqual(deserialize(serialize(s)).state.ledger.rewards[key],{gold:300});
 assert.equal(defenseRow(15,4),0);assert.equal(defenseRow(2,4),5);
});
