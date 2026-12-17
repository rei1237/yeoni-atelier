import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {dispatch,registerDefenseRequests} from '../src/game/engine.js';
import {serialize,deserialize} from '../src/core/save.js';
import {foodPatienceMs} from '../src/game/cafe.js';
import {moonClass,supplies} from '../src/game/route-gifts.js';
import {fieldLock,routeAccess,routes} from '../src/rpg/access.js';
import {fieldOrder} from '../src/rpg/episodes.js';
import {yeoniThreshold} from '../src/data/yeoni-level.js';
import {missionStats} from '../src/rpg/scouting.js';
import {eligible,verifiedReward} from '../src/rpg/requests.js';
import {trial} from '../tools/expedition.mjs';
import {expedition,step,record,replay} from '../src/rpg/battle.js';
const prep={operation:1,raid:1,traits:1,moonRank:0,growth:1,pace:1};
test('첫 영업 직행 차단, 네 지역별 영업·레벨·이전 전장 동시 확인 및 옛 승리 보존',()=>{
 const s=createGame({dev:true});
 assert.ok(!routeAccess(s).open);
 s.ledger.story['ev:obstruction']=true;
 for(const [i,r] of routes.entries()){
  const wins=Object.fromEntries(fieldOrder.slice(0,r.start-1).map(id=>[id,1])),id=fieldOrder[r.start-1];
  s.yeoniGrowth.xp=yeoniThreshold(r.level)-1;s.stats.shiftsCompleted=r.shifts;
  assert.ok(!routeAccess(s,wins,i).open);
  s.yeoniGrowth.xp++;s.stats.shiftsCompleted--;
  assert.ok(!eligible(s,id,wins));
  s.stats.shiftsCompleted++;
  assert.equal(fieldLock(s,wins,id),'');
  assert.ok(eligible(s,id,wins));
  assert.ok(fieldLock(s,wins,fieldOrder[r.start]));
  if(i)assert.ok(!routeAccess(s,{},i).open);
  assert.equal(fieldLock(null,{[id]:1},id),'');
 }
});
test('검증된 승리만 보급과 기념품을 한 번 주며 판매와 상자 사용은 별도 저장된다',()=>{
 registerDefenseRequests(verifiedReward);
 let s=createGame({dev:true});s.ledger.story['ev:obstruction']=true;s.yeoniGrowth.xp=240;s.stats.shiftsCompleted=6;
 const proof=record(trial('garden',613,false,{...prep,requestOwner:s.meta.createdAt}));
 const cmd={type:'defense.request',proof};
 assert.equal(verifiedReward({...s,stats:{shiftsCompleted:0}},proof),undefined);
 const start=s.gold,patience=foodPatienceMs(s);
 assert.ok(dispatch(s,cmd).ok);assert.ok(dispatch(s,cmd).duplicate);
 assert.equal(supplies(s).boxes,1);
 s=deserialize(serialize(s)).state;
 assert.ok(dispatch(s,{type:'expedition.sell',gold:999999999}).ok);
 assert.equal(s.gold,start+120000);
 assert.ok(!dispatch(s,{type:'expedition.sell'}).ok);
 assert.equal(supplies(s).boxes,1);
 assert.ok(dispatch(s,{type:'shift.start'}).ok);
 assert.ok(s.shift.merchants&&foodPatienceMs(s)>patience);
 assert.equal(supplies(s).boxes,0);
 const copy=deserialize(serialize(s)).state;
 assert.equal(supplies(copy).total,0);assert.ok(copy.shift.merchants);
});
test('영냥이 전직은 실제 사냥터 원장과 전투 레벨이 모두 필요하고 이전 리플레이에는 소급되지 않는다',()=>{
 const s=createGame({dev:true});
 assert.equal(moonClass(s,9).rank,0);
 s.ledger.rewards['stage:neo:3']=true;
 assert.equal(moonClass(s,2).rank,0);
 assert.equal(moonClass(s,3).rank,1);
 s.ledger.rewards['stage:neo:10']=true;
 assert.equal(moonClass(s,7).rank,1);
 assert.equal(moonClass(s,8).rank,2);
 const original=expedition('garden',{raid:1,operation:1});
 assert.equal(original.units.neo.atk,8);
 for(const moonRank of [0,1,2]){
  const fresh=expedition('garden',{...prep,moonRank});
  assert.equal(fresh.units.neo.atk,10);
  assert.equal(fresh.units.neo.range,moonRank+1);
  assert.deepEqual(replay(record(fresh)),fresh);
 }
});
test('52전 두 가지 크기의 정찰 정보와 실제 적 차례를 대조한다',()=>{
 for(const id of fieldOrder)for(const front of [0,1]){
  const s=expedition(id,{...prep,front});
  const html=missionStats(s);
  assert.ok(!/undefined|NaN/.test(html));
  assert.ok(html.includes(Object.values(s.units).filter(u=>u.enemy).length+'명'));
  if(s.operation.kind==='defend')assert.ok(html.includes(front?'6턴':'4턴'));
  const r=step(s,{type:'end',revision:s.revision});
  assert.ok(r.ok);
  for(const e of r.events){
   if(e.kind==='miss')assert.ok(e.dodge);
   if(e.kind==='hit'&&s.units[e.id]?.enemy)assert.ok(!s.units[e.target].enemy);
  }
 }
});
test('네 지역 첫 전장과 최종전의 확장 배치에서 예고를 피한 빈칸은 타격하지 않는다',()=>{
 for(const [i,moonRank] of [[0,0],[12,1],[24,2],[38,2],[51,2]]){
  const s=trial(fieldOrder[i],613,false,{...prep,front:1,moonRank});
  assert.equal(s.result,'win');
  assert.equal(s.history.flatMap(h=>h.events).filter(e=>e.kind==='miss'&&!e.dodge).length,0);
 }
});
