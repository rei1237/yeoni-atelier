import test from 'node:test';
import assert from 'node:assert/strict';
import {panToActor} from '../src/rpg/field-motion.js';
import {stridePlan,paw} from '../src/rpg/stride.js';
import {direction,xy} from '../src/rpg/board.js';

const center=p=>[xy(p).x*100+50,xy(p).y*100+50];
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' ≠ '+b);

test('전장 상하좌우 시선이 매 구간의 실제 명령 방향과 같다',()=>{
 for(const route of [['D5','D4','C4','C3'],['D5','E5','E6','D6'],['C5','C6'],['C5','B5']]){
  const points=route.map(center),walk=stridePlan('neo_cat',points);
  const found=new Set();
  for(let i=0;i<=100;i++){
   const {point:[x,y],dir}=walk.at(i/100);
   const inside=points.findIndex(([a,b],j)=>{
    if(!j)return false;
    const [u,v]=points[j-1];
    return (x-a)*(x-u)<=0&&(y-b)*(y-v)<=0&&(x!==a||y!==b)&&(x!==u||y!==v);
   });
   if(inside<0){assert.ok(points.some(([a,b])=>a===x&&b===y));continue}
   assert.equal(dir,direction(route[inside-1],route[inside]));found.add(inside);
  }
  assert.equal(found.size,route.length-1);
  assert.deepEqual(walk.at(1).point,points.at(-1));
  assert.equal(walk.at(1).dir,direction(...route.slice(-2)));
 }
});
test('지지하는 발은 몸이 앞으로 가도 같은 자리에 닿고 두 발은 반 걸음씩 교대한다',()=>{
 for(const length of [36,45,48]){
  for(let i=0;i<=76;i++){
   const p=i/100;
   near(paw(p,length).offset+p*length,.38*length);
   near(paw(p,length).lift,0);
   near(paw(p+2,length).offset,paw(p,length).offset);
  }
  assert.ok(paw(1.38,length).lift>.99);
 }
});
test('직선 칸 경계에서 속도와 보행 위상이 끊기지 않는다',()=>{
 const plan=stridePlan('yeoni_pig',['C1','D1','E1','F1','G1'].map(center));
 let previous;
 for(let i=0;i<=600;i++){
  const s=plan.at(i/600);
  assert.ok(s.frame>=0&&s.frame<=3);
  if(previous){
   assert.ok(previous.phase<=s.phase);
   if(s.point[0]>310&&s.point[0]<590)near(s.point[0]-previous.point[0],(s.phase-previous.phase)*36);
  }
  previous=s;
 }
 assert.ok(plan.at(.5).phase>5);
});
test('지연과 빠른 연출에서도 착지와 정지 좌표는 같고 비행형은 발소리를 내지 않는다',()=>{
 for(const form of ['yeoni_pig','neo_cat','luna','yun','shade_blob','shade_hand','shade_bat','blue_rabbit','seohanbi_tiger']){
  const plan=stridePlan(form,['C1','C2','C3','B3'].map(center));
  for(const dt of [1000/60,1000/30,119,253]){
   let last;
   for(let ms=0;ms<plan.ms+dt;ms+=dt){
    last=plan.at(ms/plan.ms);
    if(form==='shade_bat')assert.equal(last.contacts,0);
   }
   assert.deepEqual(last.point,center('B3'));near(last.load,0);near(last.lift,0);
  }
 }
});

test('먼 적에게 시점을 넘길 때만 부드럽게 따라가고 화면 안의 배우는 흔들지 않는다',()=>{
 const rect={width:440,height:540},cam={x:250,y:450},start={...cam};
 for(const t of [0,35,70,105,140]){
  const prev=cam.x;
  panToActor(cam,[900,450],rect,100,start,t);
  if(t===0)assert.deepEqual(cam,start);
  else assert.ok(cam.x>prev&&cam.x-prev<320);
  near(cam.y,450);
 }
 near(cam.x,850);
 panToActor(cam,[812,421],rect,100);
 near(cam.x,850);near(cam.y,450);
 panToActor(cam,[920,450],rect,100);
 near(cam.x,870);
});
