import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {chargeInterest} from '../src/game/calendar.js';
import {dispatch} from '../src/game/engine.js';
import {checkCreditor,interestDue,interestPrincipal,creditorView} from '../src/game/creditor.js';
import {menuPrice,regularService,serviceCredit} from '../src/game/cafe-growth.js';
import {MENUS} from '../src/data/menus.js';
import {serialize,deserialize} from '../src/core/save.js';
import {sheetHtml} from '../src/ui/sheets.js';
import {work} from '../tools/qa/cafe-career.mjs';
import {careerMonthStory} from '../src/story/career.js';

test('첫 분기에는 남은 약속액만 이자 대상이고 선납분은 즉시 반영한다',()=>{
 const s=createGame();
 assert.equal(interestPrincipal(s),200000);assert.equal(interestDue(s),4000);
 const lines=careerMonthStory(0,s).map(b=>b.t).join(' ');
 assert.match(lines,/200,000골드/);assert.match(lines,/4,000골드/);
 const ui=sheetHtml(s,{sheet:{kind:'debt'}});
 assert.match(ui,/이번 분기 남은 상환액 200,000G/);assert.match(ui,/4,000G/);
 s.gold=205000;
 const ready=sheetHtml(s,{sheet:{kind:'debt'}});
 assert.match(ready,/이달 이자 4,000G 절약/);
 assert.doesNotMatch(ready,/첫 장부/);
 const cmd={type:'debt.repay',requestId:'part',amount:150000};
 assert.ok(dispatch(s,cmd).ok);assert.ok(dispatch(s,cmd).duplicate);
 assert.equal(interestDue(s,0),1000);
 const r=chargeInterest(s,{day:4});assert.equal(r.paid,1000);
 assert.equal(chargeInterest(s,{day:4}),r);
 assert.ok(dispatch(s,{...cmd,requestId:'rest',amount:50000}).ok);
 assert.equal(interestDue(s,1),0);assert.equal(interestDue(s,3),16000);
 assert.equal(s.gold,4000);assert.equal(s.debt,99800000);
});
test('마지막 분기에는 과거 미납분을 포함한 실제 남은 빚까지 정산한다',()=>{
 const s=createGame();s.day=96;s.debt=60000100;s.repaidTotal=40000000;s.gold=70000000;
 assert.equal(creditorView(s).milestone.need,60000100);
 const rec=chargeInterest(s,{day:96});
 const closing=checkCreditor(s,23,rec);
 assert.ok(closing.milestone);assert.equal(closing.paid,60000100);
 assert.equal(s.gold,70000000-rec.due-60000100);assert.equal(s.debt,0);
 assert.equal(checkCreditor(s,23,rec),closing);
 assert.equal(s.repaidTotal,100000100);
});
test('기존 세 순 달력은 전체 잔액에 월 이자를 부과한다',()=>{
 const s=createGame();s.calendar.turnsPerMonth=3;s.calendar.totalTurns=72;
 assert.equal(interestDue(s),2000000);assert.equal(interestDue(s,18),6000000);
});
test('마감 보정은 단골 실적에서 빠지고 오늘 실적과 기존 저장의 판매가를 복원한다',()=>{
 const s=createGame({seed:613});
 dispatch(s,{type:'story.seen',id:'prologue'});work(s);
 assert.equal(regularService(s),24);
 const price=menuPrice(s,MENUS.americano),saved=deserialize(serialize(s)).state;
 assert.equal(saved.stats.regularService,24);
 delete saved.stats.regularService;
 assert.equal(menuPrice(saved,MENUS.americano),price);
 const receipt=Object.values(saved.ledger.settlements)[0];
 receipt.growth.delivered=0;
 assert.equal(regularService(saved),0);assert.ok(menuPrice(saved,MENUS.americano)<price);
});

test('부담을 줄여도 기한에 모자라면 실패하고 쉬기만 해서는 단골 실적이 쌓이지 않는다',()=>{
 const s=createGame();
 s.stats.shiftsCompleted=90;
 assert.equal(regularService(s),0);
 assert.equal(menuPrice(s,MENUS.americano),MENUS.americano.price);
 s.gold=203999;
 const r=chargeInterest(s,{day:12});
 const outcome=checkCreditor(s,2,r);
 assert.equal(outcome.shortfall,1);
 assert.equal(s.calendar.endingId,'bad');
});

test('고가 차의 가격은 상위 메뉴보다 높고 성장에 따른 차액 증가는 제한된다',()=>{
 const s=createGame();
 s.stats.regularService=2000;
 const basic=menuPrice(s,MENUS.fortune_latte),rare=menuPrice(s,MENUS.black_moon_brown_rice);
 assert.ok(rare>menuPrice(s,MENUS.white_lotus_healing));
 assert.ok(rare/basic<MENUS.black_moon_brown_rice.price/MENUS.fortune_latte.price);
});

test('완료한 접대만 단골 실적에 보태며 영업 한도를 넘기지 않는다',()=>{
 assert.equal(serviceCredit(19,[{hostFee:0},{}]),19);
 assert.equal(serviceCredit(19,[{hostFee:7000}]),23);
 assert.equal(serviceCredit(23,[{hostFee:10},{hostFee:999999}]),24);
});
