import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {MAPS} from '../src/data/tactics.js';
import {tacticsCommand} from '../src/game/tactics.js';
import {duoDefense,routeCounts,scoutHighGround} from '../src/ui/defense-plan.js';
import {warmup} from '../src/ui/rhythm-warmup.js';
import {stageDef} from '../src/data/hunt-stages.js';
import {chaseCue,chaseTarget} from '../src/game/hunt-duel.js';
import {lifeMeter} from '../src/ui/life-meter.js';
import {gaugeValues} from '../src/render/life-gauge.js';

test('체력 잔상은 회복·재사용·동작 줄이기에서 즉시 초기화하며 수치와 구별한다',()=>{
 const u={uid:1,hp:24,maxHp:24};
 assert.deepEqual(gaugeValues(u,0,false),{ratio:1,tail:1});
 u.hp=6;
 assert.deepEqual(gaugeValues(u,100,false),{ratio:.25,tail:1});
 const mid=gaugeValues(u,350,false);
 assert.ok(mid.tail>mid.ratio&&mid.tail<1);
 assert.equal(gaugeValues(u,700,false).tail,.25);
 u.hp=12;
 assert.equal(gaugeValues(u,800,false).tail,.5);
 u.hp=2;u.uid++;
 assert.equal(gaugeValues(u,900,false).tail,2/24);
 u.hp=0;
 assert.deepEqual(gaugeValues(u,1000,true),{ratio:0,tail:0});
 const markup=lifeMeter(1,6,true,true);
 assert.match(markup,/danger still/);
 assert.match(markup,/aria-label="체력 1 \/ 6"/);
});

test('세 방어 전장의 추천 배치는 미리보기만 하고 실제로 두 명으로 첫 의뢰를 지킬 수 있다',()=>{
 for(const map of Object.keys(MAPS)){
  const s=createGame({dev:true,seed:123});
  s.activity={kind:'defense',id:'qa'};
  s.defenseProgress={highest:0};
  const send=(op,fields={})=>tacticsCommand(s,{type:'tactics.'+op,sessionId:'qa',runId:s.activity.battle?.runId,...fields});
  assert.ok(send('prepare',{map,level:1}).ok);
  const b=s.activity.battle;
  for(const id of ['neo','luna']){
   const before=structuredClone(s);
   const {tile,dir}=scoutHighGround(b,id);
   assert.deepEqual(s,before);
   assert.ok(routeCounts(map,tile,3,dir).every(n=>n>0));
   assert.ok(send('place',{id,dir,...tile}).ok);
   assert.equal(scoutHighGround(b,id),null);
  }
  assert.ok(send('launch').ok);
  assert.equal(duoDefense(b),false);
  for(let i=0;i<1300&&b.phase==='fighting';i++)send('tick',{ms:300});
  assert.equal(duoDefense(b),true);
  assert.equal(duoDefense({...b,costUses:{...b.costUses,barrier:1}}),false);
  assert.equal(duoDefense({...b,metrics:{leaks:1}}),false);
 }
});

test('무음 손풀기는 짧은 음과 긴 음, 동시 입력을 구분하고 다시 연습할 수 있다',()=>{
 const game=warmup();
 game.press(0,0);
 game.press(2,10);game.release(2,540);
 assert.equal(game.step,1);
 assert.equal(game.flawless,false);
 game.press(2,800);game.release(2,1400);
 game.press(3,1500);game.release(3,1501);
 game.press(1,1600);
 assert.equal(game.step,2);
 game.press(3,1601);
 assert.equal(game.step,3);
 game.reset();
 assert.equal(game.step,0);
 game.press(0,17);game.press(2,18);game.release(2,600);
 game.press(1,650,true);game.release(1,660,true);game.press(3,810,true);
 assert.equal(game.step,3);
 assert.equal(game.flawless,true);
});

test('달빛 추격은 같은 사냥꾼·같은 단일 단계의 전회 속도로 목표를 잡고 보스전에서 사라진다',()=>{
 const prior={hunterId:'neo',startDepth:1,depth:1,kills:28,elapsedMs:stageDef(1).prepMs*2};
 assert.equal(chaseTarget(prior,'neo',1),15);
 assert.equal(chaseTarget(prior,'neo',2),0);
 assert.equal(chaseTarget(prior,'yeoni_pig',1),0);
 assert.equal(chaseTarget({...prior,depth:2},'neo',1),0);
 assert.equal(chaseTarget(null,'neo',1),0);
 const hunt={hunterId:'neo',depth:1,status:'running',elapsedMs:1600,kills:0};
 assert.match(chaseCue(hunt,null,false),/이동/);
 hunt.elapsedMs=12000;hunt.kills=14;
 assert.match(chaseCue(hunt,prior,true),/14 \/ 15/);
 hunt.kills++;
 assert.match(chaseCue(hunt,prior,false),/성공/);
 assert.equal(chaseCue({...hunt,bossSpawned:true},prior,true),'');
});
