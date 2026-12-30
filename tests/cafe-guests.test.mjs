import test from 'node:test';
import assert from 'node:assert/strict';
import {quietShift,seat} from './helpers.mjs';
import {CUSTOMER_LOOKS} from '../src/data/customer-looks.js';
import {computeView,cellToPx} from '../src/render/cafe-view.js';
import {cafeActorFrame} from '../src/render/customer-pose.js';
import {tableBadgesHtml} from '../src/ui/table-ui.js';
import {talkPoint} from '../src/ui/cafe-talk.js';

const views=[computeView(390,616),computeView(946,710,{panorama:true}),computeView(1536,740,{panorama:true})];
test('손님 10종의 착석 마지막 프레임과 식사 시트의 발선은 같은 의자에 닿는다',()=>{
 for(const v of views)for(let look=0;look<CUSTOMER_LOOKS;look++)for(const narrowSeat of [false,true]){
  const p=cellToPx(v,6.5,9.5);
  const walk=cafeActorFrame(v,p,{look}),start=cafeActorFrame(v,p,{look,seatBlend:0,narrowSeat});
  assert.deepEqual(start,walk);
  const end=cafeActorFrame(v,p,{look,seatBlend:1,narrowSeat}),sit=cafeActorFrame(v,p,{look,seated:true,narrowSeat});
  const sole=[121,118,117,116,121,118,117,116,116,116][look];
  assert.equal(end.size,sit.size);
  assert.ok(Math.abs(sit.foot+(sole-93)*sit.size/128-end.foot)<.001);
  assert.ok(sit.size<walk.size*1.11,'앉는 순간 인물이 갑자기 커지지 않는다');
 }
});

test('기본 다섯 자리에서 주문·대화 말풍선이 손님 전체의 머리 윤곽을 피한다',()=>{
 const s=quietShift();
 for(let i=0;i<5;i++)seat(s,{kind:'regular'});
 const guests=Object.values(s.customers);
 for(const v of views)for(let look=0;look<CUSTOMER_LOOKS;look++){
  for(const c of guests)c.look=look;
  const boxes=guests.map(c=>{
   const {body}=cafeActorFrame(v,cellToPx(v,c.x,c.y),{look,seated:true});
   assert.ok(talkPoint(s,v,'c:'+c.id).y<body.y);
   return body;
  });
  const badges=[...tableBadgesHtml(s,v).matchAll(/data-no="(\d+)"[^>]*left:([\d.]+)px;top:([\d.]+)px;max-width:([\d.]+)px/g)];
  assert.equal(badges.length,guests.length);
  for(const [,no,x,y,w] of badges){
   assert.ok(+x-w/2>=0&&+x+w/2<=v.w&&+y>=0&&+y+44<=v.h);
   for(const box of boxes){
    assert.ok(Math.abs(box.x-x)>=(box.w+Number(w))/2||+y+49<=box.y||+y>=box.y+box.h*.7,
     `${v.w}px 손님 ${look}번 시트, ${no}번 배지와 머리 겹침`);
   }
  }
 }
});
