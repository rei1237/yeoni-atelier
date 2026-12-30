import test from 'node:test';
import assert from 'node:assert/strict';
import {command,expedition,preview,project,record,replay,step} from '../src/rpg/battle.js';
import {allies,damage,pos,xy} from '../src/rpg/board.js';
import {refresh} from '../src/rpg/intents.js';
import {attackPlan} from '../src/rpg/attack-plan.js';
import {exposure} from '../src/rpg/exposure.js';
import {starterDeck} from '../src/rpg/oath-deck.js';
import {phaseInfo} from '../src/rpg/oath-phases.js';
import {fieldOrders} from '../src/rpg/field-orders.js';
import {combatForecast} from '../src/rpg/forecast.js';
import {growthPage} from '../src/rpg/duel.js';

const old={oath:2,court:1,deck:starterDeck(),front:1,operation:1,raid:1,traits:1,growth:1,pace:1,
 campaign:1,pincer:1,pressure:1,storyCrew:true,moonRank:0,retarget:1,pursuit:1,collection:1,secret:1,relay:1};
const prep={...old,counter:1};

test('전장 안 공격 방식과 반격 표시는 예상 판정만 읽고 성장 수첩은 기록별로 기술을 표시한다',()=>{
 const s=expedition('garden',prep),before=structuredClone(s);
 const plan=attackPlan(s,'neo','left');
 const {preview:pv,choice}=plan;
 const after=project(pv,'neo',choice);
 assert.ok(after.counter);
 const menu=fieldOrders(s,{id:'neo',...plan,projection:after},pv,[],[]);
 assert.ok(menu.includes('반격 '+after.counter.amount));
 assert.match(menu,/data-field-order="strike:aim"/);
 assert.match(menu,/data-field-order="confirm"/);
 const display=combatForecast('neo',choice,pv,after,()=>'');
 assert.ok(display.wings.includes('반격 <b>'+after.counter.amount));
 assert.match(display.wings,/적 턴/);
 const event={id:'neo',level:2,learned:'neo2',before:[19,10,1,9,9,5],after:[21,10,1,10,10,6]};
 const page=growthPage({...s,levels:[event,{...event,id:'luna',learned:'luna2'}]},1);
 assert.match(page,/별빛 화살/);
 assert.match(page,/data-op="growth:1" aria-pressed="true"/);
 assert.deepEqual(s,before);
});
const end=s=>step(s,{type:'end',revision:s.revision});
const hits=r=>r.events.filter(e=>e.kind==='hit');
const replies=r=>hits(r).filter(e=>e.reaction);
function place(s,id,p){
 s.board[p]='.';
 return Object.assign(s.units[id],xy(p));
}
function strike(s,id,target,kind='attack',roll=9999){
 const p=pos(s.units[id]),pv=preview(s,id,p);
 const a=pv.actions.find(a=>a.action===kind&&a.target===target);
 assert.ok(a);
 const after=project(pv,id,a);
 const r=step(s,command(s,id,p,kind,target),()=>roll);
 assert.ok(r.ok);
 return {...r,after};
}

test('새 편성의 이동 후 반격과 공격 칸별 합산 피해를 예측한다. 이전 기록과 새 기록, 되감기를 재생한다',()=>{
 for(const config of [old,prep]){
  const s=expedition('garden',config),before=structuredClone(s);
  const {preview:pv,choice,positions}=attackPlan(s,'yeoni','left','G13','aim');
  const after=project(pv,'yeoni',choice),option=positions.find(o=>o.p===pv.p);
  assert.deepEqual(s,before);
  const r=step(s,command(s,'yeoni',pv.p,'aim','left'));
  assert.ok(r.ok);
  assert.equal(replies(r).length,config.counter||0);
  assert.deepEqual(replies(r)[0],after.counter);
  assert.deepEqual(option.counter,after.counter);
  const u=after.units.yeoni;
  assert.equal(option.loss,(after.counter?.amount||0)+exposure(after,pv.p,u).loss);
  assert.equal(u.hp,r.state.units.yeoni.hp);
  assert.equal(r.state.rng.count,1);
  const next=end(r.state);
  assert.deepEqual(replay(record(next.state)),next.state);
  assert.equal(replies(next).length>0,config===prep);
  const rewind=step(next.state,{type:'rewind',revision:next.state.revision});
  assert.ok(rewind.ok);
  assert.deepEqual(rewind.state.units,r.state.units);
  assert.deepEqual(replay(record(rewind.state)),rewind.state);
 }
});

test('수풀과 언덕, 사거리 및 잔여 보호막을 적용하고 회심 격파 시에는 반격하지 않는다',()=>{
 const s=expedition('garden',prep);
 const u=place(s,'yeoni','D7'),v=place(s,'left','D4');
 s.board.D7='h';
 assert.equal(strike(s,u.id,v.id).after.counter,null);
 s.board.D4='h';
 const n=Math.ceil(damage(s,v,u)/2);
 u.shield=n+1;
 const r=strike(s,u.id,v.id);
 assert.deepEqual(r.after.counter,replies(r)[0]);
 assert.equal(r.after.counter.absorbed,n);
 assert.equal(r.after.counter.amount,0);
 assert.equal(r.state.units.yeoni.shield,1);
 place(s,'yeoni','D6');
 s.board.D6='f';
 assert.equal(strike(s,u.id,v.id).after.counter,null);
 s.board.D6='.';
 v.hp=damage(s,u,v)+1;
 const crit=strike(s,u.id,v.id,'attack',0);
 assert.ok(crit.after.counter);
 assert.equal(crit.state.units.left.hp,0);
 assert.deepEqual(replies(crit),[]);
});

