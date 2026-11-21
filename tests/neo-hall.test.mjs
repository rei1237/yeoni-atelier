import test from 'node:test';
import assert from 'node:assert/strict';
import { dispatch, tick } from '../src/game/engine.js';
import { placeOrder, staffStatusText } from '../src/game/cafe.js';
import { abilityCheck } from '../src/game/permissions.js';
import { serialize, deserialize } from '../src/core/save.js';
import { quietShift, seat, enableAutomation } from './helpers.mjs';

function advanceUntil(state, condition, maxMs = 20000) {
  for (let ms = 0; ms < maxMs && !condition(); ms += 100) tick(state, 100);
  assert.ok(condition(), '제시간에 다음 상태로 넘어가야 한다');
}

function orderFixture(state) {
  const guest = seat(state, { kind: 'regular' });
  state.customers[guest.cid].state = 'waiting_food';
  return placeOrder(state, state.visits[guest.vid], 'americano');
}

function neoHallShift(options = {}) {
  const s=quietShift(options);enableAutomation(s,['hall_neo']);return s;
}

test('네오 홀 자동은 조리 지시를 기다리고 한 테이블을 직접 운반한다. 운반 중 저장 후에도 매출은 한 번이다', () => {
  let s = neoHallShift();
  assert.equal(abilityCheck(s, 'hall_neo').ok, true);
  const o = orderFixture(s);
  tick(s, 1000);
  assert.equal(s.stations.drink.current, null);
  assert.ok(dispatch(s, { type: 'order.quick', orderId: o.id }).ok);
  advanceUntil(s, () => s.staff.neo.carry?.orderId === o.id);
  const itemId = s.staff.neo.carry.id;
  assert.equal(s.tasks.find(t => t.orderId === o.id).assignedTo, 'neo');
  assert.ok(s.tasks.some(t => t.autoHall));
  s = deserialize(serialize(s)).state;
  assert.ok(dispatch(s, { type: 'resume' }).ok);
  assert.equal(s.staff.neo.carry.id, itemId);
  assert.equal(dispatch(s, { type: 'serve', itemId, tableNo: o.tableNo }).ok, false);
  advanceUntil(s, () => s.orders[o.id].status === 'served');
  tick(s, 1000);
  assert.equal(s.shift.servedCount, 1);
  assert.equal(s.ledger.sales[o.id], s.shift.sales);
  assert.ok(s.ledger.sales[o.id] > 0);
});

test('완성 음식·빈 테이블이 함께 있으면 네오는 먼저 서빙하고 지명을 수락하면 접대를 마친 뒤 정리한다', () => {
  const s = neoHallShift();
  const o = orderFixture(s), guest = seat(s, { nominee: 'neo' });
  const dirty = s.tables.find(t => t.state === 'empty');
  dirty.state = 'dirty';
  s.tray[0] = { id: 'ready', orderId: o.id, menuId: o.menuId };
  advanceUntil(s, () => s.staff.neo.carry?.id === 'ready');
  assert.equal(dirty.cleanQueued, true);
  assert.ok(dispatch(s, { type: 'nomination.accept', tableNo: guest.tableNo }).ok);
  assert.equal(staffStatusText(s, 'neo'), `${o.tableNo}번 서빙`);
  advanceUntil(s, () => s.staff.neo.job?.kind === 'host');
  assert.equal(staffStatusText(s, 'neo'), `${guest.tableNo}번으로 이동`);
  advanceUntil(s, () => s.staff.neo.job?.stage === 'hosting');
  assert.equal(staffStatusText(s, 'neo'), `${guest.tableNo}번 접대 중`);
  const endAt = s.visits[guest.vid].endAt;
  tick(s, endAt - s.shift.elapsedMs - 100);
  assert.equal(s.staff.neo.job.stage, 'hosting');
  assert.equal(dirty.cleanQueued, true);
  advanceUntil(s, () => dirty.state === 'empty', 35000);
  assert.equal(s.people.neo.activity, 'idle');
  assert.equal(s.shift.hostings.filter(v => v.visitId === guest.vid).length, 1);
});

test('출근하지 않았거나 휴식·사냥·공연 중인 네오는 기본 일손을 예약하지 않는다', () => {
  const shifts = [
    neoHallShift({ beforeStart: s => { s.staffing = { selected: [] }; } }),
    neoHallShift({ neoDayOff: true }),
    neoHallShift(), neoHallShift(), neoHallShift()
  ];
  const [, , resting, hunting, performing] = shifts;
  resting.resting.neo = true;
  hunting.people.neo.activity = 'hunting';
  performing.people.neo.activity = 'performing';
  for (const s of shifts) {
    s.tables[0].state = 'dirty';
    tick(s, 1200);
    assert.equal(s.tasks.some(t=>t.autoHall&&t.assignedTo==='neo'), false);
    assert.notEqual(s.staff.neo?.job?.kind,'clean');assert.notEqual(s.staff.neo?.job?.kind,'deliver');
    assert.equal(s.tables[0].cleanQueued, false);
  }
});

test('플레이어가 먼저 접수한 일은 기본 일손에 밀리지 않는다', () => {
  const s = quietShift({ beforeStart: s => {
    assert.ok(dispatch(s, { type: 'staff.dayOff', id: 'luna', on: true }).ok);
  } });
  const o = orderFixture(s);
  const dirty = s.tables.find(t => t.state === 'empty');
  dirty.state = 'dirty';
  assert.ok(dispatch(s, { type: 'clean', tableNo: dirty.no }).ok);
  s.tray[0] = { id: 'ready', orderId: o.id, menuId: o.menuId };
  tick(s, 600);
  assert.equal(s.staff.neo.job.kind, 'clean');
  assert.equal(s.staff.neo.job.tableNo, dirty.no);
  assert.equal(s.orders[o.id].status, 'waiting');
  assert.equal(s.tray[0].id,'ready');
  assert.equal(s.tasks.some(t=>t.autoHall),false);
});

test('네오는 홀 자동을 켠 경우에만 홀 업무를 시작하고 새 정리 대상을 예약한다', () => {
  const locked = quietShift();locked.tables[0].state='dirty';tick(locked,1000);
  assert.notEqual(locked.staff.neo.job?.kind,'clean');assert.notEqual(locked.staff.neo.job?.kind,'deliver');assert.equal(locked.tables[0].cleanQueued,false);
  const s=neoHallShift();s.tables[0].state='dirty';
  advanceUntil(s, () => s.staff.neo.job?.kind === 'clean');
  s.tables[1].state = 'dirty';tick(s,650);
  assert.equal(s.tables[1].cleanQueued,true);
  assert.equal(s.tasks.filter(t => t.assignedTo === 'neo').length,1);
});
