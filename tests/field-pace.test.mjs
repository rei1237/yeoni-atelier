import test from 'node:test';
import assert from 'node:assert/strict';
import {expedition,step,record,replay} from '../src/rpg/battle.js';
import {fieldLevel,settle} from '../src/rpg/growth.js';
import {dist,pos,reach} from '../src/rpg/board.js';
import {fieldOrder} from '../src/rpg/episodes.js';
import {nextWaves} from '../src/rpg/operation.js';
const old={front:1,operation:1,raid:1,growth:1,traits:1,storyCrew:true};
const current={...old,pace:1};

test('원정에 출전한 시점의 성장표로 다시 재생하고 첫 승리 훈련은 한 번만 받는다',()=>{
 for(const prep of [old,current]){
  const s=expedition('eclipse',prep);
  assert.equal(s.units.left.level,prep.pace?30:17);
  const turn=step(s,{type:'end',revision:s.revision});
  assert.ok(turn.ok);assert.deepEqual(replay(record(turn.state)),turn.state);
  s.result='win';settle(s,[]);
  const row=s.profile.neo;
  assert.equal(row.level,prep.pace?3:1);
  settle(s,[]);assert.deepEqual(s.profile.neo,row);
 }
});

test('첫 장부터 마지막 장까지 적 성장과 지원군이 같은 단계로 이어진다',()=>{
 let last=0;
 for(const [i,id] of fieldOrder.entries()){
  const s=expedition(id,current);
  assert.equal(s.units.left.level,fieldLevel(i+1));
  assert.ok(s.units.left.level>=last);last=s.units.left.level;
  s.round=s.operation.waves[0].round;
  const events=[];nextWaves(s,events);
  assert.equal(events.find(e=>e.kind==='arrival')?.unit.level,last);
 }
});

test('길목 차단은 출전 난이도와 예고한 이동 후 사거리를 모두 지킨다',()=>{
 for(const difficulty of [0,1,2]){
  let multi=false;
  for(const id of fieldOrder.slice(0,10)){
   const s=expedition(id,{...current,difficulty});
   for(const i of s.intents){
    const u=s.units[i.id];
    if(!i.goal||!u.move)continue;
    if(i.hits.length>1)multi=true;
    for(const hit of i.hits){
     const end=i.route.at(-1)||pos(u);
     assert.ok(dist(hit.p,end)<=reach(s,u,end));
     assert.ok(dist(hit.p,i.goal)<=difficulty);
    }
   }
  }
  assert.equal(multi,difficulty>0);
 }
});
