import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {dispatch} from '../src/game/engine.js';
import {serialize,deserialize} from '../src/core/save.js';
import {enhancementBonus,HONEY_COST} from '../src/game/moka-armory.js';

test('꿀방울은 월정석으로 구매하고 선택한 사냥꾼의 능력 하나만 영구 상승시킨다',()=>{
 const s=createGame({seed:123});s.hunter.maxStage=7;s.moonstone=HONEY_COST;
 assert.equal(dispatch(s,{type:'armory.honey.use',who:'neo'}).ok,false);
 assert.equal(dispatch(s,{type:'armory.honey.buy'}).ok,true);assert.equal(s.moonstone,0);assert.equal(s.armory.honey,1);
 const r=dispatch(s,{type:'armory.honey.use',who:'neo'});assert.ok(r.ok);assert.equal(s.armory.honey,0);assert.equal(Object.values(s.armory.honeyStats.neo).reduce((a,b)=>a+b,0),1);
 const restored=deserialize(serialize(s)).state;assert.deepEqual(restored.armory.honeyStats,s.armory.honeyStats);assert.deepEqual(enhancementBonus(restored,'neo'),enhancementBonus(s,'neo'));
 assert.equal(dispatch(restored,{type:'armory.honey.use',who:'neo'}).ok,false);
});
test('잠긴 공방과 소유하지 않은 사냥꾼은 거래할 수 없고 실패 시 난수가 진행되지 않는다',()=>{
 const s=createGame();s.moonstone=HONEY_COST;let seed=s.rng.seed;assert.equal(dispatch(s,{type:'armory.honey.buy'}).ok,false);assert.equal(s.moonstone,HONEY_COST);assert.equal(s.rng.seed,seed);
 s.hunter.maxStage=7;assert.ok(dispatch(s,{type:'armory.honey.buy'}).ok);seed=s.rng.seed;assert.equal(dispatch(s,{type:'armory.honey.use',who:'seohanbi'}).ok,false);assert.equal(s.rng.seed,seed);assert.equal(s.armory.honey,1);
});
