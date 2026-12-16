import test from 'node:test';
import assert from 'node:assert/strict';
import {newCareer,progress,loadout} from '../src/rpg/career.js';
import {availableHeroes,invitations,extraHeroes} from '../src/rpg/crew.js';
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

const sync=(career,roster)=>progress(career,{type:'story',cafe:{meta:{devData:true},day:1,roster}});
const everyone=Object.fromEntries(['yun',...extraHeroes].map(id=>[id,{usableFrom:1}]));
test('새 명단은 이야기 영입만 반영하고 기존 동료와 장비를 보존한다',()=>{
 let p=sync({...newCareer(),storyCrew:true,wins:{road06:1,hunt:1}},{moka:{usableFrom:2}});
 assert.deepEqual(availableHeroes(p),['yeoni','neo','luna','luna_sis']);
 assert.equal(progress(p,{type:'invite',id:'moka'}),p);
 assert.throws(()=>expedition('garden',{...loadout(p),team:['neo','luna','yun']}),/배치/);
 assert.ok(expedition('hunt',loadout(p)).units.yeoni);
 p=sync(p,everyone);assert.equal(availableHeroes(p).length,12);
 p.gear.moka[1]=3;
 assert.deepEqual(sync(p,{}),p);
 assert.deepEqual(sync(p,everyone),p);
 assert.equal(progress(p,{type:'sync',cafe:{meta:{devData:false}}}),p);
});

test('신규 8인의 실전 공격·기술·성장·복원·첫 승리 보상은 각각 독립적이다',()=>{
 const career=sync(newCareer(),everyone);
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
