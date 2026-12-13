// 고정 시드 분포와 행동별 합산. 자동 명령의 성공률은 사람의 승률이 아니다.
import {writeFile,mkdir} from 'node:fs/promises';
import {start,record,step,command,preview,replay} from '../../src/rpg/battle.js';
import {pos,units,allies,reachable} from '../../src/rpg/board.js';
import {randInt} from '../../src/core/rng.js';
import {gain,statNames} from '../../src/rpg/growth.js';
import {run} from '../lab.mjs';
import {center,side,solo,garden,link,boss,hunt} from '../../tests/lab-routes.mjs';
import assert from 'node:assert/strict';
const dir='docs/rpg';
await mkdir(dir,{recursive:true});
const write=(name,obj)=>writeFile(dir+'/'+name+'.json',JSON.stringify(obj,null,1)+'\n');
const ids=['yeoni','neo','luna'];
const collect=()=>Object.fromEntries(ids.map(id=>[id,[]]));
const gains=collect(),stats={},battle=collect();
let corrected=0;
const summarize=list=>{
 list.sort((a,b)=>a-b);
 return {mean:+(list.reduce((a,b)=>a+b,0)/list.length).toFixed(3),p10:list[Math.floor(.1*list.length)],p90:list[Math.floor(.9*list.length)]};
};
for(let seed=1;seed<=1000;seed++){
 const g=start(seed);
 for(const u of allies(g)){
  for(let lv=2;lv<=10;lv++){corrected+=u.bonus.length;gain(g,u,100,[])}
  gains[u.id].push(u.statGains);
 }
 const {s}=run(side,seed);
 assert.equal(s.result,'win');
 const samples=[s,run(['yeoni D6','luna E7 pull yeoni D7'],seed).s,run(['neo D5','end','luna D7 heal neo'],seed,false,false,true).s,run(link.slice(0,4),seed).s,run(garden.slice(0,3),seed,false,false,true).s];
 for(const sample of samples)for(const h of sample.history)for(const e of h.events)if(e.chance){
  const k=sample.mapId+'/'+e.id+'/'+e.action;
  const a=stats[k]??={count:0,expected:0,actual:0};
  a.count++;a.expected+=e.chance.F;a.actual+=e.rank;
 }
 for(const u of allies(s))battle[u.id].push(u.activity+65);
}
for(const v of Object.values(stats)){v.expected/=100;v.percent=v.actual/v.count*100}
const growth={};
for(const id of ids)growth[id]=Object.fromEntries(statNames.map((k,i)=>[k,summarize(gains[id].map(a=>a[i]))]));
const summary={seeds:1000,corrected,growth,stats,sideXP:Object.fromEntries(ids.map(id=>[id,summarize(battle[id])])),routes:{}};
const logs={};
for(const [name,lines] of Object.entries({garden,boss,hunt,center,side,solo,wait:Array(5).fill('end')})){
 const {s,log}=run(lines,613,false,false,name==='hunt'?'hunt':name==='boss'?'eclipse':name==='garden');
 const xp=Object.fromEntries(Object.keys(s.units).filter(k=>!s.units[k].enemy).map(id=>{
  const u=s.units[id],events=s.history.flatMap(h=>h.events).filter(e=>e.id===id);
  return [id,{hp:u.hp,level:u.level,xp:u.xp,activity:u.activity,damage:events.filter(e=>e.kind==='hit').reduce((n,e)=>n+e.amount,0),actions:events.filter(e=>e.kind==='action').map(e=>e.action)}];
 }));
 assert.deepEqual(s,replay(record(s)));
 const levels=Object.values(xp).map(u=>u.level);
 summary.routes[name]={result:s.result,round:s.round,opened:s.boardChanges.bridge,gap:Math.max(...levels)-Math.min(...levels),xp};
 logs[name]={initial:record(s),steps:log};
}
await write('routes',logs);
let checked=0;
for(let seed=1;seed<=100;seed++){
 let s=start(seed,null,0,seed%4===1?'hunt':seed%3===0?'eclipse':seed%2===0);const rng={seed};
 const choose=list=>list[randInt(rng,0,list.length-1)];
 try{
  while(!s.result){
   const initial=JSON.stringify(s);
   const invalid=choose([{type:'end',revision:-1},{type:'turn',id:'neo',path:['G0']},{type:'turn',id:'bell',path:[]},{type:'link',to:'Z0'}]);
   const bad=step(s,{revision:s.revision,...invalid});assert.equal(bad.ok,false);assert.equal(JSON.stringify(s),initial);
   let c;
   if(s.pendingLink)c={type:'link',revision:s.revision,to:choose([null,...s.pendingLink.cells])};
   else{
    const u=choose(allies(s).filter(w=>!w.acted));
    const p=choose(Object.keys(reachable(s,u).stops));
    const a=choose(preview(s,u.id,p).actions);
    c=command(s,u.id,p,a.action,a.target,a.to);
   }
   const r=step(s,c);assert.ok(r.ok);assert.equal(JSON.stringify(s),initial);s=r.state;
   assert.equal(new Set(units(s).map(pos)).size,units(s).length);
   assert.ok(Object.values(s.units).every(w=>w.hp>=0&&w.hp<=w.maxHp));
   assert.equal(Number(!!s.objective.ground)+Number(!!s.objective.holder),s.clear?0:1);
   assert.equal(step(s,c).ok,false);checked++;
  }
  assert.equal(step(s,{type:'end',revision:s.revision}).ok,false);
  assert.deepEqual(replay(record(s)),s);
 }catch(e){await write('failure',{seed,record:record(s)});throw e}
}
summary.checked=checked;
await write('balance',summary);console.log(JSON.stringify({corrected,stats,checked}));
