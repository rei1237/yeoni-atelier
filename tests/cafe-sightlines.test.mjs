import test from 'node:test';
import assert from 'node:assert/strict';
import {createHostDemo} from '../src/game/host-demo.js';
import {createGame} from '../src/game/state.js';
import {dispatch,tick} from '../src/game/engine.js';
import {prepSpots,placeCafeTag} from '../src/render/cafe-view.js';
import {getGrid} from '../src/game/cafe.js';
import {serialize,deserialize} from '../src/core/save.js';
import {cafeLayout,GRID} from '../src/data/layout.js';
import {seat,quietShift} from './helpers.mjs';

for(const layout of ['legacy','entrance','entrance-left'])test(layout+' 준비와 영업의 대기 자리, 옆 통로 접대와 복귀',()=>{
 const s=createHostDemo();s.interior.checkoutLayout=layout;s.staffing.selected=['solv','neo','bambi'];
 const prep=prepSpots(s),furniture=structuredClone(s.interior.furniture);
 dispatch(s,{type:'shift.start'});s.shift.scriptIndex=99;s.shift.nextSpawnAt=Number.MAX_SAFE_INTEGER;
 for(const id of s.staffing.selected){assert.deepEqual([s.staff[id].x,s.staff[id].y],[prep[id].x,prep[id].y]);assert.equal(s.staff[id].home.y,1);}
 const grid=getGrid(s);
 for(const t of s.tables){assert.notEqual(t.service.x,t.table.x);assert.equal(grid.seatAisle.has(t.service.y*GRID.cols+t.service.x),false);}
 const g=seat(s),n=s.staff.neo,c=s.customers[g.cid];assert.ok(dispatch(s,{type:'nomination.accept',tableNo:g.tableNo}).ok);
 for(let i=0;i<200&&n.action!=='host';i++)tick(s,100);
 assert.equal(n.action,'host');assert.equal(n.y,c.y);assert.equal(Math.abs(Math.floor(n.x)-Math.floor(c.x)),1);
 assert.ok(Math.abs(n.x-c.x)>1.2,'열린 옆 통로에서는 두 사람의 몸통 사이를 비운다');
 assert.ok(!dispatch(s,{type:'nomination.accept',tableNo:g.tableNo}).ok);
 const restored=deserialize(serialize(s)).state;dispatch(restored,{type:'resume'});tick(restored,75000);
 assert.equal(restored.shift.hostings.filter(h=>h.nominee==='neo').length,1);
 assert.equal(restored.people.neo.activity,'idle');assert.deepEqual(restored.interior.furniture,furniture);
});
test('오래된 영업 저장은 좌석·지갑·접대 원장을 보존하고 기존 대기 직원을 걸어서 복귀시킨다',()=>{
 const s=createHostDemo();dispatch(s,{type:'shift.start'});s.shift.nextSpawnAt=Number.MAX_SAFE_INTEGER;s.shift.scriptIndex=99;
 delete s.cafeAisleVersion;Object.assign(s.staff.neo,{home:{x:6,y:7},x:6.5,y:7.5,job:null,path:[]});
 const r=deserialize(serialize(s)).state;for(const k of ['sales','tips','settlements','checkouts','story'])assert.deepEqual(r.ledger[k],s.ledger[k]);assert.equal(r.gold,s.gold);
 assert.deepEqual(r.staff.neo.home,{x:6,y:1});assert.equal(r.staff.neo.x,6.5);assert.equal(r.staff.neo.y,7.5);
 assert.ok(r.staff.neo.path.length);dispatch(r,{type:'resume'});tick(r,20000);assert.equal(r.staff.neo.y,1.5);
});
test('이전 접대 위치로 저장한 영업은 제자리에서 이어 걷고 원래 만료 시각에 한 번 결제한다',()=>{
 const original=quietShift(),g=seat(original);
 assert.ok(dispatch(original,{type:'nomination.accept',tableNo:g.tableNo}).ok);
 tick(original,20000);
 original.cafeAisleVersion=1;
 const oldHost=original.staff.neo;
 assert.equal(oldHost.job.stage,'hosting');
 oldHost.x=Math.floor(oldHost.x)+.5;delete oldHost.job.sideStep;
 delete original.customers[g.cid].sitAt;
 const v=original.visits[g.vid],s=deserialize(serialize(original)).state;
 assert.equal(s.staff.neo.x,oldHost.x);
 assert.equal(s.cafeAisleVersion,2);
 assert.ok(dispatch(s,{type:'resume'}).ok);tick(s,5000);
 assert.equal(s.staff.neo.job.stage,'hosting');
 assert.ok(Math.abs(s.staff.neo.x-s.customers[g.cid].x)>1.2);
 assert.deepEqual([s.visits[g.vid].acceptAt,s.visits[g.vid].endAt],[v.acceptAt,v.endAt]);
 tick(s,50000);
 assert.equal(s.shift.hostings.filter(h=>h.visitId===g.vid).length,1);
 assert.ok(s.visits[g.vid].paid);assert.ok(s.ledger.checkouts[g.vid]);
 assert.deepEqual(s.interior.furniture,original.interior.furniture);
});
test('앞쪽 입구 배치도 왼쪽 계산대를 미리 보고 취소·적용할 수 있다',()=>{
 const s=createHostDemo();s.interior.checkoutLayout='entrance';const furniture=structuredClone(s.interior.furniture);
 for(const action of ['interior.cancel','interior.apply']){
  assert.ok(dispatch(s,{type:'interior.checkoutPreview'}).ok);assert.equal(cafeLayout(s,true).id,'entrance-left');
  assert.equal(cafeLayout(deserialize(serialize(s)).state).id,'entrance');
  assert.ok(dispatch(s,{type:action}).ok);assert.deepEqual(s.interior.furniture,furniture);
 }
 assert.equal(cafeLayout(s).id,'entrance-left');assert.equal(dispatch(s,{type:'interior.checkoutPreview'}).ok,false);
});
test('네오가 정리를 맡은 도중 지명을 수락해도 원래 작업과 새 접대 모두 마친다',()=>{
 const s=quietShift({beforeStart:s=>{s.dayOff.luna=true;}}),g=seat(s),t=s.tables.find(t=>t.no!==g.tableNo);
 t.state='dirty';assert.ok(dispatch(s,{type:'clean',tableNo:t.no}).ok);tick(s,100);assert.equal(s.staff.neo.job?.kind,'clean');
 assert.ok(dispatch(s,{type:'nomination.accept',tableNo:g.tableNo}).ok);assert.equal(s.staff.neo.job.kind,'clean');
 const r=deserialize(serialize(s)).state;dispatch(r,{type:'resume'});tick(r,35000);
 assert.equal(r.tables.find(a=>a.no===t.no).state,'empty');assert.equal(r.staff.neo.action,'host');
 tick(r,30000);assert.equal(r.shift.hostings.filter(h=>h.visitId===g.vid).length,1);
});

