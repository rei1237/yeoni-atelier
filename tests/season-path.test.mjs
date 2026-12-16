import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {TEMP} from '../src/config/balance.temp.js';
import {seasonPlan,gardenPage} from '../src/ui/garden-life.js';
import {farmSheet} from '../src/ui/farm.js';
import {installment} from '../src/ui/sheets.js';
import {dispatch} from '../src/game/engine.js';

test('달력별 마지막 순 다음에 계절이 바뀌고 수첩과 첫 씨앗이 함께 바뀐다',()=>{
 for(const turns of [3,4]){
  const s=createGame();s.ledger.story.m1=true;s.farm.xp=1000;
  s.calendar.turnsPerMonth=turns;s.day=3*turns;
  assert.equal(seasonPlan(s).left,1);
  s.day++;
  const plan=seasonPlan(s);
  assert.equal(plan.season,'summer');assert.equal(plan.left,3*turns);
  const book=gardenPage(s,{farmTab:3});
  assert.ok(book.indexOf('여름 · 이번 계절')<book.indexOf('<h3>봄'));
  const html=farmSheet(s,{});
  assert.match(html,/class="crop-card selected"[^>]*data-id="berry"/);
  s.day=9*turns+1;s.farm.xp=0;
  assert.match(gardenPage(s,{farmTab:3}),/밤이슬 꽃 · 첫 수확 필요<\/small><b>농장 Lv.5/);
 }
});

test('분기 상환은 남은 목표와 재료비를 확인하고 기존 상환 원장으로 한 번만 처리한다',()=>{
 const s=createGame();s.day=12;s.gold=10000;
 const amount=installment(s);
 assert.equal(amount,s.gold-TEMP.KEEP_FOR_INGREDIENTS_HINT);
 const cmd={type:'debt.repay',amount,requestId:'quarter-test'};
 assert.ok(dispatch(s,cmd).ok);assert.ok(dispatch(s,cmd).duplicate);
 assert.equal(s.gold,TEMP.KEEP_FOR_INGREDIENTS_HINT);
 assert.equal(installment(s),0);
 s.gold=1e6;
 assert.equal(installment(s),200000-amount);
 s.calendar.turnsPerMonth=3;
 assert.equal(installment(s),0);
});
