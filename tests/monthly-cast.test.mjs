import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/game/state.js';
import { dispatch } from '../src/game/engine.js';
import { recruitView } from '../src/game/economy.js';
import { MONTHLY_CAST } from '../src/data/monthly-cast.js';
import { DEST1NOVA_CAST } from '../src/data/dest1nova-cast.js';
import { AREAS } from '../src/data/layout.js';
import { validateLayout } from '../src/game/space.js';
import { serialize, deserialize } from '../src/core/save.js';

test('월별·데스티노바 초대는 1회 영입, 놓치면 다음 달 다시 열린다', () => {
  for (const c of [...MONTHLY_CAST, ...DEST1NOVA_CAST]) {
    let s = createGame();
    assert.equal(dispatch(s, { type: 'recruit.complete', id: c.id }).ok, false);
    const month = c.condition.month || c.month;
    const day = 1 + ((month + 9) % 12) * 4;
    s.day = day + 48*((c.condition.year||1)-1); unlock(s);
    assert.equal(recruitView(s).find(v => v.id === c.id).status, 'available');
    assert.ok(dispatch(s, { type: 'recruit.complete', id: c.id }).ok);
    const stock = structuredClone(s.stock);
    assert.equal(dispatch(s, { type: 'recruit.complete', id: c.id }).ok, false);
    assert.deepEqual(s.stock, stock);
    assert.equal(dispatch(s, { type: 'cast.story', id: c.id }).ok, false);
    s.day++;
    assert.ok(dispatch(s, { type: 'cast.story', id: c.id }).ok);
    s = deserialize(serialize(s)).state;
    assert.ok(s.roster[c.id]); assert.ok(s.ledger.story[`cast:${c.id}`]);
    const later = createGame(); later.day = day + 4*((c.condition.year||1)-1)*12 + 4; unlock(later);
    // 윤달·무성·서한비는 퀘스트·조우로 열리므로 달과 무관하다
    if (!['yun', 'museong', 'seohanbi'].includes(c.id)) assert.equal(recruitView(later).find(v => v.id === c.id).status, 'available', '놓친 초대가 다음 달 다시 온다');
  }
});
test('영입된 접대 동료는 3명씩 배치해 가게 안의 통로에서 출근한다', () => {
  const s = createGame();
  for (const c of [...MONTHLY_CAST, ...DEST1NOVA_CAST]) {
    s.day = 1 + (((c.condition.month||c.month) + 9) % 12) * 4 + 48*((c.condition.year||1)-1);unlock(s);
    assert.ok(dispatch(s, { type: 'recruit.complete', id: c.id }).ok);
  }
  s.day = 180; s.hostbar.open = true;
  s.interior.areas=AREAS.map(a=>a.id);
  const ids=Object.keys(s.roster);
  for(let i=0;i<ids.length;i+=3){
    const selected=ids.slice(i,i+3),day=structuredClone(s);day.staffing={selected};
    assert.ok(dispatch(day, { type: 'shift.start' }).ok);assert.ok(validateLayout(day.interior.furniture, []).ok);
    for (const id of selected) {
      assert.ok(day.staff[id]);
      assert.ok(day.staff[id].x >= 0 && day.staff[id].x < 12 && day.staff[id].y >= 0 && day.staff[id].y < 16);
    }
    assert.equal(Object.keys(day.staff).length,selected.length+3);
  }
});
test('개별 능력치·이야기가 다르고 새 게임의 활동 명단은 네오만이다', () => {
  assert.deepEqual(Object.keys(createGame().roster), ['neo']);
  assert.equal(new Set(MONTHLY_CAST.map(c => JSON.stringify(c.stats))).size, 4);
  for (const c of MONTHLY_CAST) { assert.ok(c.profile && c.meetEvent.lines.length && c.followup.lines.length); }
});

test('데스티노바는 운영 첫해 초대와 낮춘 네오 인연 문턱으로 순차 합류할 수 있다',()=>{
 const expected={solv:[7,20],bambi:[9,35],lune:[11,50],raven:[1,65]};
 for(const c of DEST1NOVA_CAST){
  assert.deepEqual([c.condition.month,c.condition.neoAffinity],[...expected[c.id]]);assert.equal(c.condition.year,1);
  const s=createGame();s.hostbar.open=true;s.day=1+((c.condition.month+9)%12)*4;s.affinity.neo=c.condition.neoAffinity-1;
  assert.equal(recruitView(s).find(v=>v.id===c.id).status,'locked');s.affinity.neo++;
  assert.equal(recruitView(s).find(v=>v.id===c.id).status,'available');
 }
});

function unlock(s){s.hostbar.open=true;s.yunQuest={gold:10000,moonstone:0,status:'complete'};s.museongEncounter=true;s.affinity.neo=500;s.farm.xp=9999;s.stats.longestHuntMs=300000;s.stats.huntBosses=3;for(const n of [30,40,50,70,100])s.ledger.story['hanbi:'+n]=true;}
