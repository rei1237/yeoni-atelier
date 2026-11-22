// 카페 대화: 손님 한마디는 그 손님 머리 위에, 이어서 연이·직원이 받아 준다. 말풍선은 최대 두 개.
import test from 'node:test';
import assert from 'node:assert/strict';
import {dispatch,tick} from '../src/game/engine.js';
import {quietShift,seat} from './helpers.mjs';
import {withEvents} from '../src/game/state.js';
import {spawnCustomer,placeOrder} from '../src/game/cafe.js';
import {CAFE_REPLIES,STAFF_SITUATIONS} from '../src/data/cafe-dialogue.js';
import {newTalk,guestTalk,staffTalk,stepTalk,talkPoint,sayTalk,placeBubbles,situationTalk,shiftSituation,REPLY_DELAY,STAFF_GAP,SITU_GAP,TALK_MAX,TALK_MS} from '../src/ui/cafe-talk.js';
const NAMES_OK=['yeoni','luna','luna_sis','neo'];
const view={w:2000,h:2000,tile:40,ox:0,oy:0,scale:1};

test('들어온 손님의 한마디에 연이가 이어서 답하고, 말풍선은 말한 사람 위에 뜬다',()=>{
 const s=quietShift(),{result:c,events}=withEvents(()=>spawnCustomer(s,{kind:'regular'}));
 const ev=events.find(e=>e.type==='guestChatter');
 assert.equal(ev?.customerId,c.id);
 const talk=newTalk();
 assert.ok(guestTalk(talk,s,ev,0));
 assert.deepEqual(stepTalk(talk,s,10).map(i=>i.who),['c:'+c.id]);
 assert.ok(talkPoint(s,view,'c:'+c.id).y<c.y*view.tile,'머리 위에 뜬다');
 assert.equal(staffTalk(talk,s,'luna',100),false,'손님 대화 중엔 직원 잡담을 끼우지 않는다');
 const replyAt=talk.queue[0].at;
 assert.ok(replyAt>=REPLY_DELAY);
 const items=stepTalk(talk,s,replyAt+10);
 assert.deepEqual(items.map(i=>i.who),['c:'+c.id,'yeoni']);
 assert.ok(items.length<=TALK_MAX);
 assert.equal(stepTalk(talk,s,Math.max(...items.map(i=>i.until))+1).length,0);
});

test('손님의 구체적인 말에 맞춰 답하고, 주문자가 떠난 뒤에는 예약된 답을 하지 않는다',()=>{
 const s=quietShift(),c=spawnCustomer(s,{kind:'regular'});
 const ev={customerId:c.id,tableNo:c.tableNo,context:'arrival',topic:'atmosphere',line:'어머, 저 꽃 색깔 예쁘다.'};
 for(const roll of [0,.99]){
  const talk=newTalk();assert.ok(guestTalk(talk,s,ev,0,roll));
  assert.match(talk.queue[0].line,/색/);
  assert.ok(talk.queue[0].at>=2400);
 }
 const talk=newTalk();guestTalk(talk,s,ev,0);
 delete s.customers[c.id];
 assert.deepEqual(stepTalk(talk,s,talk.queue[0].at),[]);
});
test('늦게 낸 접시에는 수령 후 반응이 붙고 실제로 서빙한 직원이 대답한다',()=>{
 const s=quietShift(),g=seat(s,{kind:'regular'}),c=s.customers[g.cid];
 c.state='waiting_food';
 const order=placeOrder(s,s.visits[g.vid],'americano');
 tick(s,76000);
 assert.ok(dispatch(s,{type:'order.quick',orderId:order.id}).ok);
 tick(s,9000);const item=s.tray.find(it=>it?.orderId===order.id);assert.ok(item);
 assert.ok(dispatch(s,{type:'serve',itemId:item.id,tableNo:g.tableNo}).ok);
 const events=tick(s,18000);
 const event=events.find(e=>e.type==='guestChatter'&&e.context==='servedLate');
 assert.ok(event);
 assert.equal(s.orders[order.id].status,'served');
 const talk=newTalk();
 c.state='eating';
 s.staff.neo.servicePose={tableNo:g.tableNo};s.staff.neo.action='serve';
 staffTalk(talk,s,'luna_sis',0);
 assert.equal(guestTalk(talk,s,event,100),false,'조리 완료 멘트를 덮지 않는다');
 assert.equal(talk.pendingServe.ev.server,'neo');
 s.staff.neo.servicePose=null;
 stepTalk(talk,s,talk.items[0].until+1);
 assert.equal(talk.items[0].line,event.line);
 assert.equal(talk.queue[0].who,'neo');assert.match(talk.queue[0].line,/기다리게/);
});
test('직원 한마디는 간격을 두고, 대답 문장은 말할 수 있는 사람만 두 문장 이하로',()=>{
 const s=quietShift(),talk=newTalk();
 assert.ok(staffTalk(talk,s,'luna',0));
 assert.equal(staffTalk(talk,s,'luna_sis',TALK_MS+10),false);
 assert.ok(staffTalk(talk,s,'luna_sis',STAFF_GAP+10));
 for(const [topic,by] of Object.entries(CAFE_REPLIES))for(const [who,lines] of Object.entries(by)){
  assert.ok(['yeoni','luna','luna_sis','neo'].includes(who),`${topic}:${who}`);
  for(const l of lines)assert.ok(l.split(/[.!?…]+\s*/).filter(Boolean).length<=2,l);
 }
});

