import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {dispatch} from '../src/game/engine.js';
import {counterWindow} from '../src/game/hunt-boss.js';
import {training} from '../src/game/hunt-training.js';
import {upgradeBundle} from '../src/game/moka-armory.js';
import {serialize,deserialize} from '../src/core/save.js';
import {work} from '../tools/qa/cafe-career.mjs';

test('손님 응대를 마쳐야 영냥이를 훈련하고 같은 단계의 비용은 두 번 쓰지 않는다',()=>{
 const s=createGame();
 const cmd={type:'hunt.train',level:0};
 assert.equal(dispatch(s,cmd).ok,false);
 dispatch(s,{type:'story.seen',id:'prologue'});work(s);
 const {cost}=training(s),gold=s.gold;
 assert.ok(dispatch(s,cmd).ok);
 assert.equal(dispatch(s,cmd).ok,false);
 assert.equal(s.gold,gold-cost);
 const copy=deserialize(serialize(s)).state;
 assert.equal(training(copy).level,1);
 assert.ok(dispatch(copy,{type:'hunt.start',depth:1}).ok);
 assert.equal(copy.hunt.gear.practice,1);
 assert.equal(copy.hunt.maxHp,124);
 assert.equal(dispatch(copy,{type:'hunt.train',level:1}).ok,false);
});
test('공방 여러 번 강화의 합계와 성장량은 단건 강화와 같고 오래된 견적은 거부한다',()=>{
 const a=createGame();
 a.ledger.story['ev:forge']=true;
 a.moonstone=30000;
 const b=structuredClone(a),who='neo',id='power';
 const quote=upgradeBundle(a,who,id);
 const cmd={type:'armory.bundle',who,id,...quote};
 assert.ok(quote.count>=2);
 assert.equal(dispatch(a,{...cmd,cost:0}).ok,false);
 assert.ok(dispatch(a,cmd).ok);
 for(let i=0;i<quote.count;i++)assert.ok(dispatch(b,{type:'armory.enhance',who,id}).ok);
 assert.equal(dispatch(a,cmd).ok,false);
 assert.equal(a.moonstone,b.moonstone);
 assert.deepEqual(a.armory,b.armory);
 assert.deepEqual(a.yunQuest,b.yunQuest);
 assert.equal(a.stats.workshopEnhances,b.stats.workshopEnhances);
});

test('훈련한 영냥이는 첫 단계 보스의 공격이 끝났을 때만 반격할 수 있다',()=>{
 const h={hunterId:'neo',depth:1,gear:{practice:1}},e={type:'boss_hand',taskPhase:'recover'};
 assert.ok(counterWindow(h,e));
 for(const opt of [{hunterId:'luna'},{depth:2},{gear:{}}, {gear:{practice:0}}])assert.ok(!counterWindow({...h,...opt},e));
 for(const taskPhase of ['open','warn','act'])assert.ok(!counterWindow(h,{...e,taskPhase}));
 assert.ok(!counterWindow(h,{...e,type:'boss_heart'}));
});
