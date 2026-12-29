import test from 'node:test';
import assert from 'node:assert/strict';
import {wardHint} from '../src/rpg/oath-phases.js';
import {briefing,guide,marker} from '../src/rpg/field-guide.js';

// 적 상세·전장 안내·작전 수첩이 읽는 표시용 상태만 준비한다.
function scenario(field='eclipse'){
 const id=field==='eclipse'?'eclipse':'bell';
 const boss={id,enemy:true,maxHp:91,hp:91};
 const s={field,round:4,limit:8,prep:{deck:{version:1}},units:{[id]:boss},
  oath:{target:id,round:0},boardChanges:{gate:false},
  operation:{kind:'boss',waves:[],site:'J7',unsealed:false}};
 return {s,boss};
}

test('마지막 서약을 소진한 채 결계에 걸렸다면 없는 다음 턴을 안내하지 않는다',()=>{
 const {s,boss}=scenario();
 s.round=s.oath.round=s.limit;
 boss.hp=1;
 assert.match(wardHint(s,boss),/마지막 턴/);
 assert.doesNotMatch(wardHint(s,boss),/다음 턴/);
});

test('적 상세는 피해를 더 줄 수 없는 경계에서만 서약과 다음 대응 시점을 알린다',()=>{
 for(const field of ['river','hunt','eclipse']){
  for(const [phase,hp] of [[1,61],[2,31]]){
   const {s,boss}=scenario(field);
   boss.hp=hp+1;
   assert.equal(wardHint(s,boss),'');
   boss.hp=hp;
   assert.match(wardHint(s,boss),/^월정서약.*예고/);
   s.oath.round=s.round;
   assert.match(wardHint(s,boss),/^다음 턴 .*월정서약/);
   Object.assign(s.oath,{broken:s.round,brokenPhase:phase});
   assert.equal(wardHint(s,boss),'');
   boss.hp=hp-1;
   assert.equal(wardHint(s,boss),'');
   if(phase===1){
    boss.hp=31;
    assert.match(wardHint(s,boss),/^다음 턴/);
   }
  }
 }
});

test('HP 1에서는 수문·봉인을 먼저 안내하고 조건을 갖추면 경고를 지운다',()=>{
 for(const field of ['river','hunt','eclipse']){
  const {s,boss}=scenario(field);
  boss.hp=1;
  if(field==='river')assert.match(wardHint(s,boss),/수문/);
  if(field==='eclipse')assert.match(wardHint(s,boss),/봉인/);
  s.boardChanges.gate=true;
  s.operation.unsealed=true;
  assert.match(wardHint(s,boss),/월정서약/);
  Object.assign(s.oath,{round:s.round,broken:s.round,brokenPhase:3});
  assert.equal(wardHint(s,boss),'');
  s.boardChanges.gate=false;
  s.operation.unsealed=false;
  if(field==='river')assert.match(wardHint(s,boss),/수문/);
  if(field==='eclipse')assert.match(wardHint(s,boss),/봉인/);
  if(field==='hunt')assert.equal(wardHint(s,boss),'');
 }
});

test('일반 적, 부대장, 쓰러진 보스와 덱이 없는 구형 전장에 결계 경고가 없다',()=>{
 const {s,boss}=scenario();
 boss.hp=61;
 for(const v of [{...boss,id:'foe'},{...boss,id:'bat',commander:'bat'},{...boss,hp:0}]){
  assert.equal(wardHint(s,v),'');
 }
 assert.equal(wardHint({...s,prep:{}},boss),'');
 assert.equal(wardHint({...s,oath:null},boss),'');
});

test('흑월의 전장 안내와 작전 수첩이 단계 전환을 함께 표시하고 해제된 봉인 표지를 지운다',()=>{
 const {s,boss}=scenario();
 const site=s.operation.site;
 assert.equal(marker(s,site)[0],'봉인');
 for(const [hp,label,rule] of [
  [91,'1단계 · 보름 거울',/십자 세 칸/],
  [60,'2단계 · 그믐 분광',/인접 칸 추적/],
  [30,'3단계 · 개기월식',/인접 칸.*홀수 턴 십자.*짝수 턴 대각선/]
 ]){
  boss.hp=hp;
  assert.ok(guide(s).includes(label));
  assert.ok(briefing(s).includes(label));
  assert.match(briefing(s),rule);
 }
 s.operation.unsealed=true;
 assert.equal(marker(s,site),undefined);
 assert.match(briefing(s),/봉인 해제 완료/);
});
