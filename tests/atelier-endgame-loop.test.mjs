import {legacyShiftShow} from './fixtures/legacy-shift-show.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { endingFixture, summerFarmFixture } from './fixtures/atelier-play.mjs';
import { dispatch, tick } from '../src/game/engine.js';
import { serialize, deserialize } from '../src/core/save.js';
import { farmOrder } from '../src/game/farm-order.js';
import { farmSheet } from '../src/ui/farm.js';
import { stagePerformers, stagePower } from '../src/game/fans.js';

const reload = s => deserialize(serialize(s)).state;
function run(s, type, args={}) {
  const result = dispatch(s, {type,...args});
  assert.ok(result.ok, type + ' ' + (result.reason || ''));
  return result;
}
for (const id of ['grand','clear','close','extend','bad']) {
  test(id+' 마지막 결산과 구버전 저장 복구 후 농장·사냥·영업·방어를 이어 간다',()=>{
    let state=endingFixture(id);
    run(state,'settlement.close');
    const record=state.calendar.endedDebt;
    assert.equal(state.calendar.endingId,id);
    assert.equal(dispatch(state,{type:'postgame.open'}).ok,false);
    run(state,'story.seen',{id:'ending:'+id});
    state.version=2; // 자유 플레이 선택이 없던 결말 완료 저장
    state=reload(state);
    assert.equal(state.calendar.endingId,id);
    assert.equal(state.calendar.endedDebt,record);
    assert.ok(state.ledger.story['ending:'+id]);
    run(state,'postgame.open');
    const firstDay=state.calendar.freePlayDay;
    run(state,'postgame.open');
    assert.equal(state.calendar.freePlayDay,firstDay);
    if(!state.gold)run(state,'farm.order');
    run(state,'farm.plant',{cropId:'wheat',index:0});
    run(state,'hunt.start');
    run(state,'hunt.retreat');
    run(state,'hunt.finish');
    run(state,'shift.start');
    const elapsed=state.shift.elapsedMs;
    run(state,'session.open',{kind:'defense'});
    tick(state,122000);
    assert.equal(state.shift.elapsedMs,elapsed);
    state=reload(state);
    assert.ok(state.calendar.freePlay);
    assert.equal(state.calendar.endingId,id);
    assert.equal(state.calendar.endedDebt,record);
    assert.equal(state.calendar.freePlayDay,firstDay);
    assert.equal(state.activity.kind,'defense');
    run(state,'session.close',{sessionId:state.activity.id});
  });
}
test('여름에 심을 씨앗을 보여 주고 레벨 상승·저장 복원 뒤에도 같은 재료를 한 번 납품한다',()=>{
  let state=summerFarmFixture();
  state.day=15;
  state.farm.xp=52;
  const original=farmOrder(state);
  assert.equal(original.id,'tea');
  const sheet=farmSheet(state,{farmCrop:'wheat'});
  assert.match(sheet,/data-action="farm.plant" data-index="0" data-id="tea"/);
  const gold=state.gold;
  assert.equal(dispatch(state,{type:'farm.order'}).ok,false);
  assert.equal(state.gold,gold);
  state.farm.plots[0]={id:'fixture-tea',cropId:'tea',growth:1,careTurns:1};
  run(state,'farm.harvest',{index:0,cropInstanceId:'fixture-tea'});
  state=reload(state);
  assert.equal(farmOrder(state).id,original.id);
  run(state,'farm.order');
  assert.equal(state.stock.tea,2);
  assert.equal(state.gold,gold+original.gold);
  state=reload(state);
  assert.equal(dispatch(state,{type:'farm.order'}).ok,false);
  assert.equal(state.stock.tea,2);
});
test('공연은 착용 의상을 반영하고 재개·마감 뒤 팬 합계를 다시 더하지 않는다',()=>{
  let state=summerFarmFixture();
  const who='solv', outfit=state.outfits.equipped[who].outfit;
  const performers=stagePerformers(state), dressed=stagePower(state,performers);
  run(state,'outfit.equip',{who,slot:'outfit',itemId:null});
  assert.ok(dressed>stagePower(state,performers));
  run(state,'outfit.equip',{who,slot:'outfit',itemId:outfit});
  run(state,'terrace.expand',{level:1,confirmed:true});
  run(state,'shift.start');
  assert.ok(dispatch(state,{type:'stage.perform'}).ok);
  run(state,'session.close',{sessionId:state.activity.id});
  state.fever.gauge=100; // 지명·서빙을 마쳐 공연 직전인 픽스처
  const stage=legacyShiftShow(state);
  assert.equal(stage.power,dressed);
  tick(state,12000);
  state=reload(state);
  run(state,'resume');
  tick(state,18000);
  const fans={...state.fans},gain=Object.values(fans).reduce((a,b)=>a+b,0);
  assert.ok(gain>0);
  assert.equal(state.shift.stageFans,gain);
  tick(state,state.shift.durationMs);
  assert.equal(state.lastSettlement.stageFans,gain);
  assert.deepEqual(state.fans,fans);
});
