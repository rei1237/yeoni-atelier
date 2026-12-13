import test from 'node:test';
import assert from 'node:assert/strict';
import {start,step,record,replay,command,canRewind} from '../src/rpg/battle.js';
import {damage,xy,cost} from '../src/rpg/board.js';
import {recipes} from '../src/data/field-meals.js';
import {run} from '../tools/lab.mjs';
import {hunt,huntNormal,center,link} from './lab-routes.mjs';
const act=(s,type,fields={})=>{
 const r=step(s,{type,...fields,revision:s.revision});
 assert.ok(r.ok,type);
 return r.state;
};
test('사냥터는 수풀 회피와 갑옷 깨기, 대화, 연계로 필살과 무관하게 끝낼 수 있다',()=>{
 for(const [lines,normal,round] of [[hunt,false,4],[huntNormal,true,5]]){
  const {s}=run(lines,613,normal,false,'hunt');
  assert.equal(s.round,round);assert.equal(s.result,'win');
  const events=s.history.flatMap(h=>h.events);
  assert.ok(events.some(e=>e.kind==='talk'&&e.id==='yun'));
  if(!normal)assert.ok(events.some(e=>e.dodge));
  if(normal)assert.ok(events.some(e=>e.kind==='link'));
  else assert.ok(events.some(e=>e.id==='yun'&&e.line&&e.rank));
  assert.deepEqual(replay(record(s),normal?()=>9999:undefined),s);
 }
});
test('회복진, 늪, 울타리와 수풀은 판정이 다르다',()=>{
 const s=start(613,null,0,'hunt'),{neo,left}=s.units;
 assert.equal(cost(s,'B5'),Infinity);assert.equal(cost(s,'D5'),3);
 assert.equal(damage(s,left,neo,'C4','C6'),0);
 assert.equal(damage(s,left,neo,'C5','C6'),4);
 assert.equal(damage(s,left,neo,'C5','D5'),5);
 Object.assign(neo,xy('C7'));neo.hp=7;
 assert.equal(act(s,'end').units.neo.hp,10);
});
test('두 명이 붙어 있을 때만 인연 보너스 적용, 중첩과 출전 후 외부 변경 방지',()=>{
 const bonds={'neo.yeoni':2,'luna.yeoni':2},s=start(613,null,0,true,{bonds});
 const {yeoni,bell}=s.units;
 assert.equal(damage(s,yeoni,bell),5);
 assert.equal(damage(s,bell,yeoni),4);
 bonds['neo.yeoni']=0;
 assert.equal(damage(s,yeoni,bell,'D5'),4);
 assert.equal(damage(s,bell,yeoni,'D4','D5'),5);
 assert.deepEqual(replay(record(s)),s);
});
test('도시락 한 개를 준비하고 사용, 이동과 보호막 만료, 되감기 시 복원',()=>{
 const data={meta:{devData:true},ledger:{rewards:{'farm:crop-1-1':{qty:4,ingredient:'bean'},'farm:auto:1':{qty:4,ingredient:'flour'}}}};
 assert.deepEqual(recipes(data),['coffee']);assert.deepEqual(recipes({...data,meta:{}}),[]);
 let s=start(613,null,0,true,{recipes:recipes(data)});
 assert.equal(step(s,{type:'pack',crop:'beet',revision:0}).ok,false);
 s=act(s,'pack',{crop:'coffee'});assert.equal(canRewind(s),false);
 const use=act(s,'eat',{id:'neo'});assert.equal(use.units.neo.move,5);assert.equal(use.units.neo.shield,2);
 assert.equal(step(use,{type:'eat',id:'luna',revision:2}).ok,false);
 const after=act(use,'end');assert.equal(after.units.neo.move,4);assert.equal(after.units.neo.shield,0);
 const back=act(act(after,'rewind'),'rewind');
 assert.equal(back.ate,false);assert.deepEqual(back.units,s.units);
 assert.deepEqual(replay(record(back)),back);
});
test('5회 되감기와 재생은 성장·위치·난수·적 행동을 복원하고 이전 입력을 거부한다',()=>{
 let s=run(center.slice(0,3)).s;
 const before=run(center.slice(0,2)).s;
 const frozen=structuredClone(s);
 for(let i=1;i<=5;i++){
  s=act(s,'rewind');assert.equal(s.rewinds,i);
  for(const k of ['units','rng','intents','objective','ledger','levels','round'])assert.deepEqual(s[k],before[k]);
  assert.equal(step(s,frozen.commandLog.at(-1)).ok,false);
  s=act(s,'turn',command(s,'luna','E6','wait'));
  assert.deepEqual(s.units,frozen.units);assert.deepEqual(s.rng,frozen.rng);
  assert.deepEqual(replay(record(s)),s);
 }
 assert.equal(step(s,{type:'rewind',revision:s.revision}).ok,false);
 assert.equal(canRewind(run(center).s),false);
 const held=run(link).s;
 assert.deepEqual(act(act(held,'link',{to:null}),'rewind').pendingLink,held.pendingLink);
 assert.equal(act(run(Array(5).fill('end')).s,'rewind').result,null);
});
