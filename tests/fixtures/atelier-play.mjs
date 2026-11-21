// 분기 직전의 분리된 검수 저장. 제품 화면 또는 일반 저장에서는 쓰지 않는다.
import { createGame } from '../../src/game/state.js';
import { createHostDemo } from '../../src/game/host-demo.js';
import { dispatch, tick } from '../../src/game/engine.js';
import { GUIDES } from '../../src/ui/tutorials.js';
import { pendingStory } from '../../src/game/calendar.js';

export function endingFixture(id) {
  const state = createGame({ dev: true, seed: 5413 });
  // 근접·연장 결말은 3순 달력의 저장에서만 도달한다.
  if (['close', 'extend'].includes(id)) Object.assign(state.calendar, { turnsPerMonth: 3, totalTurns: 72 });
  state.day = state.calendar.totalTurns;
  state.debt = ({ clear: 0, grand: 0, close: 1000, extend: state.startingDebt, bad: state.startingDebt })[id];
  state.gold = state.startingDebt;
  state.repaidTotal = state.startingDebt - state.debt;
  if (id === 'grand') state.affinity.neo = 1500;
  state.tutorials = Object.fromEntries(Object.keys(GUIDES).map(key=>[key,true]));
  if (!dispatch(state, {type:'shift.start'}).ok) throw Error('검수용 마지막 영업 시작 실패');
  state.shift.nextSpawnAt = Number.MAX_SAFE_INTEGER;
  state.shift.scriptIndex = 99;
  tick(state, state.shift.durationMs);
  return state;
}

export function summerFarmFixture(day=13) {
  const state = createHostDemo();
  state.meta.devData=true;
  state.day = day;
  state.gold = 50_000;
  state.tutorials = Object.fromEntries(Object.keys(GUIDES).map(key=>[key,true]));
  state.ledger.story['visit:farm']=true;
  for(let i=0;i<24 && pendingStory(state);i++) dispatch(state,{type:'story.seen',id:pendingStory(state)});
  state.stock.tea=0;
  return state;
}
