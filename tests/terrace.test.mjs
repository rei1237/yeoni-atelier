import {legacyShiftShow} from './fixtures/legacy-shift-show.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHostDemo} from '../src/game/host-demo.js';
import {createGame} from '../src/game/state.js';
import {dispatch,tick} from '../src/game/engine.js';
import {serialize,deserialize} from '../src/core/save.js';
import {TEMP} from '../src/config/balance.temp.js';
import {terraceLevel,terraceOffer,performanceVenueLock} from '../src/game/terrace.js';
import {concertQuote,holdConcert} from '../src/game/fans.js';
const cmd=(s,type,args={})=>dispatch(s,{type,...args});
const fresh=()=>{const s=createHostDemo();s.gold=1e7;return s;};
test('5년판 테라스는 듀엣부터 합류한 멤버만 공연하고 매출과 인원에 맞춰 월간 공연 수입을 정한다',()=>{
 const s=createGame({edition:'five'});s.day=49;s.hostbar.open=true;s.gold=1e7;
 assert.ok(cmd(s,'terrace.expand',{level:1,confirmed:true}).ok);
 assert.match(performanceVenueLock(s),/듀엣/);
 s.roster.solv={usableFrom:50};
 assert.match(performanceVenueLock(s),/듀엣/);
 s.day=50;s.ledger.settlements.last={sales:1000000};
 assert.equal(performanceVenueLock(s),'');
 const duo=concertQuote(s);
 assert.deepEqual(new Set(duo.members),new Set(['neo','solv']));
 assert.ok(duo.gold>70000&&duo.gold<130000);
 const before=s.gold;
 assert.ok(holdConcert(s).ok);
 assert.equal(s.gold,before+duo.gold);assert.equal(holdConcert(s).ok,false);
 assert.equal(s.fans.solv,duo.fans);assert.ok(!s.fans.raven);
 for(const id of ['lune','bambi','raven'])s.roster[id]={usableFrom:s.day};
 for(const id of concertQuote(s).members)s.fans[id]=1e12;
 const full=concertQuote(s);
 assert.ok(full.gold>duo.gold&&full.gold<=265000);
 assert.ok(full.fans>duo.fans);
});
test('외부는 실내보다 비싸며 승인·잔액·중복·저장 복원으로 공사비가 이중 차감되지 않는다',()=>{
 let s=fresh();const furniture=structuredClone(s.interior.furniture),old=structuredClone(s.outdoor);
 for(let i=0;i<TEMP.TERRACE.COSTS.length;i++)assert.ok(TEMP.TERRACE.COSTS[i]>TEMP.AREA_COSTS[i]);
 assert.equal(terraceLevel(s),0);assert.equal(cmd(s,'terrace.expand',{level:1}).ok,false);
 const gold=s.gold;s.gold=0;assert.equal(cmd(s,'terrace.expand',{level:1,confirmed:true}).ok,false);s.gold=gold;
 const quote=concertQuote(s);assert.ok(cmd(s,'terrace.expand',{level:1,confirmed:true}).ok);
 assert.equal(s.gold,gold-TEMP.TERRACE.COSTS[0]);assert.equal(concertQuote(s).seats,quote.seats+12);
 assert.deepEqual(s.interior.furniture,furniture);for(const key of Object.keys(old||{}))assert.deepEqual(s.outdoor[key],old[key]);
 s=deserialize(serialize(s)).state;const paid=s.gold;
 assert.equal(cmd(s,'terrace.expand',{level:1,confirmed:true}).duplicate,true);assert.equal(s.gold,paid);
 assert.equal(terraceOffer(s).level,2);assert.ok(cmd(s,'terrace.expand',{level:2,confirmed:true}).ok);
});
test('다섯 멤버 중 누구라도 미합류·내일 합류면 월간 콘서트를 잠그고 자원을 보존한다',()=>{
 for(const missing of ['neo','solv','bambi','lune','raven']){
  const s=fresh();cmd(s,'terrace.expand',{level:1,confirmed:true});delete s.roster[missing];
  const gold=s.gold,ap=s.ap.left;assert.match(performanceVenueLock(s),/다섯/);
  assert.equal(cmd(s,'concert.hold').ok,false);assert.equal(s.gold,gold);assert.equal(s.ap.left,ap);
  s.roster[missing]={usableFrom:s.day+1};assert.match(performanceVenueLock(s),/다섯/);
 }
 const s=fresh();assert.match(performanceVenueLock(s),/테라스/);assert.equal(cmd(s,'concert.hold').ok,false);
});
test('구 저장의 진행 중 공연은 테라스가 없어도 끝나고 보상을 다시 주지 않는다',()=>{
 let s=fresh();cmd(s,'terrace.expand',{level:1,confirmed:true});assert.ok(cmd(s,'shift.start').ok);s.fever.gauge=100;
 legacyShiftShow(s);delete s.outdoor.terraceLevel;
 s=deserialize(serialize(s)).state;cmd(s,'resume');tick(s,30000);assert.equal(s.stage.activeUntil,null);
 const fans=structuredClone(s.fans);tick(s,1000);assert.deepEqual(s.fans,fans);assert.equal(terraceLevel(s),0);
});
