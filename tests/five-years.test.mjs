import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,recruitables} from '../src/game/state.js';
import {dispatch} from '../src/game/engine.js';
import {dateLabel,advanceTurn,pendingStory} from '../src/game/calendar.js';
import {quarterly} from '../src/game/term.js';
import {checkCreditor,creditorView,interestPrincipal,interestDue,isLegacyTerm} from '../src/game/creditor.js';
import {currentLetter,stampCount,postLetter,dispatchLetter} from '../src/game/postmarks.js';
import {prologueFor} from '../src/story/prologue.js';
import {careerMonthStory} from '../src/story/career.js';
import {fiveYearEnding} from '../src/story/riverside.js';
import {ENDINGS} from '../src/story/months.js';
import {sheetHtml} from '../src/ui/sheets.js';
import {serialize,deserialize} from '../src/core/save.js';
import {TEMP} from '../src/config/balance.temp.js';
const fresh=()=>createGame({edition:'five',dev:true,seed:613});
const load=s=>deserialize(serialize(s)).state;

test('통합판은 5년 60개월을 운영하고 초판 180순·72순·96주 기록과 분리된다',()=>{
 const s=load(fresh());
 assert.match(prologueFor(s.calendar).find(b=>b.campaignNotice).t,/60개월/);
 assert.ok(quarterly(s));assert.equal(s.calendar.totalTurns,180);assert.equal(s.calendar.turnsPerMonth,3);
 assert.ok(!isLegacyTerm(s));assert.ok(recruitables(s).every(r=>!r.devOnly));
 assert.match(dateLabel(s,1),/1년차 3월.*상순/);assert.match(dateLabel(s,180),/5년차 2월.*하순/);
 const old=createGame();
 assert.equal(load(old).calendar.totalTurns,96);
 for(const n of [72,180]){
  Object.assign(old.calendar,{turnsPerMonth:3,totalTurns:n});const copy=load(old);
  assert.equal(copy.calendar.totalTurns,n);assert.ok(!quarterly(copy));assert.equal(isLegacyTerm(copy),n===180);
  assert.equal(interestPrincipal(copy),copy.debt);
  assert.equal(currentLetter(copy),null);
 }
});

test('다섯 해 월별 60편이 겹치지 않고 기한과 마지막 영업일을 정확히 안내한다',()=>{
 const s=fresh(),all=Array.from({length:60},(_,i)=>careerMonthStory(i,s));
 assert.equal(new Set(all.map(scene=>scene[0].chapter[1])).size,60);
 for(const scene of all)assert.ok(scene.length>=4&&scene.slice(1).every(b=>b.t&&!/undefined|NaN/.test(b.t)));
 assert.match(all[0].map(b=>b.t).join(''),/다섯 해/);
 assert.doesNotMatch([0,9,11].flatMap(i=>all[i]).map(b=>b.t).join(''),/두 해|행동력 2/);
 assert.match(all.at(-1).at(-1).t,/180번째/);assert.equal(careerMonthStory(60,s),null);
 assert.match(careerMonthStory(23,createGame()).at(-1).t,/96번째/);
});

test('분기 상환은 유예와 재료비를 보장하며, 이월이 다음 이자 한도를 키우지 않는다',()=>{
 const s=fresh();s.gold=12500;
 const bill=checkCreditor(s,2,{added:0});
 assert.equal(s.gold,TEMP.KEEP_FOR_INGREDIENTS_HINT);assert.equal(bill.paid,12000);assert.equal(bill.shortfall,48000);
 assert.equal(s.calendar.ended,false);assert.deepEqual(checkCreditor(s,2,{added:0}),bill);assert.equal(s.repaidTotal,12000);
 assert.equal(interestPrincipal(s,3),140000);
 assert.equal(interestDue(s,3),2800);
 s.day=64;assert.equal(creditorView(s).milestone.target,7000000);
 assert.doesNotMatch(sheetHtml(s,{sheet:{kind:'debt'}}),/가게를 내/);
 s.day=180;s.gold=s.debt+300;
 const last=checkCreditor(s,59,{added:0});assert.ok(last.milestone);assert.equal(s.debt,0);assert.equal(s.gold,300);
 s.day++;advanceTurn(s);assert.equal(s.calendar.endingId,'clear');assert.equal(pendingStory(s),'ending:clear');
});

test('서빙과 마을 활동은 계절별로 계산되며 저장과 장면 재생 시 도장이 중복되지 않는다',()=>{
 let s=fresh();s.stats.served=200;s.farm.harvests=10;
 assert.ok(dispatch(s,{type:'story.seen',id:'m0'}).ok);assert.equal(currentLetter(s).served,0);
 s.stats.served+=108;assert.equal(currentLetter(s).route,'cafe');
 s.farm.harvests+=2;s=load(s);assert.equal(currentLetter(s).route,'harvest');
 assert.ok(dispatch(s,{type:'story.seen',id:'m0'}).duplicate);
 s.day=10;advanceTurn(s);postLetter(s);assert.equal(stampCount(s),1);assert.equal(s.calendar.postmarks[0].route,'harvest');
 dispatchLetter(s,3);assert.equal(currentLetter(s).served,0);
 s.day=19;advanceTurn(s);assert.equal(stampCount(s),1);assert.equal(s.calendar.postmarks[1].route,null);
 assert.ok(sheetHtml(s,{sheet:{kind:'postmarks'}}).includes('보내지 못한 편지'));
});

test('마을 활동·카페와 함께한 스무 계절이 엔딩에 반영되고 자유 플레이 중에도 보존된다',()=>{
 const s=fresh(),base=ENDINGS.grand.beats;
 for(let i=0;i<20;i++){
  dispatchLetter(s,i*3);const p=currentLetter(s);
  assert.equal(p.left,9);
  s.stats.served+=p.target;s.stats.huntBosses=(s.stats.huntBosses||0)+4;
  s.farm.harvests+=20;s.ledger.rewards['performance:'+i]={};s.ledger.rewards['performance:extra'+i]={};
  s.day+=9;advanceTurn(s);
 }
 assert.equal(stampCount(s),20);
 const beats=fiveYearEnding(s,base);
 assert.ok(beats.some(b=>b.t?.includes('강 양쪽')));assert.equal(beats.at(-1),base.at(-1));
 assert.equal(fiveYearEnding(createGame(),base),base);
 assert.deepEqual(fiveYearEnding(load(s),base),beats);
 s.day+=9;advanceTurn(s);assert.equal(stampCount(s),20);
});

test('회상은 첫날 상환액과 그 달에 함께한 동료를 보존하고 재생 가능한 달만 보여 준다',()=>{
 const s=fresh();
 dispatch(s,{type:'story.seen',id:'m0'});
 const first=careerMonthStory(0,s);
 s.day=80;s.repaidTotal=50000000;s.debt=50000000;
 assert.deepEqual(careerMonthStory(0,s),first);
 s.roster.moka={usableFrom:79};
 assert.ok(!careerMonthStory(25,s).some(b=>b.s==='moka'));
 s.roster.moka.usableFrom=10;
 assert.ok(careerMonthStory(25,s).some(b=>b.s==='moka'));
 const a=sheetHtml(s,{sheet:{kind:'postmarks'}});
 assert.equal(a.match(/data-action="postmarks.read"/g)?.length,1);
 assert.equal(careerMonthStory(-1,s),null);assert.equal(careerMonthStory(80,s),null);
});
