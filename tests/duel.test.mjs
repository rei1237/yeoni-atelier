import test from 'node:test';
import assert from 'node:assert/strict';
import {impactPlan} from '../src/rpg/duel-canvas.js';
import {aimCenter,center} from '../src/rpg/paint.js';
import {growthCard} from '../src/rpg/duel.js';
import {expedition,record,step} from '../src/rpg/battle.js';
import {gain,statNames} from '../src/rpg/growth.js';

test('실제 첫 공격의 접촉 전후 동작과 남은 체력 판정을 분리한다',()=>{
 const state=expedition('garden');
 const result=step(state,{type:'turn',revision:0,id:'neo',path:['D12','D11','D10'],action:'attack',target:'left',to:null});
 assert.ok(result.ok);
 const e=result.events.find(x=>x.kind==='hit');
 const a={attacker:state.units.neo,defender:state.units.left,e,special:false,skill:'attack'};
 assert.equal(state.units.left.hp-e.amount,result.state.units.left.hp);
 const snapshot=structuredClone(a);
 assert.equal(impactPlan(a,0,false).lunge,0);
 assert.equal(impactPlan(a,1,false).lunge,1);
 assert.equal(impactPlan(a,0,true).lunge,1);
 assert.deepEqual(impactPlan(a,0,true).ally,[2,4]);
 assert.equal(impactPlan(a,1,true).lunge,0);
 assert.equal(impactPlan(a,1,true).down,false);
 assert.deepEqual(a,snapshot);
});

test('적 차례는 왼쪽 아군만 피격·회피·방어·이탈한다',()=>{
 const {units}=expedition('garden');
 const plan=e=>impactPlan({attacker:units.left,defender:units.neo,e},.36,true);
 assert.equal(plan({amount:2}).ally[0],7);
 assert.equal(plan({dodge:true}).ally[0],6);
 assert.equal(plan({amount:0}).ally[0],0);
 assert.equal(plan({amount:units.neo.hp}).ally[0],8);
 assert.equal(plan({amount:2}).enemy[0],2);
});

test('성장표는 원정 명단과 기록된 6개 수치만 읽으며 새 보상을 만들지 않는다',()=>{
 const s=expedition('mine'),u=s.units.yun,events=[];
 gain(s,u,200,events);
 const before=record(s);
 for(const e of s.levels){
  const html=growthCard(u,e);
  assert.ok(html.includes(u.name+'　Lv. '+(e.level-1)+' → '+e.level));
  assert.equal(html.includes('습득'),e.level===3);
  for(const [i,k] of statNames.entries()){
   const n=e.after[i]-e.before[i];
   assert.ok(html.includes('<dt>'+k+'</dt><dd>'+e.before[i]+(n?'<em>↑ +'+n+'</em>':'')+'</dd>'));
  }
 }
 assert.equal(s.levels.length,2);assert.deepEqual(record(s),before);
});

test('필살 프레임과 원거리 주문은 일반 공격과 구별하되 판정값을 재계산하지 않는다',()=>{
 const {units}=expedition('garden');
 const event={attacker:units.luna,defender:units.right,e:{amount:units.right.hp},skill:'attack'};
 const spell=impactPlan({...event,special:true},0,true);
 assert.equal(spell.cast,true);
 assert.deepEqual(spell.ally,[5,4]);
 assert.ok(spell.down);
 assert.deepEqual(impactPlan(event,0,true).ally,[2,4]);
 assert.deepEqual(impactPlan({...event,attacker:units.neo,skill:'cut'},0,true).ally,[3,4]);
});

test('조준 화면에 목표가 다 안 들어올 때도 가장 가까운 적 한 칸은 온전히 보인다',()=>{
 const origin='H13',targets=['H3','H10','I10'],rect={width:568,height:139};
 const [x,y]=aimCenter(origin,targets,rect,44);
 const [tx,ty]=center('H10');
 assert.ok(Math.abs(tx-x)*.44+33<=rect.width/2+1e-6);
 assert.ok(Math.abs(ty-y)*.44+33<=rect.height/2+1e-6);
 assert.deepEqual(aimCenter(origin,['H10','I10'],{width:1366,height:610},55),center(origin));
 assert.deepEqual(aimCenter(origin,[],rect,44),center(origin));
});
