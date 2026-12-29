import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {coord,cost} from '../src/rpg/board.js';
import {fieldOrder} from '../src/rpg/episodes.js';
import {buildField} from '../src/rpg/fields.js';
import {prepareOperation,objectiveTip} from '../src/rpg/operation.js';

// 지형과 의뢰의 초기 설정만 생성한다. 턴, 명령, 재생, 저장 공간은 사용하지 않는다.
const prior={front:1,operation:1,raid:1,traits:1,relay:1,deck:{version:1},difficulty:2};
const current={...prior,passage:1};
const crossings=['road13','road16','road22','road36','road49'];
function layout(field,prep){
 const s={...buildField(field,prep),field,prep,round:1,clear:true,boardChanges:{bridge:false,gate:false}};
 prepareOperation(s);
 return s;
}
const cell=(s,dx,dy)=>coord(s.width/2-1+dx,s.height/2-1+dy);
const rounds=s=>s.operation.waves.map(w=>w.round);

test('신규 원정 편성에만 샛다리 판본을 남기고 기존 기록은 원래 편성으로 복원한다',()=>{
 // 저장 모듈을 실행하지 않고 진입점의 설정만 확인한다.
 const source=readFileSync(new URL('../src/rpg/save4.js',import.meta.url),'utf8');
 const fresh=source.slice(source.indexOf('export function make('),source.indexOf('export function current('));
 assert.match(fresh,/\bpassage\s*:\s*1\b/);
 assert.match(source,/replay\(data\.run\)/);
 const original=buildField('road13',prior);
 for(const passage of [0,2,'1',true,null]){
  assert.deepEqual(buildField('road13',{...prior,passage}),original);
 }
 assert.deepEqual(buildField('road13',{...current,operation:0}),buildField('road13',{...prior,operation:0}));
});

test('기본 전장 전체와 13전 이전·다른 지형의 확장 전장은 샛다리 도입 전과 같다',()=>{
 for(const id of fieldOrder){
  assert.deepEqual(buildField(id,{...current,front:0}),buildField(id,{...prior,front:0}),id+' 기본');
  if(!crossings.includes(id))assert.deepEqual(buildField(id,current),buildField(id,prior),id+' 확장');
 }
 for(const id of ['road06','road10','road15','road51']){
  const s=layout(id,current);
  assert.equal(s.operation.bypass,undefined,id);
  assert.deepEqual(rounds(s),[3,4],id);
 }
 for(const id of ['river','hunt','eclipse'])assert.deepEqual(rounds(layout(id,current)),[3,5],id);
});

test('샛다리는 목표 방향으로 여섯 칸 바깥에 놓이고 양쪽 진입로만 평지로 바뀐다',()=>{
 for(const id of crossings){
  const old=layout(id,prior),s=layout(id,current),side=s.operation.n%2?1:-1;
  const x=-6*side,bridge=cell(s,x,0);
  assert.equal(old.board[bridge],'~',id);
  assert.equal(s.board[bridge],'b',id);
  const expected={...old.board,[bridge]:'b'};
  for(const y of [-1,1])expected[cell(s,x,y)]='.';
  assert.deepEqual(s.board,expected,id);
  for(const y of [-1,0,1])assert.equal(cost(s,cell(s,x,y)),1,id);
  for(const dx of [-3*side,2*side])assert.equal(s.board[cell(s,dx,0)],'b',id);
  assert.deepEqual(s.setup,old.setup,id);
  assert.deepEqual(s.units,old.units,id);
  assert.equal(s.operation.site,old.operation.site,id);
  assert.equal(s.operation.exit,old.operation.exit,id);
 }
});

test('확장 구출·수송 네 곳만 4·5턴으로 증원을 늦추고 기한·봉쇄·증원 위치는 유지한다',()=>{
 for(const id of ['road13','road16','road22','road49'])for(const difficulty of [0,1,2]){
  const old=layout(id,{...prior,difficulty}),s=layout(id,{...current,difficulty});
  const o=s.operation;
  assert.ok(['rescue','cargo'].includes(o.kind));
  assert.equal(old.operation.bypass,undefined);
  assert.deepEqual(rounds(old),[3,4],id);
  assert.deepEqual(rounds(s),[4,5],id);
  assert.equal(o.bypass,cell(s,o.n%2?-6:6,0));
  assert.ok(objectiveTip(s).includes(o.bypass+' 다리'));
  assert.equal(s.limit,old.limit);assert.equal(s.limit,9-difficulty);
  assert.equal(o.blockade,old.operation.blockade);assert.equal(o.exposed,old.operation.exposed);
  assert.equal(o.hide,old.operation.hide);
  assert.deepEqual(o.waves,old.operation.waves.map(w=>({...w,round:w.round+1})),id);
  const compact=layout(id,{...current,front:0,difficulty});
  assert.equal(compact.operation.bypass,undefined);
  assert.deepEqual(rounds(compact),[3]);
 }
});

test('36전 방어는 다리가 열려도 입구·격파 조건 및 3·4턴 증원을 유지한다',()=>{
 for(const difficulty of [0,1,2]){
  const old=layout('road36',{...prior,difficulty}),s=layout('road36',{...current,difficulty});
  assert.equal(s.board[cell(s,6,0)],'b');
  assert.equal(s.operation.kind,'defend');
  assert.equal(s.operation.bypass,undefined);
  assert.deepEqual(rounds(s),[3,4]);
  assert.deepEqual(s.operation,old.operation);
 }
});
