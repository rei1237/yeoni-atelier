import test from 'node:test';
import assert from 'node:assert/strict';
import {expedition,replay,record} from '../src/rpg/battle.js';
import {damage,travelCost} from '../src/rpg/board.js';
import {sightings,traitText} from '../src/rpg/sighting.js';
import {checkIncidents} from '../src/rpg/operation.js';
import {xy} from '../src/rpg/board.js';
const prep={traits:1,growth:1,operation:1,raid:1};
test('기존 원정 재생을 유지하고 새 원정의 방패·짐꾼·박쥐·속공을 구분한다',()=>{
 const s=expedition('garden',prep),old=expedition('garden',{...prep,traits:undefined});
 const {hand,right,neo,left,bat}=s.units;
 assert.equal(left.move,old.units.left.move+1);
 assert.equal(damage(s,neo,hand,'A1','A3'),damage(old,neo,hand,'A1','A3')-2);
 assert.equal(damage(s,right,neo,'A1','A2'),damage(old,right,neo,'A1','A2')+2);
 assert.deepEqual(sightings(old),[]);
 assert.deepEqual(replay(record(s)).intents,s.intents);
 s.board.A1='f';
 assert.equal(travelCost(s,'A1',bat),1);assert.equal(travelCost(s,'A1',right),2);
});
test('출전한 인물만 적을 설명하고 수문과 포효 및 미공개 이름을 구분한다',()=>{
 const ids=new Set();
 for(const field of ['garden','river','hunt','eclipse','hill','road02']){
  const s=expedition(field,{...prep,front:1}),a=sightings(s);
  assert.equal(new Set(a.map(e=>e.id)).size,a.length);
  for(const {id,lines,trait} of a){
   ids.add(id);assert.ok(trait);assert.ok(lines.every(([u])=>s.units[u.id]&&!u.enemy));
   assert.doesNotMatch(JSON.stringify(lines),/서한비/);
  }
  if(field==='river'){
   const {bell,neo}=s.units,before=damage(s,neo,bell);
   s.boardChanges.gate=true;assert.equal(damage(s,neo,bell),before+2);
   assert.match(traitText(s,bell),/약화/);
  }
  if(field==='hunt')assert.equal(s.intents.find(i=>i.id==='bell').cells.length,12);
  if(field==='road02'){
   Object.assign(s.units.neo,xy(s.operation.hide));checkIncidents(s,[]);
   assert.ok(sightings(s).some(a=>a.id==='lurker'));ids.add('lurker');
   const {neo,lurker}=s.units,d=damage(s,lurker,neo);
   neo.hp=1;assert.equal(damage(s,lurker,neo),d+2);
  }
 }
 assert.equal(ids.size,10);
});
