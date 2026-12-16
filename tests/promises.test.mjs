import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {dispatch,tick} from '../src/game/engine.js';
import {creditPromise,promiseTarget,promiseOf} from '../src/game/promises.js';
import {serialize,deserialize} from '../src/core/save.js';
import {PERFORMANCE_TRACKS,DIFFICULTIES,chartFor} from '../src/data/rhythm-charts.js';
import {phrase,encoreRecord} from '../src/game/encore.js';
import {milestones} from '../src/ui/outing-book.js';

test('준비 중 고른 약속은 실제 서빙에서 한 번 달성하고 다음 날 다시 고른다',()=>{
 const s=createGame({seed:613}),choose=id=>dispatch(s,{type:'cafe.promise',id});
 assert.equal(choose('friends').ok,false);
 s.stats.shiftsCompleted=1;s.auto=true;
 assert.ok(choose('shelf').ok);assert.ok(choose('friends').ok);
 assert.ok(dispatch(s,{type:'shift.start'}).ok);assert.equal(choose('warm').ok,false);
 tick(s,300000);
 assert.equal(s.guestStamps.friends,1);
 const saved=deserialize(serialize(s)).state;
 assert.equal(promiseOf(saved).served.length,4);
 assert.equal(promiseTarget(saved,'friends'),5);
 saved.day++;assert.equal(promiseOf(saved),null);
});
test('시식회는 메뉴 종류를 세고 따끈할 때는 70점 이상만 센다',()=>{
 const s=createGame();s.stats.shiftsCompleted=2;
 for(const id of ['shelf','warm']){
  dispatch(s,{type:'cafe.promise',id});
  creditPromise(s,{id:'a',foodScore:69,menuId:'latte'});
  creditPromise(s,{id:'b',foodScore:70,menuId:'latte'});
  creditPromise(s,{id:'b',foodScore:70,menuId:'latte'});
  assert.equal(promiseOf(s).served.length,1);
 }
});
test('합주 아홉 채보와 공연 도장 누적, 거점 방어 연습과 실패 구분',()=>{
 for(const t of PERFORMANCE_TRACKS)for(const k of Object.keys(DIFFICULTIES)){
  const chart=chartFor(t.id,k);
  assert.deepEqual([0,1,2].map(n=>phrase(chart,n).length),[4,6,8]);
 }
 const s=createGame();
 const earn=(maxCombo,accuracy,Miss)=>encoreRecord(s,'example',{maxCombo,accuracy,counts:{Miss}});
 assert.deepEqual(earn(13,80,2).marks,[true,false,false]);
 assert.deepEqual(earn(18,90,0).newMarks,[false,true,true]);
 assert.equal(earn(3,30,5).bestCombo,18);
 assert.equal(milestones(s).find(a=>a[1]==='공연')[3],3);
 s.ledger.story['ev:obstruction']=true;
 const win={level:1,won:true,metrics:{leaks:0}};
 [win,win,{...win,level:2,practice:true},{...win,level:3,won:false},{...win,level:4,metrics:{leaks:1}}].forEach((v,i)=>s.ledger.rewards['tactics:'+i]=v);
 assert.equal(milestones(s).find(a=>a[1]==='거점 방어')[3],1);
});
