import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {createHostDemo} from '../src/game/host-demo.js';
import {serialize,deserialize} from '../src/core/save.js';
import {rhythmCommand} from '../src/game/rhythm.js';
import {tacticsCommand} from '../src/game/tactics.js';
import {chartFor,PERFORMANCE_TRACKS} from '../src/data/rhythm-charts.js';
import {QUARTET_TRACK} from '../src/data/quartet.js';
import {villageOffer,villageQuote} from '../src/game/village-bonus.js';
import {villagePreview,villageBreakdown} from '../src/ui/village-bonus.js';

function sales(s){
 s.ledger.settlements={old:{sales:900},a:{sales:2_000_000,hostFees:900_000},b:{sales:3_000_000,baseTips:777_777},c:{sales:4_000_000,result:50}};
 return s;
}
function perform(s,{songId='yeoni-01',monthly=false,miss=false}={}){
 s.activity={kind:'performance',id:'show',monthly};
 const cmd=(type,args)=>rhythmCommand(s,{type:'rhythm.'+type,sessionId:'show',...args});
 const {performanceSessionId}=cmd('begin',{songId,difficulty:'easy'});
 assert.ok(performanceSessionId);
 const chart=chartFor(songId,'easy');
 const events=miss?[]:chart.notes.flatMap(n=>[{kind:'down',lane:n.lane,t:n.at},{kind:'up',lane:n.lane,t:n.end??n.at+24}]).sort((a,b)=>a.t-b.t);
 const args={events,playedUntil:chart.end,performanceSessionId};
 const {receipt}=cmd('finish',args);
 const gold=s.gold;
 assert.deepEqual(cmd('finish',args).receipt,receipt);
 assert.equal(s.gold,gold);
 return receipt;
}
function defend(s,level,gate,practice=false){
 s.activity={kind:'defense',id:'defend'};
 s.defenseProgress??={highest:0};
 s.defenseProgress.highest=Math.max(s.defenseProgress.highest,level-1);
 const cmd=(type,args)=>tacticsCommand(s,{type:'tactics.'+type,sessionId:'defend',runId:s.activity.battle?.runId,...args});
 assert.ok(cmd('prepare',{level,map:'cafe',practice}).ok);
 const b=s.activity.battle;
 assert.ok(cmd('launch').ok);
 b.schedule=[];b.gate=gate;
 const {receipt}=cmd('tick',{ms:100}),gold=s.gold;
 assert.deepEqual(cmd('settle').receipt,receipt);
 assert.equal(s.gold,gold);
 return receipt;
}

test('마을 사례금은 정규 영업 최근 세 건의 매출만 반영하고 성과별 4~8%를 미리 알린다',()=>{
 const s=createGame({edition:'five'});
 assert.match(villagePreview(s,'performance'),/카페 매출/);
 assert.equal(perform(s).gold,180);
 s.ledger.settlements={a:{sales:12000},b:{sales:0}};
 assert.equal(villageOffer(s,'performance').average,6000);
 sales(s);
 const offer=villageOffer(s,'performance');
 assert.equal(offer.average,3_000_000);
 assert.equal(villageQuote(offer,'performance',{score:549999}),null);
 assert.equal(villageQuote(offer,'performance',{score:550000}).amount,120000);
 assert.equal(villageQuote(offer,'performance',{score:963000}).amount,230100);
 assert.equal(villageQuote(offer,'performance',{score:1000000}).amount,240000);
 assert.match(villagePreview(s,'performance'),/55만 점 이상.*3,000,000G.*4~8%.*120,000G~240,000G/);
 assert.match(villagePreview(s,'defense',20),/7~8%/);
 for(let level=1;level<=20;level++){
  const amounts=Array.from({length:6},(_,i)=>villageQuote(offer,'defense',{level,gate:i+1}).amount);
  assert.ok(amounts.every((n,i)=>n>=120000&&n<=240000&&(!i||n>amounts[i-1])));
  if(level>1)assert.ok(amounts[0]>villageQuote(offer,'defense',{level:level-1,gate:1}).amount);
 }
});

test('5년판 공연·방어가 각각 한 번만 정산되고 재전송·저장·다른 난이도에서 중복되지 않는다',()=>{
 let s=sales(createGame({edition:'five'}));
 assert.ok(!perform(s,{miss:true}).village);
 assert.ok(!defend(s,1,0).village);
 let gold=s.gold;
 const show=perform(s);
 assert.equal(show.village.amount,240000);assert.equal(show.gold,240180);
 const victory=defend(s,1,1);
 assert.equal(victory.village.amount,120000);
 assert.equal(victory.gold,victory.base+victory.first+victory.merit+120000);
 assert.equal(s.gold,gold+show.gold+victory.gold);
 assert.match(villageBreakdown(victory.village),/120,000G 포함.*3,000,000G × 4%/);
 s=deserialize(serialize(s)).state;
 assert.match(villagePreview(s,'defense',20),/받았어요/);
 assert.match(villagePreview(s,'performance'),/받았어요/);
 gold=s.gold;
 const repeat=defend(s,20,6);
 assert.ok(!repeat.village);
 assert.equal(perform(s,{songId:PERFORMANCE_TRACKS.find(t=>t.id!=='yeoni-01').id}).gold,180);
 assert.equal(s.gold,gold+repeat.gold+180);
 s.day++;
 assert.equal(defend(s,20,6).village.amount,240000);
 assert.equal(perform(s).village.amount,240000);
});

test('초대 연습, 연습 방어, 월간 행사, 기존 판본은 마을 사례금을 주거나 횟수를 쓰지 않는다',()=>{
 const s=sales(createGame({edition:'five',dev:true}));
 const practice=perform(s,{songId:QUARTET_TRACK.id});
 assert.equal(practice.practice,true);assert.equal(practice.gold,0);
 assert.equal(defend(s,1,6,true).gold,0);
 assert.ok(perform(s).village);assert.ok(defend(s,1,6).village);
 const monthly=sales(createHostDemo());monthly.outdoor={terraceLevel:1};monthly.calendar.edition='five';
 const concert=perform(monthly,{monthly:true,songId:'dest1nova-20'});
 assert.ok(concert.monthly);assert.ok(!concert.village);assert.ok(perform(monthly).village);
 const old=sales(createGame());assert.equal(villagePreview(old,'performance'),'');
 assert.equal(perform(old).gold,180);assert.ok(!defend(old,20,6).village);
});
