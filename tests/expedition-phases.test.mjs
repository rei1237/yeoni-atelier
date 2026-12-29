import test from 'node:test';
import assert from 'node:assert/strict';
import {expedition,step,replay,record,preview,project} from '../src/rpg/battle.js';
import {allies,pos,coord,xy,damage} from '../src/rpg/board.js';
import {actions,perform} from '../src/rpg/actions.js';
import {attackStyle} from '../src/rpg/raiders.js';
import {secretActions} from '../src/rpg/secret-art.js';
import {threatZones} from '../src/rpg/techniques.js';
import {plan,refresh,targets,strike} from '../src/rpg/intents.js';
import {starterDeck} from '../src/rpg/oath-deck.js';
import {dealOath,readChain} from '../src/rpg/oath.js';
import {response} from '../src/rpg/oath-patterns.js';
import {phaseInfo,limitHit} from '../src/rpg/oath-phases.js';

const prep={oath:2,court:1,operation:1,raid:1,growth:1,traits:1,pace:1,campaign:1,secret:1,front:1,retarget:1};
const field=id=>expedition(id,{...prep,deck:starterDeck()});
const bosses=['river','hunt','eclipse'];
const picks=[0,1,2,3,4];
// 전투 진행 없이 같은 손패에서 가능한 연계만 비교한다.
const orders=picks.flatMap(i=>picks.flatMap(j=>picks.map(k=>[i,j,k]))).filter(order=>new Set(order).size===3);
function answers({hand,pattern}){
 return orders.filter(order=>response(pattern,order.map(i=>hand[i])));
}
function arena(id){
 const s=field(id),boss=s.units[s.oath.target];
 for(const u of Object.values(s.units))if(u.enemy&&u!==boss)u.hp=0;
 const point=(x,y=0)=>coord(boss.x+x,boss.y+y);
 for(const p of Object.keys(s.board))s.board[p]='.';
 allies(s).forEach((u,i)=>Object.assign(u,xy(point(i+1))));
 plan(s);
 return {s,boss,point};
}

test('덱을 편성한 출전만 단계가 생기며 이전 전투와 새 전투 모두 서약 명령을 재현한다',()=>{
 for(const s of [expedition('river',prep),field('river')]){
  const b=s.units.bell;
  if(!s.prep.deck){
   assert.equal(phaseInfo(s,b),null);
   assert.equal(limitHit(s,b,999),999);
   assert.equal(s.intents.find(i=>i.id===b.id).phase,undefined);
  }else assert.equal(phaseInfo(s,b).number,1);
  const {ok,state}=step(s,{type:'oath',revision:0,picks:[0,1,2]});
  assert.ok(ok);
  assert.deepEqual(replay(record(state)),state);
 }
});

test('세 수문장은 구간마다 답이 달라지고 혼자 남아도 간파를 피할 연계가 있다',()=>{
 for(const id of bosses)for(const solo of [false,true]){
  const {s,boss}=arena(id);
  if(solo)for(const u of allies(s).slice(1))u.hp=0;
  const rules=new Set();
  for(const number of [1,2,3]){
   const p=phaseInfo(s,boss);
   assert.equal(p.number,number);
   assert.equal(p.total,3);
   assert.equal(p.locked,true);
   assert.equal(p.threshold,Math.floor(boss.maxHp*(3-number)/3));
   assert.equal(!!p.next,number!==3);
   assert.equal(limitHit(s,boss,999),boss.hp-p.threshold-1);
   const deal=dealOath(s),options=answers(deal);
   rules.add(deal.pattern.rule);
   assert.ok(options.length>=2);
   const a=readChain(s,options[0]);
   s.oath.echo=a.echo;s.oath.round=s.round-1;
   assert.equal(readChain(s,options[0]).predicted,true);
   assert.ok(options.some(o=>readChain(s,o).countered));
   delete s.oath.echo;
   boss.hp=p.threshold;
  }
  assert.equal(rules.size,3);
 }
});

