import test from 'node:test';
import assert from 'node:assert/strict';
import {chartFor,PERFORMANCE_TRACKS,DIFFICULTIES} from '../src/data/rhythm-charts.js';
import {applyInput,advancePlay,createPlay,gradeHit,replayPerformance,rhythmCommand,RECONTACT_MS,summarizePlay} from '../src/game/rhythm.js';
import {audibleTime,eventTime} from '../src/ui/rhythm-clock.js';
import {createGame} from '../src/game/state.js';
import {createHostDemo} from '../src/game/host-demo.js';
import {concertCheck} from '../src/game/fans.js';
import {serialize,deserialize} from '../src/core/save.js';
import {dispatch} from '../src/game/engine.js';

const touch=(kind,lane,t)=>({kind,lane,t});
const short={notes:[{id:0,lane:0,at:800,end:1600,bar:1},{id:1,lane:3,at:800,end:null,bar:1}],units:3,end:2200};
function perfect(chart){
  return chart.notes.flatMap(n=>[touch('down',n.lane,n.at),touch('up',n.lane,n.end??n.at+24)]).sort((a,b)=>a.t-b.t);
}
test('9개 고정 채보의 음원 버전, 두 엄지 제약, 동시 입력과 최종 점수',()=>{
  for(const track of PERFORMANCE_TRACKS){
    assert.match(track.sha256,/^[0-9a-f]{64}$/);
    for(const difficulty of Object.keys(DIFFICULTIES)){
      const chart=chartFor(track.id,difficulty), fingers=new Set();
      for(const e of perfect(chart)){
        if(e.kind==='down'){assert.ok(!fingers.has(e.lane));fingers.add(e.lane);}
        else fingers.delete(e.lane);
        assert.ok(fingers.size<=2);
      }
      assert.equal(replayPerformance(chart,perfect(chart)).score,1_000_000);
      assert.ok(chart.end>Math.max(...chart.notes.map(n=>n.end??n.at))+140);
    }
  }
});
test('포함 경계 판정과 이벤트 시계의 절대/상대 시간 및 출력 지연',()=>{
  for(const sign of [1,-1]){
    assert.deepEqual([45,46,90,91,140,141].map(n=>gradeHit(sign*n)),['Perfect','Great','Great','Good','Good','Miss']);
  }
  assert.equal(eventTime(1700000001500,1700000000000,1600),1500);
  assert.equal(eventTime(1500,1700000000000,1600),1500);
  assert.equal(audibleTime({currentTime:10},2000),10000);
  assert.equal(Math.round(audibleTime({currentTime:10},2000,{state:'running',currentTime:9,getOutputTimestamp:()=>({contextTime:8.89,performanceTime:1990})})),9900);
});
test('조기 해제·취소·홀드 중단·재접촉·화면 프레임 독립',()=>{
  const initial=[touch('down',0,800),touch('down',3,800),touch('up',3,820)];
  assert.equal(replayPerformance(short,[...initial,touch('up',0,1260)]).counts.Miss,1);
  assert.equal(replayPerformance(short,[...initial,touch('cancel',0,1520)]).counts.Miss,1);
  const breakAt=1120;
  const seq=[...initial,touch('break',-1,breakAt),touch('down',0,breakAt+RECONTACT_MS),touch('up',0,1600)];
  assert.equal(replayPerformance(short,seq).score,1_000_000);
  assert.equal(replayPerformance(short,[...initial,touch('break',-1,breakAt),touch('down',0,breakAt+RECONTACT_MS+1)]).counts.Miss,1);
  for(const interval of [8,17,51]){
    const play=createPlay(short);let i=0;
    for(let t=0;t<short.end+interval;t+=interval){
      while(i<seq.length&&seq[i].t<=t)applyInput(play,seq[i++]);
      advancePlay(play,t);
    }
    assert.deepEqual(summarizePlay(play),replayPerformance(short,seq));
  }
});
test('반복 키는 중복 타격이 되지 않고 최종 홀드와 빈 입력은 한 번만 채점',()=>{
  assert.deepEqual(replayPerformance(short,[touch('down',0,800),touch('down',0,801),touch('up',0,1600)]).counts,{Perfect:2,Great:0,Good:0,Miss:1});
  assert.equal(replayPerformance(short,[]).counts.Miss,3);
  assert.equal(replayPerformance(short,[touch('down',0,900),touch('up',0,800)]),null);
});
test('일반 공연은 영업·AP·접대와 독립. 재도전·중단·중복 정산 및 개인 기록',()=>{
  const s=createGame();s.mode='shift';s.ap.left=0;s.activity={kind:'performance',id:'slot'};
  const command=(type,cmd={})=>rhythmCommand(s,{type:'rhythm.'+type,sessionId:'slot',...cmd});
  const start=()=>command('begin',{songId:'yeoni-01',difficulty:'hard'}).performanceSessionId;
  const gold=s.gold,ap=s.ap.left,chart=chartFor('yeoni-01','hard');
  let id=start();assert.ok(id);assert.ok(command('cancel',{performanceSessionId:id}).ok);assert.equal(s.gold,gold);
  const newId=start();assert.notEqual(newId,id);id=newId;
  const args={performanceSessionId:id,playedUntil:chart.end,events:perfect(chart)};
  assert.equal(command('finish',{...args,playedUntil:chart.end-1}).ok,false);
  const r=command('finish',args);assert.ok(r.ok&&r.receipt.record);assert.equal(r.receipt.score,1_000_000);
  assert.deepEqual(command('finish',args).receipt,r.receipt);assert.equal(s.gold,gold+r.receipt.gold);
  const second=command('finish',{...args,performanceSessionId:start(),events:[]});
  assert.equal(second.receipt.record,false);assert.equal(second.receipt.bestScore,r.receipt.score);
  assert.equal(s.ap.left,ap);
});
test('월간 공연은 성공 종료에서만 기존 행사 비용·보상·기록을 확정',()=>{
  const s=createHostDemo();s.outdoor={terraceLevel:1};s.activity={kind:'performance',monthly:true,id:'monthly'};
  assert.ok(concertCheck(s).ok);
  const cmd=(type,more={})=>rhythmCommand(s,{type:'rhythm.'+type,sessionId:'monthly',...more});
  const song={songId:'dest1nova-20',difficulty:'easy'};
  const ap=s.ap.left,gold=s.gold;
  const id=cmd('begin',song).performanceSessionId;assert.equal(s.ap.left,ap);
  const chart=chartFor(song.songId,song.difficulty), args={performanceSessionId:id,playedUntil:chart.end,events:perfect(chart)};
  const receipt=cmd('finish',args).receipt;assert.ok(receipt.monthly);
  assert.equal(s.gold,gold+receipt.gold);assert.ok(s.ap.left<ap);assert.deepEqual(cmd('finish',args).receipt,receipt);
  assert.equal(cmd('begin',song).ok,false);
});

