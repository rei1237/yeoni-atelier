import test from 'node:test';
import assert from 'node:assert/strict';
import {quietShift,seat} from './helpers.mjs';
import {tick,dispatch} from '../src/game/engine.js';
import {checkout,customerLeave,checkoutQueue} from '../src/game/cafe.js';
import {serialize,deserialize} from '../src/core/save.js';
import {computeView,cellToPx} from '../src/render/cafe-view.js';
import {customerPose} from '../src/render/customer-pose.js';
import {SPOTS,cafeLayout,counterFoot} from '../src/data/layout.js';

test('모바일 기본 카메라는 입구와 다섯 좌석을 동시에 포함한다',()=>{
 const s=quietShift();for(const width of [360,390,768,1280]){const v=computeView(width,640,{});
 for(const spot of [SPOTS.entrance,SPOTS.checkout,...s.tables.map(t=>t.chair)]){const p=cellToPx(v,spot.x+.5,spot.y+.5);assert.ok(p.x>=0&&p.x<=v.w&&p.y>=0&&p.y<=v.h,JSON.stringify({width,spot,p}));}}
});
test('식사 전체 동안 음료/음식 자세를 유지하고 결제 때 서 있는 자세로 돌아간다',()=>{
 const s=quietShift(),g=seat(s,{kind:'regular'}),c=s.customers[g.cid];c.action='idle';c.state='eating';
 s.orders.example={visitId:g.vid,status:'served',menuId:'americano'};
 assert.equal(customerPose(s,c).state,'drink');c.state='checkout';assert.equal(customerPose(s,c).seated,false);
});
test('두 손님의 계산 줄은 한 명씩 결제하고 저장 복원·재호출로 돈이 중복되지 않는다',()=>{
 let s=quietShift();const guests=[seat(s,{kind:'regular'}),seat(s,{kind:'regular'})];
 guests.forEach((g,i)=>{s.visits[g.vid].bill=100+i*50;customerLeave(s,s.customers[g.cid],'식사 완료');});
 const gold=s.gold;assert.equal(checkoutQueue(s).length,2);let hadPayment=false;
 for(let i=0;i<800&&checkoutQueue(s).length;i++){
  tick(s,50);const paying=checkoutQueue(s).filter(c=>c.payAt!=null);assert.ok(paying.length<=1);
  if(paying.length&&!hadPayment){hadPayment=true;assert.equal(s.cafeGesture.kind,'cashier');s=deserialize(serialize(s)).state;dispatch(s,{type:'resume'});}
 }
 assert.ok(hadPayment);assert.equal(checkoutQueue(s).length,0);assert.equal(s.gold,gold+250);
 for(const g of guests){assert.equal(checkout(s,s.visits[g.vid]),false);assert.equal(s.ledger.checkouts[g.vid],s.visits[g.vid].bill);}
 assert.equal(s.gold,gold+250);
});

for(const layout of ['legacy','entrance','entrance-left'])test(layout+' 계산 혼잡 시 앞 손님이 비켜야 다음 계산을 시작하고 세 방문이 순서대로 결제한다',()=>{
 let s=quietShift({beforeStart:s=>{s.interior.checkoutLayout=layout;}});
 const visits=Array.from({length:3},()=>seat(s,{kind:'regular'}));
 const furniture=structuredClone(s.interior.furniture),gold=s.gold;
 const front=counterFoot(cafeLayout(s),'checkout');
 for(const [i,{vid,cid}] of visits.entries()){
  s.visits[vid].bill=100+i;
  customerLeave(s,s.customers[cid],'식사 완료');
 }
 let restored=false,held=false;
 for(let i=0;i<1400&&Object.keys(s.customers).length;i++){
  tick(s,50);
  const q=checkoutQueue(s);
  const goals=q.filter(c=>c.checkoutTarget).map(c=>{
   const {x,y}=c.checkoutTarget,sp=cafeLayout(s).spots.checkout;
   return x===sp.x&&y===sp.y?front:{x:x+.5,y:y+.5};
  });
  for(let j=1;j<goals.length;j++)assert.ok(
   Math.abs(goals[j].x-goals[j-1].x)>=1||Math.abs(goals[j].y-goals[j-1].y)>=1.8,
   '줄 선 두 손님의 목표 위치가 서로의 몸을 가리지 않는다');
  const departing=Object.values(s.customers).find(c=>c.state==='leaving'&&s.visits[c.visitId].paid&&Math.abs(c.x-front.x)<1&&Math.abs(c.y-front.y)<1.8);
  if(!departing||!q.length)continue;
  assert.ok(q.every(c=>c.payAt==null),'앞 손님이 비키는 동안 다음 결제를 시작하지 않는다');
  if(q[0].checkoutWaiting){
   held=true;
   if(!restored){
    s=deserialize(serialize(s)).state;
    dispatch(s,{type:'resume'});restored=true;
   }
  }
 }
 assert.ok(held&&restored);
 assert.deepEqual(Object.keys(s.ledger.checkouts),visits.map(v=>v.vid));
 assert.equal(s.gold,gold+303);
 assert.equal(Object.keys(s.customers).length,0);
 assert.deepEqual(s.interior.furniture,furniture);
});
