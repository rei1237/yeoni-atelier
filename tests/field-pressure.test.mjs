import test from 'node:test';
import assert from 'node:assert/strict';
import {expedition,step,record,replay} from '../src/rpg/battle.js';
import {allies,dist,pos,reach,reachable,tile} from '../src/rpg/board.js';
import {plan} from '../src/rpg/intents.js';

const prior={front:1,operation:1,raid:1,growth:1,traits:1,storyCrew:true,pace:1,campaign:1,pincer:1,moonRank:2};
const current={...prior,pressure:1};
const order=(s,id)=>s.intents.find(i=>i.id===id);

test('첫 지역과 보스 고유 예고는 유지하고 옛 출전과 신규 출전을 각 규칙으로 재생한다',()=>{
 for(const id of ['garden','road12','river','hunt','eclipse']){
  const old=expedition(id,prior),fresh=expedition(id,current);
  assert.deepEqual(old.units,fresh.units);
  if(old.operation.n<=12)assert.deepEqual(old.intents,fresh.intents);
  else{
   const boss=id==='eclipse'?'eclipse':'bell';
   assert.deepEqual(order(old,boss),order(fresh,boss));
  }
  for(const s of [old,fresh]){
   const r=step(s,{type:'end',revision:s.revision});
   assert.ok(r.ok);
   assert.deepEqual(replay(record(r.state)),r.state);
  }
 }
});

test('수계와 산맥의 차단 범위는 난이도별로 넓어져도 사거리와 회피 경로를 지킨다',()=>{
 for(const [id,radius] of [['marsh',1],['mine',2]]){
  let count=order(expedition(id,prior),'left').hits.length;
  for(const difficulty of [0,1,2]){
   const s=expedition(id,{...current,difficulty});
   const left=order(s,'left'),u=s.units.left,end=left.route.at(-1)||pos(u);
   assert.ok(left.hits.length>count);
   count=left.hits.length;
   for(const {p} of left.hits){
    assert.ok(dist(end,p)<=reach(s,u,end));
    assert.ok(dist(left.goal,p)<=radius+difficulty);
    if(dist(end,p)>=2)assert.notEqual(tile(s,p),'f');
   }
   const danger=new Set(s.intents.flatMap(i=>i.hits.map(h=>h.p)));
   for(const hero of allies(s))assert.ok(Object.keys(reachable(s,hero).stops).some(p=>!danger.has(p)));
   const turn=radius===1?4-difficulty:3-difficulty;
   for(s.round=1;s.round<=turn;s.round++){
    plan(s);
    assert.equal(order(s,'scout').path.length>0,s.round===turn);
   }
  }
 }
});