test('마감 한마디는 잡담 간격과 상관없이 루나 언니 머리 위에 바로 뜬다',()=>{
 const s=quietShift(),talk=newTalk();
 assert.ok(staffTalk(talk,s,'luna',0));
 assert.ok(sayTalk(talk,s,'luna_sis','설거지랑 청소, 시작할게요. 괜찮아요.',10));
 assert.deepEqual(stepTalk(talk,s,20).map(i=>i.who),['luna','luna_sis']);
 assert.equal(sayTalk(talk,s,'nobody','...',30),false);
});

test('겹치는 말풍선은 서로 비켜서고 화면 밖으로 나가지 않는다',()=>{
 const W=844,H=390,list=[{x:420,y:200,w:220,h:58},{x:430,y:210,w:220,h:58},{x:5,y:20,w:220,h:58}];
 const out=placeBubbles(list,{width:W,height:H}),box=(p,b)=>({l:p.x-b.w/2,r:p.x+b.w/2,t:p.y-b.h,b:p.y});
 const bs=out.map((p,i)=>box(p,list[i]));
 for(const b of bs)assert.ok(b.l>=0&&b.r<=W&&b.t>=0&&b.b<=H,JSON.stringify(b));
 for(let i=0;i<bs.length;i++)for(let j=i+1;j<bs.length;j++){const a=bs[i],b=bs[j];assert.ok(!(a.l<b.r&&b.l<a.r&&a.t<b.b&&b.t<a.b),`${i}-${j} 겹침`);}
 assert.equal(out[0].moved,false);assert.equal(out[1].moved,true);
});

test('세로 화면에서 접대 말풍선과 답장이 인물·직원 이름표·주문을 가리지 않는다',()=>{
 const occupied=[
  {x:120,y:152,w:56,h:20},{x:265,y:152,w:36,h:20}, // 조리대의 두 이름표
  {x:209,y:203,w:33,h:53},{x:242,y:213,w:26,h:47},{x:242,y:268,w:36,h:20},
  {x:210,y:158,w:84,h:44},{x:210,y:375,w:84,h:44},
 ];
 const list=[{x:209,y:199,w:220,h:40},{x:72,y:440,w:220,h:56}];
 const bounds={width:390,height:564,occupied},spots=placeBubbles(list,bounds);
 assert.ok(spots[0].moved);
 const obstacles=occupied.slice();
 for(const [i,p] of spots.entries()){
  assert.ok(p);
  const {w,h}=list[i],top=p.y-h-10;
  for(const o of obstacles)assert.ok(Math.abs(p.x-o.x)>=(w+o.w)/2||top>=o.y+o.h||p.y<=o.y);
  obstacles.push({x:p.x,y:top,w,h:h+10});
 }
 assert.deepEqual(spots,placeBubbles(list,bounds));
 assert.deepEqual(placeBubbles(list,{...bounds,occupied:[{x:195,y:0,w:390,h:564}]}),[null,null]);
});

test('오래 기다리는 손님이 있으면 직원이 먼저 짚고, 같은 상황은 간격을 둔다',()=>{
 const s=quietShift(),talk=newTalk();
 assert.equal(shiftSituation(s),null);
 s.tables.slice(0,2).forEach(t=>t.state='dirty');
 assert.equal(shiftSituation(s),'dirty');
 const {result:c}=withEvents(()=>spawnCustomer(s,{kind:'regular'})),v=s.visits[c.visitId];
 c.state='waiting_food';s.orders.qa={id:'qa',status:'waiting',placedAt:0,menuId:'americano'};v.orderIds=['qa'];s.shift.elapsedMs=120000;
 assert.equal(shiftSituation(s),'waitLong','급한 상황이 먼저');
 assert.ok(situationTalk(talk,s,'waitLong',0,0));
 const [said]=stepTalk(talk,s,10);
 assert.ok(STAFF_SITUATIONS.waitLong.some(([w,l])=>w===said.who&&l===said.line));
 assert.equal(situationTalk(talk,s,'waitLong',SITU_GAP-1,0),false,'같은 상황은 간격 안에 반복하지 않는다');
 assert.ok(situationTalk(talk,s,'angryLeave',20,0),'손님이 화나서 떠나면 바로 말한다');
 for(const lines of Object.values(STAFF_SITUATIONS))for(const [w,l] of lines){assert.ok(NAMES_OK.includes(w));assert.ok(l.split(/[.!?…]+\s*/).filter(Boolean).length<=2,l);}
});
