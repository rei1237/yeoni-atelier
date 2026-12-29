import test from 'node:test';
import assert from 'node:assert/strict';
import {expedition,step} from '../src/rpg/battle.js';
import {starterDeck} from '../src/rpg/oath-deck.js';
import {damage,xy} from '../src/rpg/board.js';
import {fieldOrder} from '../src/rpg/episodes.js';
import {previewEnd} from '../src/rpg/turn-preview.js';
import {objectiveTip} from '../src/rpg/operation.js';

const prep={deck:starterDeck(),oath:2,court:1,operation:1,front:1,raid:1,growth:1,pace:1,traits:1,retarget:1};
const field=(n,more={})=>expedition(fieldOrder[n-1],{...prep,...more});

test('수송과 수문장에는 행동 기한이 있고 마지막 턴에 종료 전에 경고한다',()=>{
 const prior=field(18,{deck:null});
 assert.equal(prior.limit,undefined);
 assert.equal(field(18,{practice:1}).limit,undefined);
 for(const [n,limit] of [[3,10],[18,8],[32,9],[49,9],[52,10]]){
  const s=field(n);
  assert.equal(s.limit,limit);
  assert.equal(field(n,{difficulty:2}).limit,limit-2);
  s.round=s.limit;
  const plan=previewEnd(s);
  assert.equal(plan.result,'timeout');
  assert.equal(plan.lost,true);
  assert.equal(s.phase,'player');
  assert.equal(step(s,{type:'end',revision:s.revision}).state.result,'timeout');
 }
});

test('호위 거리는 운반자에게서 두 칸까지이고 쓰러진 동료는 호위할 수 없다',()=>{
 const s=field(35),{neo,yeoni,luna,left}=s.units;
 s.operation.carrier=neo.id;
 assert.match(objectiveTip(s),/두 칸/);
 for(const [unit,p] of [[neo,'K17'],[left,'J17'],[yeoni,'K19'],[luna,'P15']]){
  Object.assign(unit,xy(p));
  s.board[p]='.';
 }
 const covered=damage(s,left,neo);
 Object.assign(yeoni,xy('K20'));
 assert.equal(damage(s,left,neo),covered+5);
 Object.assign(yeoni,xy('K19'));yeoni.hp=0;
 assert.equal(damage(s,left,neo),covered+5);
 assert.equal(field(35,{deck:null}).operation.exposed,undefined);
});

test('방어전 격파 목표와 원군 위협이 높아져도 훈련은 전투 기록에 쌓이지 않는다',()=>{
 assert.equal(field(1).operation.required,3);
 assert.equal(field(6).operation.required,4);
 assert.equal(field(44).operation.required,7);
 assert.equal(field(44,{difficulty:2}).operation.required,9);
 assert.equal(field(44,{deck:null}).operation.required,3);
 const base=field(29,{deck:null}),s=field(29);
 assert.equal(base.units.yeoni.mentoring,undefined);
 assert.ok(s.units.yeoni.mentoring>0);
 assert.equal(s.units.yeoni.maxHp,base.units.yeoni.maxHp+2*s.units.yeoni.mentoring);
 assert.deepEqual(s.units.yeoni.statGains,base.units.yeoni.statGains);
 assert.equal(s.units.left.atk-base.units.left.atk,5);
 assert.ok(s.units.left.hp>base.units.left.hp);
 assert.equal(field(24).units.yeoni.mentoring,undefined);
});
