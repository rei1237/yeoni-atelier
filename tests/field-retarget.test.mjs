import test from 'node:test';
import assert from 'node:assert/strict';
import {command,expedition,preview,record,replay,step} from '../src/rpg/battle.js';
import {allies,pos,xy} from '../src/rpg/board.js';
import {fieldOrder} from '../src/rpg/episodes.js';
import {refresh} from '../src/rpg/intents.js';
import {exposure} from '../src/rpg/exposure.js';

const prior={front:1,operation:1,raid:1,traits:1,growth:1,pace:1,campaign:1,pincer:1,pressure:1,storyCrew:true,moonRank:0};
const current={...prior,retarget:1};
const end=s=>step(s,{type:'end',revision:s.revision});
const blows=r=>r.events.filter(e=>e.kind==='hit'||e.kind==='miss');

test('첫 턴에 영냥이가 이동한 여섯 전장의 실제 공격과 명령 재생을 이전 규칙과 비교한다',()=>{
 for(const [n,from,to,id] of [
  [1,'H14','G14','left'],[2,'H14','H13','right'],[3,'H14','H13','left'],
  [13,'I15','J13','bat'],[25,'J16','I15','left'],[47,'K17','J17','bat']
 ]){
  for(const prep of [prior,current,{...current,collection:1}]){
   const s=expedition(fieldOrder[n-1],prep),before=structuredClone(s);
   assert.equal(pos(s.units.neo),from);
   const pv=preview(s,'neo',to);
   assert.deepEqual(s,before);
   const wait=step(s,command(s,'neo',to,'wait'));
   assert.ok(wait.ok);
   const result=end(wait.state);
   const hit=blows(result).find(e=>e.id===id&&e.target==='neo');
   if(prep.retarget===1){
    for(const state of [pv.state,wait.state]){
     const i=state.intents.find(i=>i.id===id);
     assert.equal(i.retargeted,true);
     assert.deepEqual(i.hits.map(h=>h.p),[to]);
     assert.ok(i.fallbackCells.includes(to));
    }
    assert.equal(hit.retargeted,true);
    assert.equal(hit.p,to);
    assert.equal(hit.amount,wait.state.intents.find(i=>i.id===id).hits[0].loss);
   }else{
    assert.equal(hit,undefined);
    assert.ok(wait.state.intents.every(i=>!('fallbackCells' in i)));
   }
   assert.deepEqual(replay(record(result.state)),result.state);
  }
 }
});

function lineup(){
 const s=expedition('garden',current);
 for(const [id,p] of Object.entries({left:'D4',right:'F5',neo:'D5',luna:'E4',yeoni:'F4'})){
  Object.assign(s.units[id],xy(p));s.board[p]='.';
 }
 for(const u of allies(s))u.guard=true;
 s.intents=[{id:'left',path:[],cells:['C4']}];
 return s;
}

test('예고에 동료가 남으면 범위만 공격하고, 모두 비면 거리·체력비·ID에 따라 한 명만 고른다',()=>{
 const s=lineup(),i=s.intents[0];
 i.cells=['D5','E4','C4'];
 refresh(s);
 assert.equal(i.retargeted,false);
 assert.deepEqual(i.hits.map(h=>h.target),['neo','luna']);
 assert.deepEqual(blows(end(s)).map(e=>e.target),['neo','luna']);
 i.cells=['C4'];
 s.units.yeoni.hp=3;
 refresh(s);
 assert.deepEqual(i.hits.map(h=>h.target),['luna']);
 s.units.left.role='flank';
 refresh(s);
 assert.deepEqual(i.hits.map(h=>h.target),['yeoni']);
 assert.deepEqual(blows(end(s)).map(e=>e.target),['yeoni']);
});

test('첫 타격의 이탈과 대기 방어·보호막을 반영해 다음 적을 예측하고 같은 피해를 준다',()=>{
 const s=lineup();
 s.units.neo.hp=1;
 s.units.yeoni.shield=1;
 s.intents=['left','right'].map(id=>({id,path:[],cells:['D5']}));
 refresh(s);
 const [first,second]=s.intents;
 assert.equal(first.hits[0].loss,1);
 assert.equal(second.retargeted,true);
 assert.equal(second.hits[0].target,'yeoni');
 const forecast=exposure(s,'F4',s.units.yeoni);
 const r=end(s),[a,b]=blows(r);
 assert.equal(a.target,'neo');assert.equal(a.amount,1);
 assert.equal(b.target,'yeoni');assert.equal(b.absorbed,1);assert.equal(b.guarded,2);
 assert.equal(b.amount,forecast.loss);
 assert.equal(r.state.units.yeoni.hp,forecast.remaining);
 assert.equal(s.units.yeoni.shield,1);
});

test('보호막으로 피해를 막아도 원래 대상이 유효하며 수풀 회피는 실제 동료에게만 남긴다',()=>{
 const s=lineup(),i=s.intents[0];
 i.cells=['D5'];
 s.units.neo.shield=20;
 refresh(s);
 assert.equal(i.retargeted,false);
 assert.equal(i.hits[0].loss,0);
 const [blocked]=blows(end(s));
 assert.equal(blocked.amount,0);
 assert.ok(blocked.absorbed>0);
 s.board.F4='f';i.cells=['F4'];
 refresh(s);
 assert.equal(i.retargeted,true);
 assert.deepEqual(blows(end(s)).map(e=>e.target),['luna']);
 s.units.luna.hp=s.units.neo.hp=0;
 refresh(s);
 assert.deepEqual(i.hits,[]);
 assert.deepEqual(blows(end(s)).map(e=>[e.kind,e.target]),[['miss','yeoni']]);
 i.cells=['C4'];
 assert.deepEqual(blows(end(s)),[]);
});

test('속박·경로 차단 뒤 실제 도착점에서 재탐색하며 취소된 예고는 복구하지 않는다',()=>{
 const s=lineup(),i=s.intents[0];
 Object.assign(s.units.left,xy('B4'));
 i.path=['C4','D4'];i.cells=[];
 s.units.left.bound=s.round;
 refresh(s);
 assert.deepEqual(i.route,[]);
 assert.deepEqual(i.hits,[]);
 s.units.left.bound=0;
 Object.assign(s.units.neo,xy('C4'));s.board.C4='.';
 refresh(s);
 assert.deepEqual(i.route,[]);
 assert.deepEqual(i.hits.map(h=>h.target),['neo']);
 assert.deepEqual(blows(end(s)).map(e=>e.target),['neo']);
 s.intents=[];
 assert.deepEqual(blows(end(s)),[]);
});

test('종지기와 흑월은 빈 예고 밖에 동료가 있어도 원래 파동만 유지한다',()=>{
 for(const [field,id] of [['garden','bell'],['eclipse','eclipse']]){
  const s=expedition(field,current),i={id,path:[],cells:['D4']};
  Object.assign(s.units[id],xy('D5'));
  Object.assign(s.units.neo,xy('D6'));
  s.intents=[i];
  refresh(s);
  assert.deepEqual(i.cells,['D4']);
  assert.deepEqual(i.fallbackCells,[]);
  assert.equal(i.retargeted,false);
  assert.deepEqual(blows(end(s)),[]);
 }
});
