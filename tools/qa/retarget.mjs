// 저장과 무관한 확장 전장 회귀. 세 난이도에 같은 직전 레벨을 대입해 첫 시도만 비교한다.
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {choose} from '../expedition.mjs';
import {campaignIds,difficulties} from '../../src/rpg/fields.js';
import {expedition,step,record,replay} from '../../src/rpg/battle.js';
import {spawnUnits,allies,at,pos,xy,reach,dist,damage} from '../../src/rpg/board.js';
import {fieldLevel,initGrowth,gain} from '../../src/rpg/growth.js';
import {refresh} from '../../src/rpg/intents.js';

const source='tmp/resident-confirm/audit.json',out='tmp/retarget';
const audit=existsSync(source)?JSON.parse(readFileSync(source,'utf8')).results:null;
if(audit)assert.deepEqual(audit.map(r=>r.id),campaignIds);
const seed=613,team=['neo','yeoni','luna'];
const base={team,front:1,operation:1,raid:1,growth:1,traits:1,storyCrew:true,pace:1,campaign:1,pincer:1,pressure:1,retarget:1,collection:1};
// 장비·축복·부적·카페 훈련은 제외한다. 검수표가 없는 환경에선 전장 권장 레벨을 쓴다.
function fixture(i){
 const model={seed,units:spawnUnits(true),prep:base};
 initGrowth(model);
 for(const id of team){
  const u=model.units[id];
  if(audit){
   for(const row of audit.slice(0,i)){
    const prev=row.team.find(t=>t.id===id);
    u.bonus=[];
    gain(model,u,prev.total,[]);
    assert.equal(u.level,prev.level);assert.equal(u.xp,prev.xp);
   }
  }else gain(model,u,(fieldLevel(i+1)-1)*100,[]);
 }
 const fields=['actorId','form','growthSeed','growthIndex','level','xp','statGains','growthCounters','learnedPassives','rewardIds'];
 const profile=Object.fromEntries(team.map(id=>[id,Object.fromEntries(fields.map(k=>[k,model.units[id][k]]))]));
 return {profile,moonRank:audit?.[i].rank??Number(profile.neo.level>=3)+Number(profile.neo.level>=8)};
}
const counts=()=>({phases:0,opportunities:0,skips:0,hits:0,damage:0,retargets:0,dodges:0,empty:0,forecastErrors:0});
const issues=[];
// 적 차례 직전의 판을 직전 한 수의 사건으로 복원한다. 검사용 복제본은 step에 돌려주지 않는다.
function inspect(before,events,row){
 const idx=events.findIndex(e=>e.kind==='enemy');
 if(idx<0)return;
 row.phases++;
 const s={...before,units:structuredClone(before.units),intents:structuredClone(before.intents)};
 const cut=new Set(before.history.filter(h=>h.round===s.round).flatMap(h=>h.events.filter(e=>e.action==='cut').map(e=>e.target)));
 for(const e of events.slice(0,idx)){
  if(e.kind==='move')Object.assign(s.units[e.id],xy(e.path.at(-1)));
  if(e.kind==='hit')s.units[e.target].hp-=e.amount;
  if(e.kind==='heal')s.units[e.target].hp+=e.amount;
  if(e.kind==='arrival')s.units[e.id]={...e.unit};
  if(e.kind==='action'&&e.action==='cut')cut.add(e.target);
  if(e.kind==='action'&&e.action==='wait')s.units[e.id].guard=true;
  if(e.kind==='level'){
   const u=s.units[e.id];
   u.hp+=e.after[0]-e.before[0];u.maxHp=e.after[0];u.def=e.after[2];
  }
 }
 s.intents=s.intents.filter(i=>!cut.has(i.id));
 refresh(s);
 const strikes=events.slice(idx+1).filter(e=>['move','hit','miss'].includes(e.kind));
 const issue=(key,u,why)=>{row[key]++;issues.push({id:s.field,difficulty:s.difficulty,round:s.round,enemy:u.id,from:pos(u),why})};
 const orders=new Map(s.intents.map(i=>[i.id,i]));
 for(const u of Object.values(s.units)){
  if(!u.enemy||!u.hp)continue;
  const i=orders.get(u.id),special=['bell','eclipse'].includes(u.id);
  const moves=strikes.filter(e=>e.id===u.id);
  if(!i&&(cut.has(u.id)||u.id==='lurker'&&u.joins===s.round||special)){
   assert.equal(moves.length,0);continue;
  }
  const path=moves.find(e=>e.kind==='move')?.path||[];
  if(path.length)Object.assign(u,xy(path.at(-1)));
  const actual=moves.filter(e=>e.kind!=='move');
  // 독립적으로 사거리, 수풀과 생존 여부를 검사한다. 앞선 적에게 쓰러진 동료는 제외한다.
  const valid=allies(s).filter(v=>dist(pos(u),pos(v))<=reach(s,u)&&damage(s,u,v)>0);
  if(!special&&valid.length){
   row.opportunities++;
   if(!actual.some(e=>e.kind==='hit'&&valid.some(v=>v.id===e.target)))issue('skips',u,valid.map(pos));
  }
  if(i){
   assert.ok(Array.isArray(i.fallbackCells));assert.equal(typeof i.retargeted,'boolean');
   const hits=actual.filter(e=>e.kind==='hit');
   if(hits.length!==i.hits.length||hits.some((e,k)=>e.target!==i.hits[k].target||e.p!==i.hits[k].p||
     e.amount!==i.hits[k].loss||e.retargeted!==i.retargeted||e.retargeted&&!i.fallbackCells.includes(e.p)))
    issue('forecastErrors',u,{hits,expected:i.hits});
  }
  for(const e of actual){
   const v=at(s,e.p);
   if(!v||v.enemy||v.id!==e.target){issue('empty',u,e);continue}
   if(e.kind==='miss'){row.dodges++;assert.equal(damage(s,u,v),0);continue}
   assert.ok(valid.includes(v));
   row.hits++;row.damage+=e.amount;if(e.retargeted)row.retargets++;
   v.hp-=e.amount;
  }
 }
}
mkdirSync(out,{recursive:true});
const rows=[],summary=[];
const selected=process.argv.slice(2).map(Number);
for(const [difficulty,name] of difficulties.entries()){
 const total={name,wins:0,losses:[],...counts()};
 for(const [i,id] of campaignIds.entries()){
  if(selected.length&&!selected.includes(i+1))continue;
  const {profile,moonRank}=fixture(i);
  let s=expedition(id,{...base,difficulty,moonRank},seed,profile);
  const row={n:i+1,id,difficulty,levels:team.map(k=>profile[k].level),moonRank,...counts()};
  while(!s.result){
   assert.ok(s.commandLog.length<200);
   const r=step(s,choose(s));
   assert.ok(r.ok);inspect(s,r.events,row);s=r.state;
  }
  assert.deepEqual(replay(record(s)),s);
  rows.push({...row,round:s.round,result:s.result});
  if(s.result==='win')total.wins++;else total.losses.push({n:i+1,result:s.result});
  for(const k in counts())total[k]+=row[k];
 }
 summary.push(total);console.log(JSON.stringify(total));
}
const file=selected.length?'sample':'audit';
writeFileSync(out+'/'+file+'.json',JSON.stringify({fixture:audit?source:'fieldLevel',base,seed,summary,issues,rows},null,1));
assert.equal(issues.length,0,JSON.stringify(issues.slice(0,3)));
