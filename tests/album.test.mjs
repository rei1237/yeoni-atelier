import test from 'node:test';
import assert from 'node:assert/strict';
import {Readable,Writable} from 'node:stream';
import {albumStream} from '../tools/album-stream.mjs';
import {MUSIC_CATALOG} from '../src/data/music-catalog.js';
import {albumGrid} from '../src/data/album-grid.js';
import {RHYTHM_GRID} from '../src/data/rhythm-grid.js';
import {albumTracks,albumChart,original,prepareAlbum} from '../src/data/album.js';
import {chartFor} from '../src/data/rhythm-charts.js';
import {createPlay,applyInput,replayPerformance} from '../src/game/rhythm.js';
import {createGame} from '../src/game/state.js';
import {createHostDemo} from '../src/game/host-demo.js';
import {dispatch} from '../src/game/engine.js';
import {milestones} from '../src/ui/outing-book.js';
import {songList} from '../src/ui/album-picker.js';

const keys=['easy','normal','hard'];
const perfect=chart=>chart.notes.flatMap(n=>[{kind:'down',lane:n.lane,t:n.at},{kind:'up',lane:n.lane,t:n.end??n.at+25}]).sort((a,b)=>a.t-b.t);
test('공식 39곡의 원곡 ID·주소와 앨범 검색을 검증한다',()=>{
 const items=MUSIC_CATALOG.filter(s=>s.artist==='dest1nova');
 assert.equal(items.length,39);
 assert.equal(new Set(albumTracks.map(t=>t.id)).size,items.length);
 for(const t of items){
  const song=original('full-'+t.id);
  assert.equal(song.url,t.url);
  assert.equal(new URL(song.url).origin,'https://music.code-destiny.com');
  assert.ok(songList('',t.name).includes(song.id));
 }
 assert.deepEqual([0,1,2].map(i=>albumTracks.filter(t=>t.album===i).length),[13,20,6]);
 assert.match(songList('','플레이 없는 곡'),/일치하는/);
 assert.match(songList('','faterider'),/full-dest1nova-20/);
 assert.equal(chartFor('full-yeoni-01','hard'),null);
});
test('두 원음의 검증된 앞부분과 마지막 마디, 동시 입력, 만점과 기존 편곡의 키를 확인한다',()=>{
 for(const [id,grid] of Object.entries(albumGrid)){
  const old=RHYTHM_GRID[original(id).catalogId];
  assert.equal(grid.sha256,old.sha256);
  const beats=old.ticks.filter((_,i)=>i%2===0);
  assert.deepEqual(grid.analysis.beats.slice(0,beats.length),beats);
  let count=0;
  for(const mode of keys){
   const chart=chartFor(id,mode);
   assert.notEqual(chart.key,chartFor(original(id).catalogId,mode).key);
   assert.ok(chart.notes.length>count);count=chart.notes.length;
   assert.ok(chart.end>old.sourceDuration-800);
   assert.ok(chart.notes.at(-1).at>chart.end-7000);
   assert.ok(chart.notes.every(n=>(n.end??n.at)<chart.end-140));
   assert.equal(replayPerformance(chart,perfect(chart)).score,1000000);
   const play=createPlay(chart);
   for(const e of perfect(chart))applyInput(play,e);
   assert.equal(play.recent.length,12);
   assert.equal(play.recent.at(-1),play.last);
  }
 }
});
test('분석은 지정한 원곡에만 연결하고 연습과 정식 수입·도장을 나눠 처리한다',()=>{
 const id='full-dest1nova-02',seed=albumGrid['full-dest1nova-01'];
 assert.equal(albumChart(id,'normal'),null);
 assert.throws(()=>prepareAlbum('missing',seed.analysis,seed.sha256));
 // 연결 검사용 데이터다. 02번 원음의 분석 검증에는 쓰지 않는다.
 prepareAlbum(id,seed.analysis,seed.sha256);
 const chart=chartFor(id,'normal');
 for(const s of [createGame(),createHostDemo()]){
  const before=s.gold,practice=!s.roster.solv;
  const {id:sessionId}=dispatch(s,{type:'session.open',kind:'performance'});
  const begin=dispatch(s,{type:'rhythm.begin',sessionId,songId:id,difficulty:'normal'});
  assert.ok(begin.ok);
  const finish={type:'rhythm.finish',sessionId,performanceSessionId:begin.performanceSessionId,playedUntil:chart.end,events:perfect(chart)};
  const result=dispatch(s,finish);
  assert.ok(result.ok);
  assert.equal(result.receipt.score,1000000);
  assert.equal(dispatch(s,finish).duplicate,true);
  assert.equal(s.gold-before,practice?0:180);
  assert.equal(milestones(s).find(a=>a[1]==='데스티노바')?.[3]??0,practice?0:3);
  assert.equal(milestones(s).find(a=>a[1]==='공연')[3],0);
 }
});
test('로컬 스트림은 목록에 등록된 원곡에만 접근하고 쿠키와 인증 정보를 넘기지 않는다',async()=>{
 const req={method:'GET',headers:{'x-atelier-playback':'album','sec-fetch-site':'same-origin',cookie:'private',authorization:'private'}};
 let calls=0;
 const fetchTest=async(url,opts)=>{
  calls++;assert.equal(url,albumTracks[0].url);assert.equal(opts.headers,undefined);assert.equal(opts.redirect,'error');
  return {ok:true,body:Readable.toWeb(Readable.from([Buffer.from('test')]))};
 };
 for(const [id,request,expected] of [['bad',req,403],['dest1nova-01',{...req,headers:{}},403],['dest1nova-01',req,200]]){
  const res=new Writable({write(chunk,enc,done){done()}});
  res.writeHead=code=>{res.code=code;return res};
  await albumStream(request,res,id,fetchTest);
  assert.equal(res.code,expected);
 }
 assert.equal(calls,1);
});
