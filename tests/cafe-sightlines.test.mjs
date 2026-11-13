import test from 'node:test';
import assert from 'node:assert/strict';
import {createHostDemo} from '../src/game/host-demo.js';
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
 assert.equal(n.action,'host');assert.equal(n.y,c.y);assert.equal(Math.abs(n.x-c.x),1);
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
test('이름표는 손님과 말풍선 사이에 억지로 끼우지 않고 배우 옆의 빈자리를 고른다',()=>{
 const tag={x:80,y:110,up:55,bodyW:34},avoid=[{x:80,y:100,w:48,h:40},{x:80,y:50,w:44,h:24}];
 const r=placeCafeTag(tag,32,20,avoid,{w:200,h:180});assert.ok(r);assert.notEqual(r.x,tag.x);
 assert.equal(placeCafeTag(tag,32,20,[{x:100,y:0,w:200,h:180}],{w:200,h:180}),null);
});
