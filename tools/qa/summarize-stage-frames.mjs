import {readFile, readdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const [dir,output]=process.argv.slice(2);
if(!dir||!output)throw Error('node tools/qa/summarize-stage-frames.mjs <raw folder> <summary.json>');

function quantiles(values){
  const a=values.sort((a,b)=>a-b);
  const at=p=>a.length ? +a[Math.ceil(a.length*p)-1].toFixed(2) : null;
  return {n:a.length,p50:at(.5),p95:at(.95),p99:at(.99),max:at(1)};
}
// 이벤트가 일어난 콜백과 직전 화면부터의 간격을 같은 구간에 넣는다.
function phaseAt(r,mode,end){
  if(mode!=='stage')return mode;
  const click=r.markers.find(m=>m.kind==='click'),off=r.markers.find(m=>m.kind==='off');
  const nearby=(m,ms)=>end>=m.time-1 && end<m.time+ms;
  if(end<click.time-1)return 'pre';
  if(nearby(off,1800))return 'finish'; // 열 번째 응원금과 종료가 같은 틱이다.
  if(end>=off.time+1800)return 'post';
  const first=r.markers.find(m=>m.kind==='throw');
  if(end<first.time-1)return 'start';
  if(r.markers.some(m=>m.kind==='throw'&&nearby(m,1500)))return 'cheer';
  return 'between';
}
const runs=[],buckets=new Map();
for(const file of (await readdir(dir)).sort()){
  const parts=/^(before|after)-(\d+)-(stage|cafe|defense)\.json$/.exec(file);
  if(!parts)continue;
  const [,version,round,mode]=parts,r=JSON.parse(await readFile(join(dir,file),'utf8'));
  const local=new Map(),gaps=[];
  // sample() can precede the instrumented tick in a given rAF. Align phase markers to
  // the engine's first callback that reached the event's recorded simulation time.
  const clicked=r.markers.find(m=>m.kind==='click');
  for(const mark of r.markers){
    if(mark.kind==='click')continue;
    const frame=r.rows.find(f=>f.sim>=mark.sim && f.start>=clicked.time);
    if(frame){
      mark.observedTime=mark.time;
      mark.time=frame.start;
    }
  }
  function add(phase,metric,value){
    for(const [map,key] of [[local,phase],[buckets,version+'/'+phase]]){
      if(!map.has(key))map.set(key,{interval:[],cpu:[],images:[],raf:[]});
      map.get(key)[metric].push(value);
    }
  }
  for(const [i,row] of r.rows.entries()){
    const phase=phaseAt(r,mode,row.start),cpu=row.end-row.start;
    if(i){
      const prev=r.rows[i-1],ms=row.start-prev.start;
      add(phase,'interval',ms);
      gaps.push({phase,ms:+ms.toFixed(2),sim:row.sim,at:+(row.start-r.from).toFixed(2),
        previousCpu:+(prev.end-prev.start).toFixed(2),cpu:+cpu.toFixed(2),previousImages:prev.images,images:row.images,timer:!!row.timer});
    }
    add(phase,'cpu',cpu);add(phase,'images',row.images);
  }
  const callbackTime=new Map(r.rows.filter(frame=>!frame.timer).map(frame=>[frame.ts,frame.start]));
  for(const [end,ms] of r.intervals)add(phaseAt(r,mode,callbackTime.get(end)??end),'raf',ms);
  function pack(map){return Object.fromEntries([...map].map(([phase,m])=>[phase,Object.fromEntries(Object.entries(m).map(([k,v])=>[k,quantiles(v)]))]));}
  const worst=gaps.sort((a,b)=>b.ms-a.ms).slice(0,5);
  const click=r.markers.find(m=>m.kind==='click');
  const off=r.markers.find(m=>m.kind==='off');
  const firstThrow=r.markers.find(m=>m.kind==='throw');
  const startFrames=click?r.rows.filter(f=>f.start>=click.time && f.start<firstThrow.time):[];
  const cheerTotals=r.floaters.reduce((n,[,count])=>n+count,0);
  runs.push({version,round:+round,mode,view:r.view,ua:r.ua,from:r.from,ms:+(r.to-r.from).toFixed(1),initial:r.initial,elapsed:r.elapsed,focus:r.focus,
    events:r.markers,floaters:r.floaters,stageSizes:r.sizes,peopleAtEnd:r.people,longTasks:r.long,
    longFrameCount:r.longFrames.length,longFrames:[...r.longFrames].sort((a,b)=>b.ms-a.ms).slice(0,5),
    browserCadence:quantiles(r.intervals.map(([,ms])=>ms)),watchdog:r.rows.filter(f=>f.timer).length,
    cheerTotals,openingImages:quantiles(startFrames.map(f=>f.images)),
    finalGold:off?.gold,finalFans:off?.fans,
    edges:{first:+(r.rows[0].start-r.from).toFixed(2),tail:+(r.to-r.rows.at(-1).start).toFixed(2)},
    phases:pack(local),worst});
}
for(const version of ['before','after']){
  for(const mode of ['stage','cafe','defense']){
    assert.deepEqual(runs.filter(r=>r.version===version && r.mode===mode).map(r=>r.round),[1,2,3]);
  }
}
const pooled=Object.fromEntries([...buckets].map(([k,v])=>[k,Object.fromEntries(Object.entries(v).map(([metric,values])=>[metric,quantiles(values)]))]));
await writeFile(output,JSON.stringify({pooled,runs},null,2)+'\n');
console.table(Object.entries(pooled).map(([group,v])=>({group,frames:v.interval.n,p95:v.interval.p95,p99:v.interval.p99,max:v.interval.max,cpu95:v.cpu.p95,cpu99:v.cpu.p99,images:v.images.p50,rafMax:v.raf.max})));
