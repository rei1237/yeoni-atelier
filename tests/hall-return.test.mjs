import test from 'node:test';
import assert from 'node:assert/strict';
import {trace,metrics,servers} from '../tools/qa/hall-return.mjs';
import {serviceSheet,serviceFrame,serviceSheets} from '../src/render/service-sheets.js';

test('기본 홀 전 테이블에서 접시를 건넨 뒤 대기 중인 동료 앞에서 방향을 반복하지 않는다',()=>{
 for(const key of servers)for(let table=0;table<5;table++){
  const t=trace(key,table),m=metrics(t),end=t.log.at(-1),label=key+' '+t.no;
  assert.ok(t.log.some(r=>r.phase==='tray')&&t.log.some(r=>r.phase==='home'),label);
  assert.deepEqual([end.x,end.y,end.f],[t.home.x+.5,t.home.y+.5,'down'],label);
  assert.equal(m.flips,0,label);
  assert.ok(m.maxWait<180&&m.turns<=5,label+' '+JSON.stringify(m));
 }
});
test('새 접객 시트는 쟁반과 음식을 함께 뒤집고 의상 선택과 동작 줄이기를 지킨다',()=>{
 for(const [key,d] of Object.entries(serviceSheets)){
  const id=key.slice(0,-8);
  assert.equal(serviceSheet(id),key);
  assert.equal(serviceSheet(id,'custom'),id==='neo_cat_cafe'?key:null);
  for(const facing of ['left','right','down'])for(const walkDistance of [0,.4,.8,1.2]){
   const o={state:'walk',walkDistance,facing},f=serviceFrame(o).animationFrame;
   assert.equal(serviceFrame({...o,reducedMotion:true}).animationFrame,facing==='down'?0:2);
   const [x,y]=d.trayFrames[facing][f];
   assert.ok(x>0&&x<128&&y>0&&y<122);
   if(facing==='right')assert.deepEqual([128-x,y],d.trayFrames.left[f]);
  }
 }
});
