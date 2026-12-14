import test from 'node:test';
import assert from 'node:assert/strict';
import {newCareer,progress,loadout} from '../src/rpg/career.js';
import {availableHeroes,invitations,extraHeroes,waiting} from '../src/rpg/crew.js';
import {command,expedition,preview,step,record,replay} from '../src/rpg/battle.js';
import {gain,settle} from '../src/rpg/growth.js';
import {companionInfo} from '../src/rpg/companions.js';
import {reachable} from '../src/rpg/board.js';

test('기존 v4 기록은 기본 4인을 유지하고 세 수문장의 순서를 보존한다',()=>{
 const old=newCareer();
 assert.deepEqual(availableHeroes(old),['yeoni','neo','luna','yun']);
 assert.equal(Object.hasOwn(loadout(old),'recruits'),false);
 for(const [map,actor,form] of [['river','bell','cheongtokki'],['hunt','bell','seohanbi_tiger'],['eclipse','eclipse','heukwol_fragment']]){
  const start=expedition(map,loadout(old)),boss=start.units[actor];
  assert.equal(boss.role,'boss');assert.equal(boss.form,form);
  const {state}=step(start,command(start,'neo',start.setup[1],'wait'));
  assert.deepEqual(replay(record(state)),state);
 }
});

test('각 승리 후 한 명씩 선택 영입하고 중복·잠긴 출전·강화를 차단한다',()=>{
 let career=newCareer();career.ore=30;
 for(const id of extraHeroes){
  const {after}=invitations[id],invite={type:'invite',id},team=[id,'neo','yeoni'];
  assert.equal(progress(career,invite),career);
  assert.equal(progress(career,{type:'forge',slot:0,id,level:0}),career);
  assert.throws(()=>expedition('garden',{...loadout(career),team}),/배치/);
  const state=expedition(after);
  assert.equal(progress(career,{type:'win',state}),career);
  career=progress(career,{type:'win',state:{...state,result:'win'}});
  assert.deepEqual(waiting(career),[id]);assert.ok(!availableHeroes(career).includes(id));
  career=progress(career,invite);assert.equal(progress(career,invite),career);
  career=progress(career,{type:'forge',slot:0,id,level:0});
  assert.deepEqual(career.gear[id],[1,0,0]);
 }
 assert.equal(availableHeroes(career).length,12);
 assert.deepEqual(waiting(career),[]);
 assert.equal(career.spent,16);
});

test('신규 8인의 실전 공격·기술·성장·복원·첫 승리 보상은 각각 독립적이다',()=>{
 const career=extraHeroes.reduce((p,id)=>progress({...p,wins:{...p.wins,[invitations[id].after]:1}},{type:'invite',id}),newCareer());
 for(const id of extraHeroes){
  const s=expedition('garden',{...loadout(career),team:[id,'neo','yeoni']});
  const info=companionInfo(s,id);
  assert.equal(info.u.form,id);assert.ok(info.moves.length);assert.deepEqual(info.gear.map(g=>g.name),invitations[id].gear);
  let state;
  for(const p of Object.keys(reachable(s,s.units[id]).stops)){
   const attack=preview(s,id,p).actions.find(a=>a.action==='attack');
   if(!attack)continue;
   const outcome=step(s,command(s,id,p,'attack',attack.target));
   assert.equal(outcome.ok,true);assert.ok(outcome.events.some(e=>e.kind==='hit'&&e.id===id));
   state=outcome.state;break;
  }
  assert.ok(state);assert.deepEqual(replay(record(state)),state);
  gain(state,state.units[id],200,[]);assert.equal(state.units[id].level,3);
  assert.ok(state.units[id].learnedPassives[0]);
  state.result='win';settle(state,[]);
  const profile=structuredClone(state.profile);settle(state,[]);
  assert.deepEqual(state.profile,profile);
  assert.equal(expedition('garden',s.prep,613,profile).units[id].xp,profile[id].xp);
 }
});
