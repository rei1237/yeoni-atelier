import test from 'node:test';
import assert from 'node:assert/strict';
import {starCard,starResult,starBook} from '../src/rpg/stars.js';
import {newCareer,progress} from '../src/rpg/career.js';
import {expedition} from '../src/rpg/battle.js';
import {fieldOrder} from '../src/rpg/episodes.js';

const won=(id,difficulty=0,round=5)=>({...expedition(id,{operation:1,raid:1,front:1,difficulty}),result:'win',round});
const finish=(career,state)=>progress(career,{type:'win',state});
const objective=s=>starResult(s).goals[1].done;

test('지난 승리와 난이도는 보존하되 확인할 수 없는 목표나 최단 턴은 소급하지 않는다',()=>{
 const career=newCareer(),empty=starBook(career);
 assert.equal(empty.count,0);
 assert.equal(empty.next,null);
 assert.deepEqual(empty.regions.map(r=>r.total),[36,36,42,42]);
 career.wins={garden:1,road38:2,road39:2,eclipse:3};
 assert.deepEqual(starCard(career,'road38').goals.map(g=>g.done),[true,false,true]);
 assert.equal(starCard(career,'road39').count,1);
 assert.equal(starCard(career,'eclipse').count,2);
 assert.equal(starCard(career,'garden').best,null);
 const book=starBook(career);
 assert.equal(book.count,6);
 assert.equal(book.next,'garden');
 assert.equal(book.regions[3].next,'road39');
 assert.equal(career.stars,undefined);
});

test('전멸로 끝난 수송과 직접 귀환을 구별하고 다른 회차의 별과 최단 턴을 유지한다',()=>{
 const start=newCareer(),hard=won('road03',1,4);
 const first=finish(start,hard);
 assert.deepEqual(starResult(hard).goals.map(g=>g.done),[true,false,true]);
 assert.equal(starBook(first).next,'road03');
 const again=won('road03',0,8);
 again.operation.safe=true;
 assert.equal(starResult(again).count,2);
 const final=finish(first,again);
 assert.equal(starCard(final,'road03').best,4);
 assert.equal(starBook(final).complete,1);
 assert.equal(starBook(final).count,3);
 assert.equal(starBook(final).next,null);
 assert.equal(final.wins.road03,2);
 assert.equal(starCard(first,'road03').count,2);
 assert.deepEqual(start,newCareer());
 assert.deepEqual(finish(final,hard),final);
 assert.equal(final.ore,start.ore);
 const lost={...again,result:'wiped',round:1};
 assert.equal(starResult(lost).count,0);
 assert.equal(finish(final,lost),final);
});

test('확장 방어의 일곱 번째 격파, 구출 체력 경계, 보스별 턴 제한을 판정한다',()=>{
 const s=won('garden');
 const enemies=Object.values(s.units).filter(u=>u.enemy);
 for(const enemy of enemies.slice(0,6))enemy.hp=0;
 assert.equal(objective(s),false);
 enemies[6].hp=0;
 assert.equal(objective(s),true);
 s.prep.front=0;
 assert.equal(objective(s),false);
 const rescue=won('hill');
 Object.assign(rescue.units.luna,{hp:8,maxHp:10});
 assert.equal(objective(rescue),true);
 rescue.units.luna.hp=7;
 assert.equal(objective(rescue),false);
 rescue.units.luna.hp=0;
 assert.equal(objective(rescue),false);
 for(const [id,turn] of [['river',4],['hunt',4],['eclipse',7]]){
  assert.equal(objective(won(id,0,turn)),true);
  assert.equal(objective(won(id,0,turn+1)),false);
 }
});

test('네 지역 52개 전장의 별은 중복 집계하지 않고 미완료 지역만 안내한다',()=>{
 const career=newCareer();
 career.stars={};
 for(const id of fieldOrder){
  career.wins[id]=3;
  career.stars[id]={best:4,objective:true};
 }
 const book=starBook(career);
 assert.equal(book.complete,52);
 assert.equal(book.count,156);
 assert.equal(book.total,156);
 assert.equal(book.next,null);
 assert.ok(book.regions.every(r=>r.next===null));
 career.stars.hunt.objective=false;
 assert.equal(starBook(career).next,'hunt');
 assert.deepEqual(starBook(career).regions.map(r=>r.count),[36,36,41,42]);
});