test('서약으로 문턱을 넘으면 다음 결계가 바로 복구되고 예고와 실제 피해가 함께 바뀐다',()=>{
 const {s,boss,point}=arena('river');
 const phase=phaseInfo(s,boss);
 boss.hp=phase.threshold+1;
 assert.equal(damage(s,s.units.neo,boss),0);
 assert.deepEqual(s.intents[0].hits.map(h=>h.p),[point(1)]);
 const deal=dealOath(s),success=answers(deal)[0];
 const miss=orders.find(o=>!response(deal.pattern,o.map(i=>deal.hand[i])));
 assert.equal(readChain(s,miss).amount,0);
 const preview=readChain(s,success);
 assert.equal(preview.after,phase.threshold);
 const {ok,state:t}=step(s,{type:'oath',revision:0,picks:success});
 assert.ok(ok);
 assert.equal(t.units.bell.hp,preview.after);
 assert.equal(t.oath.brokenPhase,1);
 assert.equal(phaseInfo(t,t.units.bell).locked,true);
 const [i]=t.intents;
 assert.equal(i.phase,2);
 assert.ok(!i.cells.includes(point(1))&&i.cells.includes(point(2))&&i.cells.includes(point(3)));
 assert.ok(threatZones(t,t.units.bell).now[point(0,3)]);
 const hit=targets(t,t.units.bell,i).map(v=>strike(t,t.units.bell,v));
 assert.deepEqual(hit,i.hits);
 t.intents=[];t.units.bell.hp=phaseInfo(t,t.units.bell).threshold;
 refresh(t);
 assert.deepEqual(t.intents,[]);
});

test('추적 공격은 예고 자리에 남고 호랑이와 흑월의 막판 안전 칸은 다르다',()=>{
 for(const id of ['hunt','eclipse']){
  const {s,boss,point}=arena(id);
  boss.hp=phaseInfo(s,boss).threshold;refresh(s);
  const cells=s.intents[0].cells.slice();
  assert.ok(cells.includes(point(3,1)));
  assert.equal(cells.includes(point(1)),id==='eclipse');
  const u=allies(s)[2];
  Object.assign(u,xy(point(0,5)));
  refresh(s);
  assert.deepEqual(s.intents[0].cells,cells);
  assert.ok(!s.intents[0].hits.some(h=>h.target===u.id));
  boss.hp=phaseInfo(s,boss).threshold;refresh(s);
  assert.equal(s.intents[0].cells.includes(point(2)),id==='eclipse');
  assert.ok(s.intents[0].cells.includes(point(3)));
  if(id==='eclipse'){
   assert.equal(dealOath(s).pattern.twin,0);
   s.round=2;plan(s);
   assert.equal(dealOath(s).pattern.twin,1);
   assert.ok(s.intents[0].cells.includes(point(2,-2)));
   assert.ok(!s.intents[0].cells.includes(point(3)));
  }
 }
});

test('결계 앞에서는 빈 타격을 막고 끊기는 피해 없이 공격 예고만 지운다',()=>{
 const {s,boss}=arena('river');
 boss.hp=phaseInfo(s,boss).threshold+1;
 const moves=actions(s,s.units.neo).filter(a=>a.target===boss.id);
 assert.ok(!moves.some(a=>a.action==='attack'||a.action==='secret'));
 assert.deepEqual(moves.find(a=>a.action==='cut').chance.amount,[0,0]);
 const r=step(s,{type:'turn',id:'neo',revision:0,path:[],action:'cut',target:boss.id});
 assert.ok(r.ok);
 assert.equal(r.state.units.bell.hp,boss.hp);
 assert.ok(!r.state.intents.some(i=>i.id===boss.id));
 assert.ok(dealOath(r.state));
});

