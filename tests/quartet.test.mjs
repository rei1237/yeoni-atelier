import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveObjectURL} from 'node:buffer';
import {quartetURL} from '../src/audio/quartet.js';
import {QUARTET_TRACK,quartetReady,quartetTime,scoreBars} from '../src/data/quartet.js';
import {chartFor,PERFORMANCE_TRACKS,DIFFICULTIES} from '../src/data/rhythm-charts.js';
import {createGame} from '../src/game/state.js';
import {createHostDemo} from '../src/game/host-demo.js';
import {dispatch} from '../src/game/engine.js';
import {replayPerformance} from '../src/game/rhythm.js';
import {serialize,deserialize} from '../src/core/save.js';

const songId=QUARTET_TRACK.id;
const perfect=chart=>chart.notes.flatMap(n=>[
 {kind:'down',lane:n.lane,t:n.at},{kind:'up',lane:n.lane,t:n.end??n.at+50}
]).sort((a,b)=>a.t-b.t);

test('합동 무대는 기존 선곡표와 분리되고 세 난이도 모두 두 엄지로 끝까지 연주할 수 있다',()=>{
 assert.ok(!PERFORMANCE_TRACKS.some(t=>t.id===songId));
 assert.equal(chartFor(songId,'monthly'),null);
 assert.ok(scoreBars.every(row=>row.slice(1).every(line=>line.length===8)));
 let count=0;
 for(const level of Object.keys(DIFFICULTIES)){
  const chart=chartFor(songId,level);
  assert.deepEqual(chart.sections.slice(0,4).map(s=>s.member),QUARTET_TRACK.members);
  assert.equal(chart.notes[0].at,quartetTime(0));
  assert.ok(chart.end<QUARTET_TRACK.duration);
  assert.ok(chart.notes.length>count);count=chart.notes.length;
  assert.ok(chart.notes.some(n=>n.end));
  assert.ok(chart.notes.some((n,i)=>i&&chart.notes[i-1].at===n.at));
  const held=new Set(),log=perfect(chart);
  for(const e of log){
   const hand=Math.floor(e.lane/2);
   if(e.kind==='down'){assert.ok(!held.has(hand));held.add(hand)}
   else assert.ok(held.delete(hand));
  }
  const result=replayPerformance(chart,log);
  assert.equal(result.score,1000000);assert.equal(result.maxCombo,chart.units);
  const hold=chart.notes.find(n=>n.end);
  const early=log.find(e=>e.kind==='up'&&e.lane===hold.lane&&e.t===hold.end);
  early.t=hold.at+100;
  assert.equal(replayPerformance(chart,log.sort((a,b)=>a.t-b.t)).counts.Miss,1);
 }
});

test('로컬 합성 음원은 스테레오이며 카운트인·각 파트·끝 화음이 악보 길이에 들어간다',async()=>{
 const first=quartetURL(),second=quartetURL();
 try{
  URL.revokeObjectURL(first);
  const blob=resolveObjectURL(second),wav=await blob.arrayBuffer();
  assert.equal(blob.type,'audio/wav');
  assert.equal(Buffer.from(wav,0,4).toString(),'RIFF');
  const view=new DataView(wav),rate=view.getUint32(24,true);
  assert.equal(view.getUint16(22,true),2);
  assert.equal(view.getUint16(34,true),16);
  assert.equal(view.getUint32(40,true),wav.byteLength-44);
  assert.equal((wav.byteLength-44)/4/rate*1000,QUARTET_TRACK.duration);
  const pcm=new Int16Array(wav,44);
  for(const ms of [0,...chartFor(songId,'normal').sections.map(s=>s.at),quartetTime(scoreBars.length)]){
   const start=ms*rate/1000*2;
   assert.ok(pcm.subarray(start,start+rate).some(x=>Math.abs(x)>1000));
  }
 }finally{URL.revokeObjectURL(second)}
});

function perform(s){
 const {id:sessionId}=dispatch(s,{type:'session.open',kind:'performance'});
 const difficulty='normal',chart=chartFor(songId,difficulty);
 const start=dispatch(s,{type:'rhythm.begin',sessionId,songId,difficulty,practice:false});
 assert.ok(start.ok);
 const finish={type:'rhythm.finish',sessionId,performanceSessionId:start.performanceSessionId,
  playedUntil:chart.end,events:perfect(chart)};
 assert.equal(dispatch(s,{...finish,playedUntil:chart.end-1}).ok,false);
 const result=dispatch(s,finish);
 assert.ok(result.ok);
 assert.equal(dispatch(s,finish).duplicate,true);
 return result.receipt;
}

test('초대 연습은 결과만 보여 주고 금화·영입·추천 손님·도장·정식 기록을 바꾸지 않는다',()=>{
 const s=createGame(),before=structuredClone(s);
 assert.ok(!quartetReady(s));
 const receipt=perform(s);
 assert.equal(receipt.practice,true);assert.equal(receipt.gold,0);
 assert.equal(receipt.score,1000000);assert.equal(receipt.record,false);
 for(const key of ['gold','debt','roster','fans','encores','ap','wordOfMouth','performanceRecords','ledger'])
  assert.deepEqual(s[key],before[key],key);
 assert.equal(deserialize(serialize(s)).state.activity,null);
});

test('네 명 합류 시 종전 공연 규칙으로 한 번만 정산하며 월간 콘서트 곡으로는 쓸 수 없다',()=>{
 const s=createHostDemo();
 assert.ok(quartetReady(s));
 const gold=s.gold,receipt=perform(s);
 assert.ok(receipt.record&&receipt.gold>0);
 assert.equal(s.gold,gold+receipt.gold);
 assert.deepEqual(receipt.encore.marks,[true,true,true]);
 assert.deepEqual(deserialize(serialize(s)).state.activity.receipt,receipt);
 assert.ok(dispatch(s,{type:'session.close',sessionId:receipt.sessionId}).ok);
 s.outdoor={terraceLevel:1};
 const monthly=dispatch(s,{type:'session.open',kind:'performance',monthly:true});
 assert.ok(monthly.ok);
 assert.equal(dispatch(s,{type:'rhythm.begin',sessionId:monthly.id,songId,difficulty:'easy'}).ok,false);
 assert.equal(s.gold,gold+receipt.gold);
});