test('결과 새로고침과 카페 복귀 후 재전송은 같은 공연 영수증과 잔액을 보존',()=>{
  let state=createGame();
  const {id:sessionId}=dispatch(state,{type:'session.open',kind:'performance'});
  const songId='yeoni-01',difficulty='normal',chart=chartFor(songId,difficulty);
  const {performanceSessionId}=dispatch(state,{type:'rhythm.begin',sessionId,songId,difficulty});
  const cmd={type:'rhythm.finish',sessionId,performanceSessionId,playedUntil:chart.end,events:perfect(chart)};
  const {receipt}=dispatch(state,cmd),gold=state.gold;
  state=deserialize(serialize(state)).state;
  assert.deepEqual(state.activity.receipt,receipt);
  assert.deepEqual(receipt.encore.newMarks,[true,true,true]);
  assert.equal(state.encores[chart.key+'@'+chart.version].combo,chart.units);
  assert.deepEqual(dispatch(state,cmd).receipt,receipt);
  assert.ok(dispatch(state,{type:'session.close',sessionId}).ok);
  assert.deepEqual(dispatch(state,cmd).receipt,receipt);
  assert.equal(state.gold,gold);
});

test('누른 시각은 빠름과 늦음을 구분하고 자동 판정에 오차를 표시하지 않는다',()=>{
 for(const delta of [-73,73]){
  const play=createPlay(short);applyInput(play,touch('down',0,800+delta));
  assert.equal(play.last.offset,delta);assert.equal(play.last.judge,'Great');
  applyInput(play,touch('up',0,1490));assert.equal(play.last.offset,-110);
 }
 const empty=createPlay(short);advancePlay(empty,1200);assert.equal(empty.last.offset,null);
});
