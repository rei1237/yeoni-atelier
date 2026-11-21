import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {dispatch} from '../src/game/engine.js';
import {farmOrder} from '../src/game/farm-order.js';
import {serialize,deserialize} from '../src/core/save.js';
import {bondQuestion} from '../src/data/bond-dialogues.js';

test('농장 납품은 표시한 재료와 보상을 한 번만 교환하며 저장 후 유지된다',()=>{
 let s=createGame();s.ledger.story.m1=true;const o=farmOrder(s);s.stock[o.crop.ingredient]=o.qty;const g=s.gold;
 assert.ok(dispatch(s,{type:'farm.order'}).ok);assert.equal(s.stock[o.crop.ingredient],0);assert.equal(s.gold,g+o.gold);
 s=deserialize(serialize(s)).state;assert.equal(dispatch(s,{type:'farm.order'}).ok,false);assert.equal(s.gold,g+o.gold);
});
test('동료별 대화 도입은 구별되고 영입 전 호랑이 정체를 가린다',()=>{
 const s=createGame();assert.notEqual(bondQuestion(s,'neo').intro,bondQuestion(s,'luna').intro);assert.doesNotMatch(bondQuestion(s,'seohanbi').intro,/서한비/);
});
