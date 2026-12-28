import test from 'node:test';
import assert from 'node:assert/strict';
import {command,expedition,preview,project,step,record,replay,start,canRewind} from '../src/rpg/battle.js';
import {fieldOrder} from '../src/rpg/episodes.js';
import {pos,xy,units} from '../src/rpg/board.js';
import {swapPlan} from '../src/rpg/stride.js';
import {radius} from '../src/rpg/techniques.js';

const prep={team:['neo','yeoni','luna'],front:1,raid:1,operation:1,growth:1,traits:1,pace:1,campaign:1,pincer:1,pressure:1,retarget:1,collection:1};
const swaps=pv=>pv.actions.filter(a=>a.action==='swap');
const change=(s,id,target,p=pos(s.units[id]))=>command(s,id,p,'swap',target);

test('52전에서 교대는 제안한 동료만 행동을 쓰며 미리보기, 재조준, 저장 재생, 되감기가 일치한다',()=>{
 for(const field of fieldOrder){
  const s=expedition(field,prep);
  const [middle,left]=s.setup;
  const pv=preview(s,'yeoni',middle);
  assert.deepEqual(swaps(pv).map(a=>a.target),['neo','luna']);
  const a=swaps(pv)[0];
  assert.equal(a.chance,null);
  const forecast=project(pv,'yeoni',a);
  const r=step(s,change(s,'yeoni','neo'));
  assert.ok(r.ok,field);
  const after=r.state;
  assert.equal(pos(after.units.yeoni),left);
  assert.equal(pos(after.units.neo),middle);
  assert.equal(pos(s.units.yeoni),middle);
  assert.equal(after.units.yeoni.acted,true);
  assert.equal(after.units.yeoni.guard,false);
  assert.equal(after.units.neo.acted,false);
  assert.equal(after.units.yeoni.activity,0);
  assert.deepEqual(after.rng,s.rng);
  assert.deepEqual(after.intents,forecast.intents);
  assert.deepEqual(after.units,forecast.units);
  assert.ok(preview(after,'neo',middle));
  assert.equal(preview(after,'yeoni',left),null);
  assert.deepEqual(swaps(preview(after,'neo',middle)).map(a=>a.target),['luna']);
  assert.deepEqual(replay(record(after)),after);
  assert.ok(canRewind(after));
  const back=step(after,{type:'rewind',revision:after.revision});
  assert.ok(back.ok);
  assert.deepEqual(back.state.units,s.units);
  assert.deepEqual(back.state.intents,s.intents);
  assert.equal(back.state.rewinds,1);
  assert.deepEqual(replay(record(back.state)),back.state);
 }
});

test('이동 뒤 교대로 수송 동료를 귀환 칸에 보내면 실제 승리와 미리보기에 모두 반영된다',()=>{
 const s=expedition('road03',prep);
 s.operation.carrier='yeoni';
 const exit=s.operation.exit;
 const pv=preview(s,'neo',exit);
 assert.ok(pv.path.length);
 const a=swaps(pv).find(a=>a.target==='yeoni');
 assert.ok(a);
 const projected=project(pv,'neo',a);
 const r=step(s,change(s,'neo','yeoni',exit));
 assert.ok(r.ok);
 assert.equal(projected.operation.safe,true);
 assert.equal(projected.intents.length,0);
 assert.equal(r.state.operation.safe,true);
 assert.equal(r.state.result,'win');
 assert.equal(pos(r.state.units.yeoni),exit);
 assert.equal(pos(r.state.units.neo),s.setup[0]);
 assert.equal(r.events.filter(e=>e.kind==='move').length,1);
 assert.equal(r.events.filter(e=>e.kind==='action'&&e.action==='swap').length,1);
 assert.equal(new Set(units(r.state).map(pos)).size,units(r.state).length);
});

test('자신, 먼 동료, 적, 행동을 쓴 동료, 쓰러진 동료 및 지난 명령은 거부한다',()=>{
 const s=expedition('garden',prep);
 const neo=s.units.neo;
 assert.equal(radius(s,neo,'swap'),1);
 Object.assign(s.units.left,xy(s.setup[4]));
 for(const target of ['neo','luna','left','missing']){
  const r=step(s,change(s,'neo',target));
  assert.equal(r.ok,false);
  assert.equal(r.state,s);
 }
 const prior=change(s,'neo','yeoni');
 const after=step(s,command(s,'yeoni',pos(s.units.yeoni),'wait')).state;
 assert.equal(step(after,prior).ok,false);
 assert.equal(step(after,change(after,'neo','yeoni')).ok,false);
 assert.equal(step(after,change(after,'yeoni','neo')).ok,false);
 s.units.yeoni.hp=0;
 assert.equal(step(s,prior).ok,false);
 const old=start();
 assert.deepEqual(swaps(preview(old,'neo',pos(old.units.neo))),[]);
});

test('교대 연출은 서로 비켜 지나가고 두 사람 모두 정확히 상대방 자리에 선다',()=>{
 const u={id:'neo',form:'neo_cat'},v={id:'yeoni',form:'yeoni_pig'};
 const from=[150,150];
 for(const to of [[150,250],[150,50],[250,150],[50,150]]){
  const plan=swapPlan(u,v,from,to);
  assert.deepEqual(plan.at(0).point,from);
  assert.deepEqual(plan.at(0).partner.point,to);
  for(let i=0;i<=60;i++){
   const {point:[x,y],partner}=plan.at(i/60);
   assert.ok(Math.hypot(x-partner.point[0],y-partner.point[1])>75);
  }
  assert.deepEqual(plan.at(1).point,to);
  assert.deepEqual(plan.at(1).partner.point,from);
 }
});