test('일반 개장 영업의 지명 손님은 다른 착석 손님을 비켜 입·퇴장하고 복원 뒤 한 번만 결제한다',()=>{
 // 검수한 9일 차 개장 직전과 같은 난수 상태. 실제 입장 대본이 테이블과 외형을 뽑는다.
 let s=createGame({seed:1805454332});
 s.day=9;s.hostbar.open=true;
 const furniture=structuredClone(s.interior.furniture);
 assert.ok(dispatch(s,{type:'shift.start'}).ok);
 let restored=false,seated=false,paid=false,visitId=null;
 const passing=new Set();
 for(let i=0;i<2600&&!paid;i++){
  tick(s,50);
  const v=Object.values(s.visits).find(v=>v.nominee==='neo');
  if(!v)continue;
  visitId=v.id;
  const c=s.customers[v.customerId],n=s.staff.neo;
  const other=s.customers[s.tables.find(t=>t.no===5).customerId];
  if(c&&other?.state==='waiting_food'&&['entering','checkout'].includes(c.state)&&Math.abs(c.y-other.y)<1){
   assert.ok(Math.abs(c.x-other.x)>1.2,'옆 통로에 공간이 있을 때 다른 손님의 몸을 가리지 않는다');
   passing.add(c.state);
  }
  if(c?.state==='requesting'){
   const chair=s.tables.find(t=>t.no===2).chair;
   assert.deepEqual([c.x,c.y],[chair.x+.5,chair.y+.5]);
   assert.ok(dispatch(s,{type:'nomination.accept',tableNo:v.tableNo}).ok);
   seated=true;
  }
  if(n.job?.stage==='hosting'&&!restored){
   const end=v.endAt;
   assert.equal(end-v.acceptAt,60000);
   s=deserialize(serialize(s)).state;
   assert.ok(dispatch(s,{type:'resume'}).ok);
   assert.equal(s.visits[v.id].endAt,end);
   restored=true;
  }
  if(!c&&v.paid)paid=true;
 }
 assert.ok(seated&&restored&&paid);
 assert.deepEqual([...passing],['entering','checkout']);
 assert.equal(s.shift.hostings.filter(h=>h.visitId===visitId).length,1);
 assert.ok(s.ledger.checkouts[visitId]);
 const gold=s.gold;
 tick(s,1000);
 assert.equal(s.gold,gold);
 assert.deepEqual(s.interior.furniture,furniture);
});
test('이름표는 손님과 말풍선 사이에 억지로 끼우지 않고 배우 옆의 빈자리를 고른다',()=>{
 const tag={x:80,y:110,up:55,bodyW:34},avoid=[{x:80,y:100,w:48,h:40},{x:80,y:50,w:44,h:24}];
 const r=placeCafeTag(tag,32,20,avoid,{w:200,h:180});assert.ok(r);assert.notEqual(r.x,tag.x);
 assert.equal(placeCafeTag(tag,32,20,[{x:100,y:0,w:200,h:180}],{w:200,h:180}),null);
});
