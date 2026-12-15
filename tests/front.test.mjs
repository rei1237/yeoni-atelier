import test from 'node:test';
import assert from 'node:assert/strict';
import {expedition,record,replay,step} from '../src/rpg/battle.js';
import {campaignIds,fields} from '../src/rpg/fields.js';
import {pos,cost} from '../src/rpg/board.js';
const prep={operation:1,raid:1,front:1};

test('52전 확장 전장의 폭과 높이, 배치, 증원, 이전 편성 호환',()=>{
 for(const field of campaignIds){
  const original=expedition(field,{operation:1,raid:1});
  for(const difficulty of [0,1,2]){
   const s=expedition(field,{...prep,difficulty});
   const units=Object.values(s.units);
   assert.equal(s.width,fields[field][2]+6);
   assert.equal(s.height,fields[field][3]+4);
   assert.ok(s.width<=26);
   assert.equal(new Set(units.map(pos)).size,units.length);
   assert.ok(units.every(u=>Number.isFinite(cost(s,pos(u)))));
   assert.ok(units.length>=Object.keys(original.units).length+4+difficulty);
   for(const w of s.operation.waves)assert.ok(s.units[w.source].enemy&&w.cells.length===3);
  }
  assert.equal(original.width,fields[field][2]);
  assert.equal(original.operation.turns,undefined);
 }
});
test('확장 시 양쪽 증원과 목표가 원정 v4 재생에서 그대로 복구된다',()=>{
 let s=expedition('garden',{...prep,difficulty:2});
 assert.equal(s.operation.required,5);
 for(let i=1;i<4;i++)s=step(s,{type:'end',revision:s.revision}).state;
 assert.deepEqual(s.operation.waves.map(w=>w.status),['joined','joined']);
 assert.deepEqual(replay(record(s)),s);
});
