import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {dispatch} from '../src/game/engine.js';
import {advanceFarm} from '../src/game/farm.js';
import {farmAlbum,lessonPlan,lessons,studyAction} from '../src/game/farm-album.js';
import {farmSheet} from '../src/ui/farm.js';
import {CROPS} from '../src/data/farm.js';
import {finds,keepsakes,tasting} from '../src/game/garden-life.js';
import {serialize,deserialize} from '../src/core/save.js';

test('사계절 실습의 도구 조합을 전수 검사한다. 각 문제에는 하나의 해법이 있다',()=>{
 const s=createGame(),before=serialize(s);
 let study;
 for(const [round,lesson] of lessons.entries()){
  study=studyAction(study,{op:'round',index:round});
  const beds=lessonPlan(study).beds;
  const answers=[];
  for(let code=0;code<4**beds.length;code++){
   const choices=beds.map((_,i)=>(code>>(i*2))&3);
   if(lessonPlan({round,choices}).solved)answers.push(choices);
  }
  assert.equal(answers.length,1,lesson[0]);
  assert.equal(studyAction(study,{op:'tend',index:9}),study);
  assert.equal(studyAction(study,{op:'round',index:-1}),study);
  for(const [index,mask] of answers[0].entries()){
   for(const [flag,op] of [[1,'water'],[2,'tend']]){
    if(mask&flag)study=studyAction(study,{op,index});
   }
  }
  assert.ok(lessonPlan(study).solved);
  assert.match(farmSheet(s,{farmTab:5,farmStudy:study}),/study-clear/);
  assert.equal(studyAction(study,{op:'water',index:1}),study);
 }
 assert.deepEqual(study.cleared,[0,1,2,3]);
 assert.equal(serialize(s),before);
});

test('잘못 고른 도구는 회수할 수 있고 남은 도구를 넘겨 쓸 수 없다',()=>{
 const selected=studyAction(undefined,{op:'water',index:1});
 assert.equal(lessonPlan(selected).left.water,0);
 assert.equal(studyAction(selected,{op:'water',index:0}),selected);
 const back=studyAction(selected,{op:'water',index:1});
 assert.equal(lessonPlan(back).left.water,1);
 const rainy=studyAction(back,{op:'round',index:1});
 assert.equal(studyAction(rainy,{op:'water',index:1}),rainy);
 assert.deepEqual(lessonPlan(rainy).beds.map(b=>b.pct),[100,100,50]);
});

test('첫 수확 안내는 밭의 성장에 따라 바뀌고 실제 원장만 수확 도장으로 인정한다',()=>{
 const s=createGame({seed:613});s.ledger.story.m1=true;
 assert.match(farmSheet(s,{}),/재배 연습/);
 s.ledger.rewards['shop:crop-1']={ingredient:'flour',qty:8};
 s.ledger.rewards['farm:crop-2']={ingredient:'flour',qty:0};
 assert.equal(farmAlbum(s).stamps,0);
 assert.ok(dispatch(s,{type:'farm.plant',index:0,cropId:'wheat'}).ok);
 assert.ok(dispatch(s,{type:'farm.tend',index:0}).ok);
 assert.match(farmSheet(s,{}),/영업 마감 뒤에/);
 s.day++;advanceFarm(s);
 assert.match(farmSheet(s,{}),/첫 기록/);
 assert.ok(dispatch(s,{type:'farm.harvest',index:0,cropInstanceId:s.farm.plots[0].id}).ok);
 assert.doesNotMatch(farmSheet(s,{}),/farm-first-step/);
 assert.equal(farmAlbum(s).stamps,1);
 assert.equal(farmAlbum(s).recent,'wheat');
 assert.match(farmSheet(s,{farmTab:4}),/수확 1회 · 총 5개 · 최고 5개/);
 assert.deepEqual(farmAlbum(deserialize(serialize(s)).state),farmAlbum(s));
});

test('계절별 수확·기부·시식·축제를 모두 마쳐야 편지가 열리며 네 편지를 모으면 발도장을 찾는다',()=>{
 const s=createGame();s.ledger.story.m1=true;
 for(const [i,[season,[,a,b]]] of Object.entries(keepsakes).entries()){
  s.day=1+s.calendar.turnsPerMonth*3*i;
  for(const [index,row] of finds[season].entries()){
   assert.ok(dispatch(s,{type:'farm.walk',index,day:s.day,gesture:row[2]}).ok);
  }
  for(const id of [a,b]){
   const ingredient=CROPS[id].ingredient;
   s.ledger.rewards['farm:crop-'+id]={ingredient,qty:6};
   s.stock[ingredient]=6;
   assert.ok(dispatch(s,{type:'farm.donate',day:s.day,id}).ok);
   assert.ok(dispatch(s,{type:'farm.bake',day:s.day,id}).ok);
   tasting(s);s.day++;
  }
  assert.equal(farmAlbum(s).opened,i);
  assert.doesNotMatch(farmSheet(s,{farmTab:4}),/수첩 맨 뒤의 발도장/);
  assert.ok(dispatch(s,{type:'farm.festival',day:s.day,id:season}).ok);
  assert.equal(farmAlbum(s).opened,i+1);
 }
 const saved=deserialize(serialize(s)).state,before=serialize(saved);
 assert.equal(farmAlbum(saved).stamps,24);
 assert.match(farmSheet(saved,{farmTab:4}),/수첩 맨 뒤의 발도장/);
 assert.equal(serialize(saved),before);
});