test('광역 기술과 필살기는 직접 맞은 적만 응수한다. 끊기는 반격과 예고를 모두 없앤다',()=>{
 const s=expedition('garden',prep);
 place(s,'yeoni','D5').level=5;
 place(s,'left','D4');place(s,'right','E4');
 for(const kind of ['yeoni5','secret']){
  const r=strike(s,'yeoni','left',kind);
  assert.deepEqual(hits(r).map(e=>e.target),['left','right','yeoni']);
  assert.deepEqual(replies(r).map(e=>e.id),['left']);
  assert.equal(r.state.units.yeoni.hp,r.after.units.yeoni.hp);
 }
 place(s,'neo','F5');place(s,'bell','F4');
 s.intents=[{id:'bell',path:[],cells:['F5']}];
 const cut=strike(s,'neo','bell','cut');
 assert.deepEqual(replies(cut),[]);
 assert.deepEqual(cut.state.intents,[]);
});

test('반격으로 운반자가 쓰러지면 인계 지점을 되돌리고 연계 이동을 취소한다. 마지막 동료 이탈은 즉시 패배한다',()=>{
 const s=expedition('road03',prep);
 const u=place(s,'neo','D5'),v=place(s,'left','D4');
 u.hp=1;v.bound=s.round;
 Object.assign(s.operation,{carrier:u.id,safe:true,exit:'D5'});
 for(const solo of [false,true]){
  if(solo)for(const w of allies(s))if(w!==u)w.hp=0;
  const r=strike(s,u.id,v.id);
  assert.deepEqual(r.after.counter,replies(r)[0]);
  assert.equal(exposure(r.after,'D5',r.after.units.neo).lethal,true);
  for(const state of [r.after,r.state]){
   assert.equal(state.units.neo.hp,0);
   assert.equal(state.pendingLink,null);
   assert.equal(state.operation.carrier,null);
   assert.equal(state.operation.safe,false);
   assert.equal(state.operation.site,'D5');
  }
  assert.equal(r.state.result,solo?'wiped':null);
  assert.equal(r.events.some(e=>e.kind==='enemy'),false);
 }
});

function arena(){
 const s=expedition('garden',{...prep,pursuit:0});
 place(s,'left','D4');place(s,'neo','D5');place(s,'luna','E4');
 for(const u of allies(s))u.guard=true;
 s.intents=[{id:'left',path:[],cells:['D5','E4']}];
 return s;
}

test('광역 예고 피해가 모두 들어간 뒤 생존자만 한 번씩 반격한다. 첫 반격으로 쓰러진 적은 다시 맞지 않는다',()=>{
 for(const hp of [1,13]){
  const s=arena();
  s.units.left.hp=hp;
  const before=structuredClone(s.units);
  refresh(s);
  assert.deepEqual(s.units,before);
  const r=end(s),blows=hits(r);
  assert.deepEqual(blows.slice(0,2).map(e=>e.target),['neo','luna']);
  assert.deepEqual(replies(r).map(e=>e.id),hp===1?['neo']:['neo','luna']);
  assert.deepEqual(replies(r),s.intents[0].hits.map(h=>h.counter).filter(Boolean));
  assert.equal(r.state.units.neo.activity,hp===1?14:4);
  assert.equal(r.state.rng.count,0);
 }
 const s=arena();s.units.neo.hp=1;
 assert.deepEqual(replies(end(s)).map(e=>e.id),['luna']);
});

test('반격 격파 시 뒤따르는 적의 이동과 증원 차단, 남은 적이 없을 때의 승리 및 성장 정산을 적용한다',()=>{
 const s=arena();
 s.units.left.hp=1;
 s.operation.waves[0].source='left';
 place(s,'right','C4');
 s.intents.push({id:'right',path:['D4'],cells:['D5']});
 refresh(s);
 assert.deepEqual(s.intents[1].route,['D4']);
 const r=end(s);
 assert.equal(pos(r.state.units.right),'D4');
 assert.equal(r.state.operation.waves[0].status,'stopped');
 assert.deepEqual(replies(r),s.intents.flatMap(i=>i.hits.map(h=>h.counter).filter(Boolean)));
 for(const u of Object.values(s.units))if(u.enemy&&u.id!=='left')u.hp=0;
 s.units.neo.xp=95;
 const win=end(s);
 assert.equal(win.state.result,'win');
 assert.equal(win.state.profile.neo.level,2);
 assert.equal(win.state.units.neo.activity,14);
 assert.equal(win.events.filter(e=>e.kind==='result').length,1);
});

test('보스 특수기의 추적 범위는 반격에 쓰지 않고 아군의 반격으로 결계 경계를 넘을 수 없다',()=>{
 const s=expedition('eclipse',prep);
 const boss=place(s,'eclipse','D4'),u=place(s,'yeoni','D6');
 boss.hp=phaseInfo(s,boss).threshold;
 assert.equal(phaseInfo(s,boss).range,64);
 assert.equal(strike(s,u.id,boss.id).after.counter,null);
 boss.hp=phaseInfo(s,boss).threshold+2;
 u.atk=99;u.guard=true;
 s.intents=[{id:boss.id,path:[],cells:['D6'],phase:2}];
 refresh(s);
 const r=end(s);
 assert.equal(replies(r)[0].amount,1);
 assert.deepEqual(replies(r)[0],s.intents[0].hits[0].counter);
 assert.equal(r.state.units.eclipse.hp,phaseInfo(s,boss).threshold+1);
});
