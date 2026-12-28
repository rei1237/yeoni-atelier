import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/game/state.js';
import { dispatch, tick } from '../src/game/engine.js';
import { browserStorage, deserialize, loadGame, memoryStorage, resetSave, serialize } from '../src/core/save.js';
import { createSaveSlot } from '../src/ui/save-slot.js';

test('카페 필수 항목과 진행 중인 장면이 손상되면 원본을 남기고 이어하기를 멈춘다', () => {
  const store = memoryStorage();
  for (const broken of [
    { roster:null }, { interior:null }, { ledger:null }, { stock:[] }, { gold:null },
    { mode:'shift',shift:null }, { mode:'hunt',hunt:null }, { mode:'settlement',lastSettlement:null },
    { mode:'shift',shift:{} }, { mode:'hunt',hunt:{ elapsedMs:null } },
    { outfits:{ owned:{} } },
  ]) {
    const original = JSON.stringify({ ...createGame(), ...broken });
    store.setItem('game', original);
    assert.equal(loadGame(store, 'game').ok, false);
    assert.equal(store.getItem('game'), original);
  }
});

test('영업 중에 중단된 공연에서 이어하면 주문 시간은 직접 계속하기 전까지 흐르지 않는다', () => {
  const game = createGame();
  assert.ok(dispatch(game, { type:'shift.start' }).ok);
  tick(game, 3000);
  assert.ok(dispatch(game, { type:'session.open', kind:'performance' }).ok);
  const { state } = deserialize(serialize(game));
  assert.equal(state.activity, null);
  assert.equal(state.paused, true);
  tick(state, 15000);
  assert.equal(state.shift.elapsedMs, game.shift.elapsedMs);
  assert.ok(dispatch(state, { type:'resume' }).ok);
  tick(state, 1000);
  assert.equal(state.shift.elapsedMs, game.shift.elapsedMs + 1000);
});

test('다른 탭에서 만든 저장이나 확인 후 바뀐 기록은 새 게임·초기화 대상으로 쓰지 않는다', async () => {
  const store = memoryStorage(), slot = createSaveSlot(store, 'game', null);
  const empty = slot.snapshot();
  store.setItem('game', serialize(createGame()));
  await slot.acquire();
  assert.equal(slot.matches(empty), false);
  const confirmed = slot.snapshot();
  assert.ok(slot.matches(confirmed));
  slot.release();
  const newer = serialize(createGame({seed:42}));
  store.setItem('game', newer);
  await slot.acquire();
  assert.equal(slot.matches(confirmed), false);
  assert.equal(store.getItem('game'), newer);
});

test('기기에 빈 공간이 없어도 이미 저장된 카페를 읽을 수 있다', t => {
  const storage = memoryStorage();
  storage.setItem('game', serialize(createGame()));
  storage.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
  Object.defineProperty(globalThis, 'localStorage', { configurable:true, value:storage });
  assert.ok(loadGame(browserStorage(), 'game').ok);
});

test('실행 중 저장소 접근이 막혀도 읽기·초기화 성공으로 처리하지 않는다', () => {
  const denied = () => { throw new DOMException('denied', 'SecurityError'); };
  const store = { getItem:denied, removeItem:denied };
  const result = loadGame(store, 'game');
  assert.equal(result.ok, false);
  assert.ok(!result.empty);
  assert.equal(resetSave(store, 'game', { confirmed:true }).ok, false);
});
