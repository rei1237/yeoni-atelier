import test from 'node:test';
import assert from 'node:assert/strict';
import {huntTarget} from '../src/render/hunt-compass.js';
import {nextGrowth} from '../src/ui/farm.js';
import {createGame} from '../src/game/state.js';
import {missedLanes,studyBar} from '../src/ui/recital-review.js';
import {exposure,compareArrival} from '../src/rpg/exposure.js';
import {expedition,preview} from '../src/rpg/battle.js';
import {loadout,newCareer} from '../src/rpg/career.js';

test('사냥 길잡이는 발견 전·파괴 후 상자를 숨기고 위급할 때 회복부터 안내한다',()=>{
 const world={player:{x:0,y:0},drops:{count:2,items:[{kind:'chest',x:99,y:0},{kind:'fish',x:110,y:0}]},
  props:[{treasure:true,id:'a',x:75,y:1}]};
 const hunt={hp:10,maxHp:10};
 assert.equal(huntTarget(world,hunt).kind,'chest');
 hunt.foundTreasure={a:true};
 assert.equal(huntTarget(world,hunt).kind,'treasure');
 hunt.hp=4;
 assert.equal(huntTarget(world,hunt).kind,'fish');
 hunt.brokenProps={a:true};hunt.hp=10;world.drops.items[0].x=1101;
 assert.equal(huntTarget(world,hunt),undefined);
});

test('농장 예상 성숙도는 날씨와 돌보기를 포함하고 실제 밭을 변경하지 않는다',()=>{
 const s=createGame(),plot={cropId:'berry',growth:0};
 const before=structuredClone(s);
 assert.equal(nextGrowth(s,plot,{wateredDay:s.day,caredDay:s.day}),100);
 assert.ok(nextGrowth(s,plot)<=50);
 assert.equal(nextGrowth(s,{...plot,growth:1.9},{caredDay:s.day}),100);
 assert.deepEqual(plot,{cropId:'berry',growth:0});
 assert.deepEqual(s,before);
});

test('연주 복습은 같은 시각의 키를 묶고 실패만 센다',()=>{
 const chart={notes:[{id:0,bar:1,at:4,lane:0},{id:1,bar:2,at:8,lane:3},{id:2,bar:2,at:8,lane:2},{id:3,bar:2,at:12,lane:3}]};
 assert.deepEqual(studyBar(chart,2),[{at:8,lanes:[3,2]},{at:12,lanes:[3]}]);
 assert.deepEqual(missedLanes({chart,states:['ok','failed','ok','failed'].map(phase=>({phase}))}),[0,0,0,2]);
 assert.deepEqual(missedLanes(null),[0,0,0,0]);
});

test('여러 공격의 합에서 보호막을 한 번만 빼고 치명 위험을 구분한다',()=>{
 const s={intents:[5,4,null].map((amount,id)=>({id,hits:[{p:'A1',amount}]}))};
 assert.deepEqual(exposure(s,'A1',{hp:7,shield:2}),{threats:[0,1],loss:7,remaining:0,lethal:true});
 assert.equal(exposure(s,'A1',{hp:1,shield:20}).loss,0);
});

test('꽃등 마을 도착 예고는 이동에 따라 바뀌고 실제 원정을 진행하지 않는다',()=>{
 const s=expedition('garden',loadout(newCareer())),before=structuredClone(s);
 const risk=p=>{const {state}=preview(s,'neo',p);return compareArrival(state,p,state.units.neo)};
 assert.equal(risk('E12').risk,'hit');
 assert.equal(risk('E11').risk,'clear');
 assert.deepEqual(s,before);
});
