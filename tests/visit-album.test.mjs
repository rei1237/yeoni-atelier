import test from 'node:test';
import assert from 'node:assert/strict';
import {fortuneSheet} from '../src/ui/fortune-sheet.js';
import {visitStaffing} from '../src/ui/staffing.js';
import {createGame} from '../src/game/state.js';
import {farmSheet} from '../src/ui/farm.js';
import {dispatch} from '../src/game/engine.js';
import {pendingStory} from '../src/game/calendar.js';

test('개발 수첩은 선택한 자리에 오늘의 한 장만 드러낸다',()=>{
 const date=new Date(2026,11,14,12);
 const ui={expeditionVisit:'fortune',fortuneBirth:'1991-09-08'};
 const markup=fortuneSheet(ui,date);
 assert.equal(markup.match(/data-action="fortune.flip"/g).length,3);
 assert.doesNotMatch(markup,/illustrated\/tarot\//);
 const normal=fortuneSheet({...ui,expeditionVisit:null,fortuneFlip:true},date);
 const image=normal.match(/illustrated\/tarot\/\d+\.webp/)[0];
 for(const slot of ['0','1','2']){
  const view=fortuneSheet({...ui,fortuneFlip:slot},date);
  assert.equal(view.match(/illustrated\/tarot\/\d+\.webp/g).length,1);
  assert.ok(view.includes(image));
  assert.equal(view.split('fortune-card is-open')[0].split('fortune-card turned').length-1,Number(slot));
  assert.doesNotMatch(view,/data-action="fortune.flip"/);
  assert.match(view,/원정 축복은 별도로/);
 }
 assert.equal(fortuneSheet({},date).match(/data-action="fortune.flip"/g).length,1);
});
test('직원 배치에는 실제 동료만, 방문 농장에만 선택 작물 성장률을 보인다',()=>{
 const state=createGame({dev:true,seed:613});
 const roster=visitStaffing(state);
 assert.match(roster,/shift-portrait luna_sis/);
 assert.match(roster,/data-id="neo"/);
 assert.doesNotMatch(roster,/data-id="seohanbi"/);
 state.ledger.story.prologue=true;
 state.day=12;state.stats.shiftsCompleted=2;
 for(let i=0;i<30&&pendingStory(state);i++)dispatch(state,{type:'story.seen',id:pendingStory(state)});
 assert.ok(dispatch(state,{type:'farm.plant',index:0,cropId:'wheat'}).ok);
 assert.match(farmSheet(state,{expeditionVisit:'farm'}),/id="turn-growth"/);
 assert.doesNotMatch(farmSheet(state,{}),/id="turn-growth"/);
});
