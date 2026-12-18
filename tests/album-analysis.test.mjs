import test from 'node:test';
import assert from 'node:assert/strict';
import {analyze,arrange} from '../src/data/album-analysis.js';
import {RHYTHM_GRID} from '../src/data/rhythm-grid.js';
import {replayPerformance} from '../src/game/rhythm.js';

const rate=22050;
// 첫 박에 저음을 강조하고, 약박에 짧은 고음을 넣는다. 시작점은 같은 길이의 격자에서 벗어나 있다.
function rhythm(tempos,{length=32,late=0,rest=false}={}){
 const beats=[],offbeats=[];
 let time=332;
 for(const bpm of tempos){
  for(let i=0;i<length;i++){
   beats.push(time);
   offbeats.push(time+30000/bpm+late);
   time+=60000/bpm;
  }
 }
 const pcm=new Float32Array(Math.ceil(rate*time/1000));
 function sound(at,hz,gain){
  const start=Math.round(rate*at/1000);
  for(let i=0;i<1800;i++)pcm[start+i]+=gain*Math.sin(i*2*Math.PI*hz/rate)*Math.exp(-i/365);
 }
 for(const [i,at] of beats.entries()){
  if(rest&&i>=32&&i<48)continue;
  sound(at,i%2?340:92,i%4?.53:.93);
  sound(offbeats[i],3000,.19);
 }
 return {beats,offbeats,duration:Math.round(time),data:analyze(pcm,rate)};
}

test('음원 중간의 가속과 감속을 따라가며 실제 박과 무대 배역을 기록한다',()=>{
 const {beats,duration,data}=rhythm([120,135,108]);
 assert.equal(data.duration,duration);
 assert.ok(Math.abs(data.bpm-120)<1);
 assert.equal(data.accents.length,data.beats.length*5);
 assert.ok(data.beats.every((v,i,a)=>Number.isInteger(v)&&(!i||v>a[i-1])));
 const near=beats.filter(t=>data.beats.some(v=>Math.abs(t-v)<=25));
 assert.ok(near.length>=beats.length*.95);
 assert.ok(data.beats.length<=beats.length+1);
 assert.deepEqual(data.sections.map(s=>s.member),['solv','bambi','lune','raven',null]);
 for(const {at,bar,name} of data.sections){
  assert.equal(at,data.beats[(bar-1)*4]);
  assert.ok(name);
 }
});

test('고음의 반박을 포함한 느린 곡과 빠른 곡을 구분한다',()=>{
 for(const tempo of [72,96,144,162]){
  const {data}=rhythm([tempo],{length:96});
  assert.ok(Math.abs(data.bpm-tempo)<1,`${tempo} BPM에서 ${data.bpm} BPM 검출`);
 }
});

test('늦게 들어오는 약박과 무음 간주를 채보에 반영한다',()=>{
 const {beats,offbeats,data}=rhythm([120],{length:96,rest:true,late:35});
 const notes=arrange(data,'hard');
 const near=offbeats.filter(t=>notes.some(n=>Math.abs(n.at-t)<=15));
 assert.ok(near.length>=offbeats.length*.65);
 assert.ok(!notes.some(n=>n.at>=beats[32]+100&&n.at<beats[48]-100));
});

test('기존 8분음표 악보의 강박에 고정한 뒤 마지막 박에서 합성 반주로 이어 간다',()=>{
 for(const id of ['dest1nova-20','dest1nova-01']){
  const {ticks,bpm}=RHYTHM_GRID[id];
  const period=60000/bpm,last=ticks.at(-1);
  const fixed=ticks.filter((_,i)=>i%2===0);
  const tail=Array.from({length:32},(_,i)=>last+(i+1)*period);
  const pcm=new Float32Array(Math.ceil((tail.at(-1)+period)*rate/1000));
  for(const t of [...fixed,...tail]){
   // 앞부분은 박보다 약간 늦은 타격도 이미 검수한 시각을 따라야 한다.
   const at=Math.round((t+(t<last?27:0))*rate/1000);
   for(let i=0;i<1800;i++)pcm[at+i]=.8*Math.sin(i*2*Math.PI*123/rate)*Math.exp(-i/365);
  }
  const data=analyze(pcm,rate,ticks);
  assert.deepEqual(data.beats.slice(0,fixed.length),fixed);
  assert.ok(Math.abs(data.beats[fixed.length]-last-period)<25);
  assert.ok(Math.abs(data.beats.at(-1)-tail.at(-1))<25);
  const intro=arrange(data,'easy').filter(n=>n.at<=last);
  assert.ok(intro.length>50&&intro.every(n=>fixed.includes(n.at)));
 }
});

test('곡 전체에 걸친 세 난이도 채보는 두 손으로 홀드와 동시치기까지 완주할 수 있다',()=>{
 const {duration,data}=rhythm([120],{length:360});
 const json=JSON.stringify(data);
 assert.ok(Buffer.byteLength(json)<20*1024);
 let previous=0;
 for(const mode of ['easy','normal','hard']){
  const notes=arrange(JSON.parse(json),mode);
  assert.deepEqual(notes,arrange(data,mode));
  assert.ok(notes.length>previous*1.25);
  previous=notes.length;
  assert.ok(notes[0].at<3200&&notes.at(-1).at>duration-3200);
  assert.equal(new Set(notes.map(n=>n.lane)).size,4);
  assert.ok(notes.some(n=>n.end!==null));
  assert.ok(notes.some((n,i)=>n.at===notes[i-1]?.at));
  const free=[0,0],last=[0,0,0,0],events=[];
  for(const [i,n] of notes.entries()){
   const {lane,at,end}=n;
   assert.equal(n.id,i);
   assert.ok(Number.isInteger(at)&&at>=1600&&(end??at)<=duration-600);
   assert.ok(end===null||Number.isInteger(end)&&end-at>=300);
   assert.ok(!i||at>=notes[i-1].at);
   assert.ok(at>=free[lane>>1]&&at-last[lane]>=300);
   free[lane>>1]=end??at+30;
   last[lane]=at;
   events.push({kind:'down',lane,t:at},{kind:'up',lane,t:end??at+30});
  }
  const units=notes.length+notes.filter(n=>n.end!==null).length;
  const result=replayPerformance({notes,units,end:duration-250},events.sort((a,b)=>a.t-b.t));
  assert.equal(result.score,1_000_000);
  assert.equal(result.maxCombo,units);
 }
});

test('표본 부족, 무음, 알 수 없는 난이도는 거절한다',()=>{
 assert.throws(()=>analyze(new Float32Array(rate),rate),/PCM/);
 assert.throws(()=>analyze(new Float32Array(5*rate),0),/PCM/);
 assert.throws(()=>analyze(new Float32Array(5*rate),rate),/소리/);
 assert.throws(()=>arrange({},'expert'),/난이도/);
});
