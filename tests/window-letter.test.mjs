import test from 'node:test';
import assert from 'node:assert/strict';
import {seatedPayment,windowLetter,windowText,bookmarkKey} from '../src/rpg/bookmark.js';
import {openingLines,encounterEnding} from '../src/rpg/field-story.js';
test('첫 계산 전후, 다른 카페, 지도 직행과 재방문을 구분한다',()=>{
 const m={owner:7,part:'journey',index:0},store={getItem:k=>k===bookmarkKey?JSON.stringify(m):null};
 assert.deepEqual(windowLetter(store,{devData:true,createdAt:7}),m);
 for(const meta of [{createdAt:7},{devData:true,createdAt:8},null])assert.equal(windowLetter(store,meta),null);
 for(const i of [7,9,10,12]){
  assert.ok(windowText('night',i,m));assert.equal(windowText('night',i,{paid:true}),undefined);
 }
 assert.doesNotMatch(windowText('return',4,m),/내일도/);
 const lines=(letter,wins={})=>openingLines('garden',{wins},letter).map(b=>b.t).join(' ');
 assert.match(lines(m),/문틈/);assert.match(lines({...m,paid:true}),/창가 손님/);
 assert.doesNotMatch(lines(null)+lines(m,{garden:1}),/답장|편지/);
 assert.match(encounterEnding('garden','wiped',{},'다시',m),/편지/);
 assert.doesNotMatch(encounterEnding('garden','wiped',{},'다시'),/편지/);
});
test('마감 일괄 정산과 포장 결제를 창가에서 나눈 약속으로 처리하지 않는다',()=>{
 const visits={a:{paid:true,tableNo:2,bill:50}};
 assert.ok(seatedPayment({mode:'shift',visits}));
 assert.ok(!seatedPayment({mode:'settlement',visits}));
 visits.a.tableNo=0;assert.ok(!seatedPayment({mode:'shift',visits}));
});