test('마지막 동료의 타격으로 전환할 때도 예상한 적 차례와 실제 차례의 대상과 피해가 같다',()=>{
 const {s,boss,point}=arena('river');
 const u=s.units.neo;
 u.atk=50;
 for(const ally of allies(s))if(ally!==u)ally.acted=true;
 s.board[point(3)]='f';
 boss.hp=phaseInfo(s,boss).threshold+1;
 Object.assign(s.oath,{round:s.round,broken:s.round,brokenPhase:1});
 const pv=preview(s,u.id,pos(u));
 const attack=pv.actions.find(a=>a.action==='attack'&&a.target===boss.id);
 const projected=project(pv,u.id,attack).intents[0];
 assert.equal(projected.phase,2);
 assert.ok(!projected.cells.includes(point(3)));
 const r=step(s,{type:'turn',id:u.id,revision:0,path:[],action:'attack',target:boss.id},()=>9999);
 assert.ok(r.ok);
 assert.equal(r.state.round,2);
 const actual=r.events.filter(e=>e.kind==='hit'&&e.id===boss.id);
 assert.deepEqual(actual.map(e=>[e.target,e.amount]),projected.hits.map(h=>[h.target,h.loss]));
 assert.equal(actual.length,1);
});

test('필살기·약점·회심·주변 피해가 결계를 건너뛰지 못하고 수문과 봉인도 유지된다',()=>{
 const {s,boss,point}=arena('river');
 const u=s.units.neo,y=s.units.yeoni;
 u.atk=y.atk=500;
 const p=phaseInfo(s,boss);
 boss.hp=p.threshold+3;
 const a=actions(s,u).find(a=>a.action==='attack'&&a.target===boss.id);
 assert.deepEqual(a.chance.amount,[2,2]);
 assert.deepEqual(attackStyle(a,boss,'smash').chance.amount,[2,2]);
 const sec=secretActions(s,u).find(a=>a.target===boss.id);
 assert.equal(sec.secret.hits[0].amount,2);
 assert.deepEqual(sec.chance.amount,[2,2]);
 const v=s.units.left;
 Object.assign(v,xy(point(0,1)),{hp:v.maxHp});
 Object.assign(y,xy(point(1,1)),{level:5});
 const splash=secretActions(s,y).find(a=>a.target===v.id);
 assert.equal(splash.secret.hits.find(h=>h.id===boss.id).amount,2);
 const area=actions(s,y).find(a=>a.action==='yeoni5'&&a.target===v.id);
 perform(s,y,area,[],null,()=>9999);
 assert.equal(boss.hp,p.threshold+1);
 assert.ok(!secretActions(s,u).some(a=>a.target===boss.id));
 for(const id of bosses){
  const {s,boss}=arena(id);
  Object.assign(s.oath,{broken:s.round,brokenPhase:1});
  assert.equal(boss.hp-limitHit(s,boss,999),phaseInfo(s,boss).threshold);
  boss.hp=1;s.oath.brokenPhase=3;
  assert.equal(limitHit(s,boss,999),Number(id==='hunt'));
  s.boardChanges.gate=s.operation.unsealed=true;
  assert.equal(limitHit(s,boss,999),1);
  s.round++;
  assert.equal(limitHit(s,boss,999),0);
 }
});

test('다섯 부대장은 절반 이하에서 대응 조건과 전장 효과가 바뀌고 카드만으로 쓰러지지 않는다',()=>{
 const ranks=new Set();
 for(const id of ['garden','road02','road03']){
  const s=field(id);
  for(const target of s.oath.targets){
   const u=s.units[target],first=phaseInfo(s,u),before=dealOath(s,target);
   ranks.add(u.commander);
   assert.equal(first.total,2);
   assert.equal(first.threshold,Math.floor(u.maxHp/2));
   u.hp=first.threshold;
   refresh(s);
   const second=phaseInfo(s,u),after=dealOath(s,target);
   assert.equal(second.number,2);
   assert.notEqual(second.rule,first.rule);
   assert.notEqual(after.pattern.rule,before.pattern.rule);
   if(u.commander==='bell')assert.equal(s.intents.find(i=>i.id===target).phase,2);
   const [answer]=answers(after);
   assert.ok(readChain(s,answer,target).countered);
   u.hp=1;
   assert.equal(readChain(s,answer,target).after,1);
  }
 }
 assert.deepEqual([...ranks].sort(),['bat','bell','guard','porter','rush']);
});
