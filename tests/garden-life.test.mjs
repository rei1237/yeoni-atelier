import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {dispatch,tick} from '../src/game/engine.js';
import {deserialize,serialize} from '../src/core/save.js';
import {keepsakes,finds,seasonOf,foundCount,treats} from '../src/game/garden-life.js';
import {CROPS} from '../src/data/farm.js';

test('농장 개방 후 사계절 산책과 휴식, 정원 장식은 저장되며 실패와 재시도는 무료다',()=>{
 const s=createGame();
 const walk=(index,gesture)=>dispatch(s,{type:'farm.walk',index,gesture,day:s.day});
 assert.equal(walk(0,0).ok,false);
 s.ledger.story.m1=true;
 for(const day of [0,3,6,9].map(month=>1+month*s.calendar.turnsPerMonth)){
  s.day=day;s.farm.energy=1;
  for(const [i,row] of finds[seasonOf(s)].entries()){
   assert.equal(walk(i,(row[2]+1)%3).ok,false);
   assert.ok(walk(i,row[2]).ok);
   assert.equal(walk(i,row[2]).ok,false);
   assert.equal(s.farm.energy,2);
  }
 }
 assert.equal(foundCount(s),12);
 for(const [season,[,a,b]] of Object.entries(keepsakes)){
  const invite=()=>dispatch(s,{type:'farm.festival',day:s.day,id:season});
  assert.equal(invite().ok,false);
  for(const id of [a,b]){
   const ingredient=CROPS[id].ingredient;
   s.ledger.rewards['farm:crop-'+id]={ingredient,qty:3};
   s.stock[ingredient]=3;
   assert.ok(dispatch(s,{type:'farm.donate',day:s.day,id}).ok);
   assert.equal(dispatch(s,{type:'farm.donate',day:s.day,id}).ok,false);
   assert.equal(s.stock[ingredient],0);
  }
  assert.ok(invite().ok);assert.equal(invite().ok,false);
 }
 assert.equal(s.farm.xp,120);
 assert.ok(dispatch(s,{type:'farm.ornament',day:s.day,index:3}).ok);
 assert.deepEqual(deserialize(serialize(s)).state.farm.journal,s.farm.journal);
});
test('수확 기록과 재고를 확인하고 첫 서빙에 시식 엽서가 한 번만 온다',()=>{
 for(const id of Object.keys(treats)){
  const s=createGame({seed:613});s.ledger.story.m1=true;
  const ingredient=CROPS[id].ingredient;
  const bake=()=>dispatch(s,{type:'farm.bake',id,day:s.day});
  s.stock[ingredient]=12;assert.equal(bake().ok,false);
  s.ledger.rewards['farm:crop-2']={ingredient,qty:4};
  assert.ok(bake().ok);assert.equal(bake().ok,false);assert.equal(s.stock[ingredient],10);
  if(id==='tea'){
   s.auto=true;assert.ok(dispatch(s,{type:'shift.start'}).ok);
   tick(s,180000);assert.ok(s.shift.servedCount>=2);
   assert.equal(s.farm.xp,10);assert.equal(s.farm.journal.cards.tea,1);
   assert.equal(deserialize(serialize(s)).state.ledger.rewards['tasting:1'].id,id);
  }
 }
});
