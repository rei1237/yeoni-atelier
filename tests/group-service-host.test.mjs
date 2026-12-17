import test from 'node:test';
import assert from 'node:assert/strict';
import {showHelpFeedback,helpFeedbackHtml} from '../src/ui/help-feedback.js';
import {panelHtml,bubblesHtml} from '../src/ui/hud.js';
import {createGame} from '../src/game/state.js';
import {dispatch,tick} from '../src/game/engine.js';
import {guestOnChair} from '../src/game/cafe-traffic.js';

function startBusyShift(seed){
  const s=createGame({seed});
  // 혼잡 진행 저장과 같은 방문 수요. 손님과 경로는 일반 영업의 틱에서 생성한다.
  s.day=9;s.hostbar.open=true;s.stats.served=7000;s.reputation=820;
  assert.ok(dispatch(s,{type:'shift.start'}).ok);
  return s;
}

test('일반 영업의 동시 입장 손님은 다른 의자에 앉고, 네오는 다른 손님을 비켜 접대에서 복귀한다',()=>{
  const s=startBusyShift(47),furniture=structuredClone(s.interior.furniture);
  const seats=new Map(),simultaneous=new Set();
  let hostVisit=null,hosted=false,returned=false,passed=false;
  for(let i=0;i<2000&&!returned;i++){
    tick(s,50);
    const guests=Object.values(s.customers),neo=s.staff.neo;
    const entering=guests.filter(c=>c.tableNo>0&&c.state==='entering'&&!c.enterWaiting);
    if(entering.length>1)for(const c of entering)simultaneous.add(c.id);
    for(const c of guests){
      const t=s.tables.find(t=>t.no===c.tableNo);
      if(guestOnChair(t,c))seats.set(c.id,t.chairUid);
      if(c.state==='requesting'&&!hostVisit){
        assert.ok(dispatch(s,{type:'nomination.accept',tableNo:c.tableNo}).ok);
        hostVisit=s.visits[c.visitId];
      }
      if(hostVisit&&c.state==='waiting_food'&&c.tableNo!==hostVisit.tableNo&&
         neo.job?.kind==='home'&&Math.abs(neo.y-c.y)<.8){
        assert.ok(Math.abs(neo.x-c.x)>1.1,'복귀 중 인접 착석 손님의 몸을 가리지 않는다');
        passed=true;
      }
    }
    if(neo.job?.stage==='hosting')hosted=true;
    returned=hosted&&!neo.job&&!neo.path.length&&neo.x===neo.home.x+.5&&neo.y===neo.home.y+.5;
  }
  assert.ok(hosted&&returned&&passed);
  assert.ok(simultaneous.size>=2);
  for(const id of simultaneous)assert.ok(seats.get(id));
  assert.equal(new Set([...simultaneous].map(id=>seats.get(id))).size,simultaneous.size);
  assert.equal(hostVisit.endAt-hostVisit.acceptAt,60000);
  // 직원 복귀와 손님의 계산대 도착은 독립적이다. 같은 영업 100초 안에 둘 다 끝나야 한다.
  for(let t=s.shift.elapsedMs;t<100000&&!hostVisit.paid;t+=50)tick(s,50);
  assert.ok(hostVisit.paid);
  assert.equal(s.ledger.checkouts[hostVisit.id],hostVisit.bill);
  assert.deepEqual(s.interior.furniture,furniture);
});

// 기본 서 있는 배우의 표시 영역은 1.8 × 1.1배 시트의 가로 49%, 높이 88%다.
const bodiesApart=(a,b)=>Math.abs(a.x-b.x)>=1.8*1.1*.49||Math.abs(a.y-b.y)>=1.8*1.1*.88;

test('계산·퇴장하는 지명 손님과 새로 들어온 포장 손님은 서로의 몸통을 가리지 않고 지나간다',()=>{
  const s=startBusyShift(58);
  let hostVisit,arriving,frames=0;
  for(let i=0;i<1800;i++){
    tick(s,50);
    const customers=Object.values(s.customers);
    const request=customers.find(c=>c.state==='requesting');
    if(!hostVisit&&request){
      assert.ok(dispatch(s,{type:'nomination.accept',tableNo:request.tableNo}).ok);
      hostVisit=s.visits[request.visitId];
    }
    const paying=s.customers[hostVisit?.customerId];
    if(!['checkout','leaving'].includes(paying?.state))continue;
    for(const c of customers.filter(c=>!c.enterWaiting&&c.state==='entering'&&c.tableNo===0)){
      assert.ok(bodiesApart(paying,c));
      arriving=c;frames++;
    }
  }
  assert.ok(frames>0);
  assert.ok(arriving.sitAt>0);
  assert.ok(hostVisit.paid);
});

test('네오가 접대하러 가는 길에 다른 테이블로 입장하는 손님이 지나갈 수 있다',()=>{
  const s=startBusyShift(27);
  let visit,guest,atTable=false,met=false;
  for(let i=0;i<600;i++){
    tick(s,50);
    const neo=s.staff.neo,customers=Object.values(s.customers);
    const requesting=customers.find(c=>c.state==='requesting');
    if(requesting&&!visit){
      assert.ok(dispatch(s,{type:'nomination.accept',tableNo:requesting.tableNo}).ok);
      visit=s.visits[requesting.visitId];
    }
    if(neo.job?.stage==='hosting')atTable=true;
    if(neo.job?.stage!=='toTable')continue;
    for(const c of customers){
      if(c.tableNo===visit.tableNo||!c.tableNo||c.state!=='entering'||c.enterWaiting)continue;
      if(Math.hypot(neo.x-c.x,neo.y-c.y)<2){met=true;guest=c;}
      assert.ok(bodiesApart(neo,c),'걸어가는 네오와 입장 손님의 몸통 사이에 공간이 필요하다');
    }
  }
  assert.ok(met&&atTable);
  assert.ok(guestOnChair(s.tables.find(t=>t.no===guest.tableNo),guest));
});
test('SOS 결과는 주문 패널에서 읽고 시간이 지나면 사라진다',()=>{
  const s=createGame(),ui={};
  dispatch(s,{type:'shift.start'});
  showHelpFeedback(ui,{quality:'missed',tableNo:3,gain:-1});
  assert.match(panelHtml(s,ui),/3번 · 앗, 조금 늦었네!/);
  assert.doesNotMatch(bubblesHtml(ui),/앗, 조금 늦었네!/);
  assert.equal(helpFeedbackHtml(ui,ui.helpFeedback.until),'');
});
