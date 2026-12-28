import test from 'node:test';
import assert from 'node:assert/strict';
import {createRangePins} from '../src/rpg/range-pins.js';
import {threatZones as forecast} from '../src/rpg/tactical-tiles.js';
import {expedition,record,replay,step} from '../src/rpg/battle.js';

function board(){
 const cells={};
 for(const col of 'ABCDE')for(let row=1;row<=5;row++)cells[col+row]='.';
 const enemy=(id,x)=>({id,x,y:2,enemy:true,move:1,range:2,hp:5});
 return {board:{...cells,B1:'#',A2:'f'},boardChanges:{},units:{a:enemy('a',1),b:enemy('b',3)},
  intents:[{id:'a',route:['B2'],hits:[{p:'C2'}]},{id:'b',route:[],hits:[]}]};
}

test('고정한 적의 제자리와 예고 이동 끝 사거리는 한 번만 세며 실제 조준을 바꾸지 않는다',()=>{
 const s=board(),before=structuredClone(s),pins=createRangePins();
 pins.toggle(s,'a');
 const first=pins.overlay(s);
 assert.equal(first.cells.C2.count,1);
 assert.equal(first.cells.C1.count,1);
 assert.equal(first.cells.B1,undefined);
 assert.equal(first.cells.A2.count,1);
 assert.equal(pins.overlay(s),first);
 pins.toggle(s,'b');
 const pair=pins.overlay(s);
 assert.equal(pair.cells.C2.count,2);
 assert.equal(pair.cells.C3.count,2);
 assert.deepEqual([...forecast(s).danger],['C2']);
 assert.deepEqual(s,before);
 pins.toggle(s,'a');
 assert.equal(pins.overlay(s).cells.C2.count,1);
 pins.clear();
 assert.equal(pins.overlay(s),null);
});

test('미리보기의 격파는 취소 가능하고 실제 처치·재도전·종료 때 고정이 풀린다',()=>{
 const s=board(),pins=createRangePins();
 pins.toggle(s,'a');pins.toggle(s,'b');
 const after=structuredClone(s);after.units.a.hp=0;
 assert.equal(pins.overlay(after).cells.C2.count,1);
 assert.equal(pins.overlay(s).cells.C2.count,2);
 pins.sync(after);
 assert.equal(pins.has('a'),false);
 assert.equal(pins.has('b'),true);
 pins.sync(s,true);
 assert.equal(pins.count,0);
 pins.toggle(s,'a');pins.sync({...s,result:'win'});
 assert.equal(pins.count,0);
});

test('방해물과 숲의 원거리 회피를 반영하고 고정형 보스는 실제 파동 모양만 남긴다',()=>{
 const s=board(),pins=createRangePins();
 s.board.D2='f';s.units.a.move=0;s.units.b.range=3;
 pins.toggle(s,'a');
 assert.deepEqual(Object.keys(pins.overlay(s).cells),['C2']);
 pins.toggle(s,'b');
 assert.equal(pins.overlay(s).cells.A2,undefined);
 assert.equal(pins.overlay(s).cells.D2.count,1);
});

test('실제 원정의 턴 전환 후 범위를 다시 계산하고 전투 저장에는 고정 상태를 넣지 않는다',()=>{
 const s=expedition('garden',{front:1,raid:1,operation:1,traits:1,storyCrew:true,retarget:1});
 const pins=createRangePins(),before=record(s);
 for(const u of Object.values(s.units))pins.toggle(s,u.id);
 assert.ok(pins.count>0);
 assert.equal(pins.has('neo'),false);
 const first=pins.overlay(s);
 assert.deepEqual(record(s),before);
 const next=step(s,{type:'end',revision:s.revision}).state;
 pins.sync(next);
 assert.notEqual(pins.overlay(next),first);
 assert.deepEqual(replay(record(next)),next);
});
