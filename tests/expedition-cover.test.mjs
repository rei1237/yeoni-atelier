import test from 'node:test';
import assert from 'node:assert/strict';
import {damage,xy} from '../src/rpg/board.js';
import {fieldOrder} from '../src/rpg/episodes.js';
import {buildField} from '../src/rpg/fields.js';
import {prepareOperation} from '../src/rpg/operation.js';

// 편성 초기값과 고정된 위치의 피격 수치만 비교한다.
function layout(n,options={}){
 const prep={operation:1,front:1,difficulty:2,raid:1,traits:1,deck:{version:1},passage:1,closeGuard:1,...options};
 const field=fieldOrder[n-1];
 const s={...buildField(field,prep),field,prep,round:1,clear:true,boardChanges:{}};
 prepareOperation(s);
 return s;
}
const rounds=s=>s.operation.waves.map(w=>w.round);

test('37전부터 고난도 확장 구출·수송 14곳만 근접 호위를 적용하고 샛다리의 증원은 한 번만 늦춘다',()=>{
 for(const n of [37,38,39,40,41,42,43,45,46,47,48,49,50,51]){
  const s=layout(n),prior=layout(n,{closeGuard:undefined});
  assert.ok(['cargo','rescue'].includes(s.operation.kind));
  assert.equal(s.operation.cover,3,n);
  assert.equal(prior.operation.cover,undefined,n);
  assert.equal(s.operation.exposed,n<39?5:6,n);
  assert.equal(s.operation.exposed,prior.operation.exposed,n);
  assert.equal(s.limit,7,n);
  assert.deepEqual(rounds(prior),n===49?[4,5]:[3,4],n);
  assert.deepEqual(rounds(s),[4,5],n);
  assert.deepEqual(s.operation.waves,prior.operation.waves.map((w,i)=>({...w,round:i+4})),n);
  assert.equal(s.operation.blockade,prior.operation.blockade,n);
 }
});

test('이전 구출·수송, 방어·보스, 기본 전장, 낮은 난이도와 모의전은 기존 규칙을 유지한다',()=>{
 for(const n of [13,35,36,44,52]){
  assert.deepEqual(layout(n).operation,layout(n,{closeGuard:undefined}).operation,n);
 }
 for(const options of [{front:0},{difficulty:0},{difficulty:1},{practice:1},{deck:null},{closeGuard:true}]){
  assert.deepEqual(layout(38,options).operation,layout(38,{...options,closeGuard:undefined}).operation);
 }
});

function scene(){
 const s=layout(40);
 const unit=(id,p,enemy=false)=>({id,...xy(p),enemy,hp:20,atk:12,def:2,aura:0});
 s.units={neo:unit('neo','E8'),luna:unit('luna','E7'),yeoni:unit('yeoni','F8'),
  left:unit('left','D8',true),right:unit('right','C8',true)};
 s.board={D8:'.',E8:'.',E7:'.',F8:'.'};
 s.operation.carrier='neo';
 return s;
}

test('상하좌우 호위는 운반자가 맞을 때마다 적용되며 두 명이 함께 있어도 중복되지 않는다',()=>{
 const s=scene(),{neo,luna,yeoni,left,right}=s.units;
 assert.equal(damage(s,left,neo),7);
 assert.equal(damage(s,right,neo),7);
 assert.equal(damage(s,left,luna),10);
 s.operation.carrier='luna';
 assert.equal(damage(s,left,neo),10);
 assert.equal(damage(s,left,luna),7);
 s.operation.carrier='neo';
 yeoni.hp=0;
 assert.equal(damage(s,left,neo),7);
 for(const p of ['E6','F7']){
  Object.assign(luna,xy(p));
  assert.equal(damage(s,left,neo),10);
 }
 Object.assign(luna,xy('E5'));
 assert.equal(damage(s,left,neo),16);
 Object.assign(luna,xy('E7'));
 luna.hp=0;
 assert.equal(damage(s,left,neo),16);
});

test('이동 예측은 도착 칸에서 호위를 계산하며 예전 편성은 붙어 있어도 근접 경감이 없다',()=>{
 const s=scene(),{neo,luna,yeoni,left}=s.units;
 yeoni.hp=0;
 Object.assign(luna,xy('E6'));
 assert.equal(damage(s,left,neo),10);
 assert.equal(damage(s,left,neo,'D8','E7'),7);
 s.operation=layout(40,{closeGuard:undefined}).operation;
 s.operation.carrier='neo';
 assert.equal(damage(s,left,neo,'D8','E7'),10);
});
