import test from 'node:test';
import assert from 'node:assert/strict';
import {huntCamera,huntStride} from '../src/render/hunt-view.js';
import {farmMotionStep} from '../src/ui/farm-motion.js';
import {concertOffset} from '../src/ui/rhythm-field.js';
import {frames} from '../src/render/stride-frames.js';

test('사냥 카메라는 느린 대각선 이동 중에도 화면 중앙을 유지하고 피격 흔들림만 따로 반영한다',()=>{
 const w=913.25,h=513.5;
 for(let i=0;i<60;i++){
  const p=Object.freeze({x:1200+i*.125,y:-20-i*.25});
  const {camX,camY}=huntCamera(p,w,h,i*16,false);
  assert.equal(p.x-camX,w/2);
  assert.equal(p.y-camY,h/2);
  const hit=huntCamera(p,w,h,i*16,true);
  assert.ok(Math.abs(hit.camX-camX)<=4&&Math.abs(hit.camY-camY)<=4);
  assert.notDeepEqual(hit,{camX,camY});
 }
});

test('밭 앞까지 가는 동안 소수 픽셀 오차로 방향이 바뀌거나 작업이 다시 시작되지 않는다',()=>{
 const motion={index:1},ui={farmPosition:{x:150,y:80}};
 for(let i=0;i<=8;i++){
  const step=farmMotionStep(ui,motion,i*100,{x:200,y:80+(i%2)*.25},150);
  if(i<4)assert.equal(step.facing,'right');
  assert.equal(step.walking,i<4);
  assert.equal(ui.farmPosition.x,Math.min(200,150+14*i));
  assert.ok(Math.abs(step.distance-Math.min(50,14*i))<1e-9);
 }
 assert.equal(motion.startedAt,400);
 assert.ok(farmMotionStep(ui,motion,900,{x:200,y:180},150).walking,'다른 밭으로 이동하는 경로는 다시 계산한다');
});

test('공연 시트의 발 중심이 노래·후렴·인사에서 한 지점에 놓인다',()=>{
 const shoes=[[0,133],[7,317],[15,742],[18,129],[27,733],[34,937]];
 for(const size of [71,177]){
  for(const [n,foot] of shoes){
   const scale=size*6/1254;
   const x=concertOffset(n,size,1254)+(foot-frames.concert[n][4])*scale;
   assert.ok(Math.abs(x)<1e-9);
  }
  for(const n of frames.concert.keys())assert.ok(Math.abs(concertOffset(n,size,1254))<=size*.063);
 }
});

test('사냥의 보폭은 방향과 프레임 간격에 관계없이 이동 거리만 따르며 정지·워프 때 건너뛰지 않는다',()=>{
 const a={phase:0,x:0,y:0},b={...a};
 for(let x=1;x<=96;x++)huntStride(a,{x,y:0,moving:true});
 for(let y=12;y<=96;y+=12)huntStride(b,{x:0,y,moving:true});
 assert.ok(Math.abs(a.phase-b.phase)<1e-10);
 const previous=a.phase;
 assert.equal(huntStride(a,{x:96,y:0,moving:false}),previous);
 assert.equal(huntStride(a,{x:720,y:0,moving:true}),previous);
});
