import test from 'node:test';
import assert from 'node:assert/strict';
import {expedition} from '../src/rpg/battle.js';
import {dist,pos,xy} from '../src/rpg/board.js';
import {collectionNote} from '../src/rpg/collection.js';
import {plan} from '../src/rpg/intents.js';
import {sightings} from '../src/rpg/sighting.js';

const prior={front:1,operation:1,raid:1,traits:1,growth:1,pace:1,campaign:1,pincer:1,pressure:1,storyCrew:true,retarget:1};
const prep={...prior,collection:1};

// 왼쪽에는 두 동료가 붙어 있고 오른쪽은 혼자 운반한다. 신호수는 쓰러진 상황이다.
function field(raid){
 const s=expedition('road03',prep);
 for(const u of Object.values(s.units))if(u.enemy&&u.id!=='left')u.hp=0;
 for(const p in s.board)s.board[p]='.';
 for(const [id,p] of Object.entries({left:'D4',luna:'C4',neo:'B4',yeoni:'F4'}))Object.assign(s.units[id],xy(p));
 Object.assign(s.units.left,{raid,role:'rush',range:2});
 s.operation.carrier='yeoni';s.operation.site='B4';
 s.units.neo.hp=2;
 plan(s);
 return s;
}

test('수금반의 첫 조준은 운반자·외톨이·거점·체력 비율을 구분하며 닿는 대상을 놓치지 않는다',()=>{
 const runner=field('runner');
 assert.equal(runner.intents[0].goal,'F4');
 Object.assign(runner.units.yeoni,xy('R15'));plan(runner);
 assert.equal(runner.intents[0].goal,'C4');
 assert.equal(runner.intents[0].hits[0].target,'luna');
 assert.equal(field('bat').intents[0].goal,'F4');
 assert.equal(field('guard').intents[0].goal,'B4');
 const lurker=field('lurker');
 assert.equal(lurker.intents[0].goal,'B4');
 lurker.units.luna.hp=1;plan(lurker);
 assert.equal(lurker.intents[0].goal,'C4');
});

test('짐꾼은 다가서고 이동 피리병은 닿는 사거리 끝에서 조준한다',()=>{
 for(const [raid,range] of [['porter',1],['signal',2]]){
  const s=field(raid);
  Object.assign(s.units.luna,xy('P16'));
  Object.assign(s.units.neo,xy('P15'));
  plan(s);
  const [i]=s.intents;
  assert.equal(dist(i.route.at(-1)||pos(s.units.left),i.goal),range);
  assert.equal(i.hits[0].target,'yeoni');
 }
});

test('출전 표식이 있는 수금반만 지역·턴·동료별 대사를 쓰며 보스 예고와 난수는 유지한다',()=>{
 const old=expedition('garden',prior);
 assert.equal(collectionNote(old,old.units.left),null);
 for(const id of ['garden','river','hunt','eclipse']){
  const s=expedition(id,prep),before=structuredClone(s);
  const boss=id==='eclipse'?'eclipse':'bell';
  assert.deepEqual(s.intents.find(i=>i.id===boss).cells,expedition(id,prior).intents.find(i=>i.id===boss).cells);
  for(const u of Object.values(s.units)){
   const note=collectionNote(s,u);
   if(!u.enemy){assert.equal(note,null);continue}
   assert.ok(note.name&&note.line);
   assert.notEqual(note.line,collectionNote({...s,round:s.round+1},u).line);
  }
  assert.notEqual(collectionNote(s,s.units.wing0).line,collectionNote(s,s.units.wing1).line);
  assert.doesNotMatch(JSON.stringify(sightings(s)),/서한비/);
  assert.deepEqual(s,before);
 }
});
