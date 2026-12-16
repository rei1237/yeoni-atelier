import test from 'node:test';
import assert from 'node:assert/strict';
import {expedition,preview,project,step,record,replay,command} from '../src/rpg/battle.js';
import {gain,settle} from '../src/rpg/growth.js';
import {nextWaves} from '../src/rpg/operation.js';
import {pos,xy,units,dist,reach} from '../src/rpg/board.js';
import {skillsFor,skillRange,effectCells,threatZones} from '../src/rpg/techniques.js';
import {reaction} from '../src/rpg/motion.js';
import {openingLines} from '../src/rpg/field-story.js';
import {fieldOrder} from '../src/rpg/episodes.js';

const prep={growth:1,operation:1,raid:1};
function trained(){
 const s=expedition('garden',prep),events=[];
 gain(s,s.units.neo,400,events);
 assert.deepEqual(events.filter(e=>e.learned).map(e=>e.learned),skillsFor(s.units.neo));
 s.result='win';settle(s,[]);
 return expedition('garden',prep,613,s.profile);
}
test('선이동은 출발 위치와 난수를 보존하고 확정한 기술 명령은 한 번만 재생한다',()=>{
 const basic=expedition('garden',prep);
 const cmd=command(basic,'neo','D10','neo2','left');
 assert.equal(step(basic,cmd).ok,false);
 const s=trained(),original=structuredClone(s),pv=preview(s,'neo','D10');
 assert.equal(pos(pv.state.units.neo),'D10');
 assert.equal(preview(s,'neo','A1'),null);
 const a=pv.actions.find(v=>v.action==='neo2');
 assert.equal(a.chance.amount[0],pv.actions.find(v=>v.action==='attack').chance.amount[0]+2);
 project(pv,'neo',a);
 assert.deepEqual(s,original);
 const r=step(s,cmd);
 assert.ok(r.ok);
 assert.equal(r.events.filter(e=>e.kind==='move').length,1);
 assert.equal(r.state.rng.count,1);
 assert.equal(r.state.units.neo.skillRest,2);
 assert.equal(step(r.state,cmd).ok,false);
 assert.equal(preview(r.state,'neo','D10'),null);
 assert.deepEqual(replay(record(r.state)),r.state);
});
test('5레벨 십자 효과는 인접 적만 때리고 마지막 두 적이 쓰러진 뒤 승리한다',()=>{
 const s=trained(),{left,right}=s.units;
 for(const v of units(s))if(v.enemy&&v!==left&&v!==right)v.hp=0;
 Object.assign(right,xy('C9'));left.hp=right.hp=1;
 const pv=preview(s,'neo','D10'),a=pv.actions.find(a=>a.action==='neo5');
 const cells=effectCells(s,a.action,'D9');
 assert.equal(cells.length,5);assert.ok(cells.includes('C9')&&!cells.includes('C8'));
 const forecast=project(pv,'neo',a);
 assert.equal(forecast.units.right.hp,0);
 const r=step(s,command(s,'neo','D10','neo5','left'));
 assert.equal(r.state.result,'win');
 assert.deepEqual(r.events.filter(e=>e.kind==='hit').map(e=>e.target),['left','right']);
 assert.equal(r.events.at(-1).kind,'result');
 assert.equal(r.state.rng.count,1);
});
test('고지 사거리, 원거리 수풀 회피, 이동 후 위협과 고정 파동을 구분한다',()=>{
 const s=expedition('garden',prep),{yeoni,left,bell}=s.units;
 s.board[pos(yeoni)]='h';s.board.F10='f';
 assert.equal(reach(s,yeoni),3);
 assert.ok(skillRange(s,yeoni,'attack').F9);
 assert.ok(!skillRange(s,yeoni,'attack').F10);
 assert.ok(skillRange(s,yeoni,'bind').F10);
 const {now,later}=threatZones(s,left),i=s.intents.find(i=>i.id==='left');
 assert.ok(Object.keys(later).length);
 for(const p of Object.keys(later)){
  assert.ok(!now[p]);assert.ok(dist(i.route.at(-1),p)<=reach(s,left,i.route.at(-1)));
 }
 assert.deepEqual(Object.keys(threatZones(s,bell).now),s.intents.find(i=>i.id==='bell').hits.map(h=>h.p));
 assert.deepEqual(threatZones(preview(s,'neo','D10').state,left).later,{});
});
test('기존 전투와 새 전투의 수치를 분리하고 52개 임무의 적과 증원에 동일한 성장표를 적용한다',()=>{
 let previous=0;
 for(const id of fieldOrder){
  const old=expedition(id,{operation:1,raid:1}),s=expedition(id,prep);
  assert.equal(old.units.left.level,undefined);
  const level=s.units.left.level;
  assert.ok(level>=previous);
  assert.equal(s.units.left.atk-old.units.left.atk,(level-1)/2);
  assert.ok(openingLines(id,{wins:{}},null,null,s).length>=2);
  previous=level;s.round=3;nextWaves(s,[]);
  assert.equal(s.units.relief3.level,level);
 }
 assert.equal(previous,17);
});
test('반동 뒤 제자리 복귀 또는 착지 자세 유지 후 퇴장',()=>{
 assert.equal(reaction(0,false).shift,0);assert.ok(reaction(.3,false).shift>.1);
 assert.equal(reaction(1,false).shift,0);
 assert.equal(reaction(.8,true).pose,1);assert.equal(reaction(.8,true).alpha,1);
 assert.equal(reaction(1,true).alpha,0);
});
