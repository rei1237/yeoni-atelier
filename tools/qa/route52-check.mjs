// node tools/qa/route52-check.mjs [route52.mjs의 결과 경로]
// 저장해 둔 전장 명령으로 승리·성장·손패를 다시 확인한다. 실제 진행과 분리해 표적을 각각 한 번씩 선택한다.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fieldOrder} from '../../src/rpg/episodes.js';
import {fieldLock} from '../../src/rpg/access.js';
import {trialState} from '../../src/rpg/companion-trials.js';
import {canDeploy} from '../../src/rpg/crew.js';
import {step,replay,record} from '../../src/rpg/battle.js';
import {dealOath,readChain} from '../../src/rpg/oath.js';

const dir=process.argv[2]||'tmp/route52';
const read=file=>JSON.parse(readFileSync(join(dir,file+'.json'),'utf8'));
const routes=[],artists=new Set(),signs=new Set(),positions=new Set();
let owner,previous=null,tested=0;
const losses=[];
function checkTargets(start){
 const targets=start.oath.targets;
 assert.equal(new Set(targets).size,2);
 for(const target of targets){
  const picks=[0,1,2],deal=dealOath(start,target),chain=readChain(start,picks,target);
  assert.equal(deal.boss.id,target);
  const r=step(start,{type:'oath',revision:start.revision,target,picks});
  assert.ok(r.ok);
  const {state:s}=r;
  assert.equal(s.units[target].hp,deal.boss.hp-chain.amount);
  assert.equal(dealOath(s),null);
  assert.ok(!step(s,{type:'oath',revision:s.revision,target:targets.find(k=>k!==target),picks}).ok);
  assert.deepEqual(replay(record(s)),s);
  tested++;
 }
}
// 본편 승수에는 합치지 않는다. 무대응으로 패배한 뒤 같은 편성의 재도전에서 승리 명령을 다시 입력한다.
function checkRetry(run,victory){
 let s=replay({...run,commandLog:[]});
 while(!s.result){
  const r=step(s,{type:'end',revision:s.revision});
  assert.ok(r.ok);
  s=r.state;
 }
 assert.notEqual(s.result,'win');
 assert.deepEqual(s.profile,run.profile);
 assert.deepEqual(replay(record(s)),s);
 losses.push([s.operation.n,s.result]);
 const retry=step(s,{type:'retry',revision:s.revision});
 assert.ok(retry.ok);
 s=retry.state;
 assert.deepEqual(s.initialProfile,run.profile);
 for(const cmd of run.commandLog){
  const r=step(s,{...cmd,revision:s.revision});
  assert.ok(r.ok);
  s=r.state;
 }
 assert.equal(s.result,'win');
 assert.deepEqual(s.profile,victory.profile);
}
for(const [i,id] of fieldOrder.entries()){
 const {career,profile,run,cafe,stats}=read(String(i+1).padStart(2,'0'));
 owner??=cafe.meta.createdAt;
 assert.equal(owner,cafe.meta.createdAt);
 assert.equal(run.prep.requestOwner,owner);
 assert.equal(cafe.day,10+i*3);
 assert.equal(fieldLock(cafe,career.wins,id),'');
 assert.deepEqual(Object.keys(career.wins),fieldOrder.slice(0,i));
 assert.deepEqual(profile,previous);
 assert.deepEqual(run.profile,previous);
 assert.ok(run.prep.team.every(k=>canDeploy(career,k)));
 if(run.prep.court===1)checkTargets(replay({...run,commandLog:[]}));
 const s=replay(run);
 assert.equal(s.field,id);
 assert.equal(s.difficulty,0);
 assert.equal(s.result,'win');
 assert.equal(s.round,stats.round);
 if(stats.earned)assert.ok(trialState(s)?.earned);
 if(i===0||s.operation.kind==='boss')checkRetry(run,s);
 assert.deepEqual(run.prep.team.map(k=>s.units[k].hp),stats.hp);
 assert.deepEqual(run.prep.team.map(k=>s.units[k].level),stats.after);
 const actions=s.history.flatMap(row=>row.events).filter(e=>e.kind==='oath');
 assert.equal(actions.length,stats.chains.length);
 assert.equal(new Set(stats.chains.map(c=>c.round)).size,actions.length);
 for(const [j,e] of actions.entries()){
  const c=stats.chains[j];
  assert.equal(e.amount,c.amount);
  if(c.target)assert.equal(e.target,c.target);
  if(c.art){assert.equal(e.art,c.art);artists.add(e.artist)}
  signs.add(c.signs.join('-'));positions.add(c.picks.join('-'));
 }
 previous=s.profile;
 routes.push(stats);
}
const chains=routes.flatMap(r=>r.chains);
console.log({
 fields:routes.length,targets:tested,losses,commands:routes.reduce((n,r)=>n+r.commands,0),
 cards:routes.filter(r=>r.chains.length).length,chains:chains.length,countered:chains.filter(c=>c.countered).length,
 artists:artists.size,signs:signs.size,positions:positions.size,
 trials:routes.filter(r=>r.earned).map(r=>r.trial),
 allSurvived:routes.filter(r=>r.survivors===3).length,
 bosses:routes.filter(r=>r.kind==='boss').map(r=>[r.n,r.round,r.chains.length])
});
