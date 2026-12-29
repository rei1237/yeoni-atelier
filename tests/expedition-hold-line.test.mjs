import test from 'node:test';
import assert from 'node:assert/strict';
import {buildField} from '../src/rpg/fields.js';
import {prepareOperation,outcome} from '../src/rpg/operation.js';
import {starCard,starResult,recordStars} from '../src/rpg/stars.js';

// 턴을 진행하지 않고 방어전 종료 시점의 격파 수와 도전 기록만 비교한다.
function defense(field,difficulty,kills,options={}){
 const prep={front:1,operation:1,raid:1,traits:1,deck:{version:1},difficulty,...options};
 const s={...buildField(field,prep),field,prep,round:6,clear:true,boardChanges:{bridge:false,gate:false}};
 prepareOperation(s);
 const enemies=Object.values(s.units).filter(v=>v.enemy);
 for(const v of enemies.slice(0,kills))v.hp=0;
 s.result=outcome(s,[],true);
 return s;
}

test('후반 네 방어전에서 신규 편성의 난이도별 승리와 아홉 명 도전이 분리된다',()=>{
 for(const field of ['road26','road31','road36','road44'])for(const d of [0,1,2]){
  const current=kills=>defense(field,d,kills,{holdLine:1,passage:1});
  assert.equal(current(4+d).result,'unopposed');
  const win=current(5+d);
  assert.equal(win.operation.turns,6);
  assert.equal(win.result,'win');
  assert.equal(starResult(current(8)).goals[1].done,false);
  assert.equal(starResult(current(9)).goals[1].done,true);
  assert.equal(starResult(defense(field,d,9,{front:0,holdLine:1})).goals[1].done,false);
  assert.equal(defense(field,d,6+d).result,'unopposed');
  assert.equal(defense(field,d,7+d).result,'win');
  assert.equal(defense(field,d,6+d,{holdLine:1,practice:1}).result,'unopposed');
 }
 for(const field of ['garden','road02','road04','road06']){
  const s=defense(field,2,7,{holdLine:1});
  assert.equal(s.operation.required,defense(field,2,7).operation.required);
  assert.equal(starResult(s).goals[1].done,true);
 }
});

test('이전 편성으로 달성한 일곱 명 도전은 유지하고 신규 달성 시에만 아홉 명으로 표시한다',()=>{
 const id='road26',career={wins:{[id]:1}};
 const goal=()=>starCard(career,id).goals[1];
 assert.deepEqual(goal(),{done:false,label:'확장 전장에서 9명 이상 격파'});
 const old=defense(id,0,7);
 assert.deepEqual(starResult(old).goals[1],{done:true,label:'확장 전장에서 7명 이상 격파'});
 recordStars(career,old);
 assert.deepEqual(career.stars[id],{best:6,objective:true});
 recordStars(career,defense(id,0,8,{holdLine:1}));
 assert.deepEqual(goal(),{done:true,label:'확장 전장에서 7명 이상 격파'});
 recordStars(career,defense(id,0,9,{holdLine:1}));
 recordStars(career,old);
 assert.deepEqual(goal(),{done:true,label:'확장 전장에서 9명 이상 격파'});
});
