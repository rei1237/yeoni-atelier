// node tools/qa/route52.mjs [출력 경로]
// 한 카페의 180회 영업, 첫 영입, 원정과 의뢰 정산을 이어 간다. 저장은 파일과 격리한 메모리만 사용한다.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,appendFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {memoryStorage,serialize,deserialize,SAVE_KEYS} from '../../src/core/save.js';
import {createGame} from '../../src/game/state.js';
import {dispatch,registerDefenseRequests} from '../../src/game/engine.js';
import {pendingStory} from '../../src/game/calendar.js';
import {recruitView} from '../../src/game/economy.js';
import {bondQuestion} from '../../src/data/bond-dialogues.js';
import {BONDS} from '../../src/data/bonds.js';
import {prepare,service,hunt} from './menu-days.mjs';
import {fieldOrder,episode} from '../../src/rpg/episodes.js';
import {trialFor,trialTeam,trialState} from '../../src/rpg/companion-trials.js';
import {verifiedReward,requestProgress} from '../../src/rpg/requests.js';
import {availableHeroes,jobOf} from '../../src/rpg/crew.js';
import {step,replay,preview} from '../../src/rpg/battle.js';
import {dealOath,readChain} from '../../src/rpg/oath.js';
import {allies,pos,reachable,units,reach,cost,tile,neighbors} from '../../src/rpg/board.js';
import {choose} from '../expedition.mjs';

const dir=resolve(process.argv[2]||'tmp/route52');
mkdirSync(dir,{recursive:true});
function write(file,data){writeFileSync(join(dir,file+'.json'),JSON.stringify(data))}
const log=join(dir,'battles.jsonl');
writeFileSync(log,'');
const storage=memoryStorage();
Object.defineProperty(globalThis,'localStorage',{value:storage,configurable:true});
globalThis.matchMedia=()=>({matches:true});
const book=await import('../../src/rpg/save4.js');
assert.ok(!book.unavailable&&book.data.career.storyCrew);
registerDefenseRequests(verifiedReward);

let cafe=createGame({dev:true,edition:'five',seed:613});
const joined={},first={},played={},secrets={},battles=[],stories=new Set();
function cmd(type,args={}){
 const r=dispatch(cafe,{type,...args});
 assert.ok(r.ok,type+' '+r.reason);
 return r;
}
function story(){
 while(pendingStory(cafe)){
  const id=pendingStory(cafe);
  assert.ok(!stories.has(id),id);
  cmd('story.seen',{id});
  stories.add(id);
 }
}
function morning(n){
 story();
 if(n%3===2&&cafe.ap.left>0){
  dispatch(cafe,{type:'yun.quest'});
  hunt(cafe);
  dispatch(cafe,{type:'yun.quest'});
  story();
 }
 prepare(cafe,'all',true);
 const ids=Object.keys(BONDS).filter(k=>!BONDS[k].requiresRecruit||cafe.roster[k]);
 for(let i=0;i<ids.length&&cafe.ap.left>0;i++){
  const id=i===0&&cafe.affinity.neo<120?'neo':ids[(n+i)%ids.length];
  const q=bondQuestion(cafe,id);
  const answer=q.answers.reduce((a,b)=>a.gain>b.gain?a:b);
  dispatch(cafe,{type:'bond.talk',id,token:q.token,choiceId:answer.id});
 }
 story();
 for(const row of recruitView(cafe)){
  if(row.devOnly)continue;
  const {id}=row;
  if(row.status==='available'){
   cmd('recruit.complete',{id});
   joined[id]=n;
  }
  if(joined[id]===n-1)cmd('cast.story',{id});
 }
 story();
}

function teamFor(id,career,attempt){
 const n=episode(id).number;
 const crew=availableHeroes(career);
 const choices=job=>crew.filter(k=>jobOf(k)===job)
  .sort((a,b)=>(played[a]||0)-(played[b]||0));
 const mages=choices('yeoni'),defenders=choices('yun');
 const middle=defenders.length&&n%2===0?defenders:mages;
 const team=[choices('neo')[0],middle[0],choices('luna')[0]];
 const boss={river:['neo','moka','luna'],hunt:['neo','solv','bambi'],eclipse:['raven','yeoni','lune']}[id];
 if(boss&&boss.every(k=>crew.includes(k))&&!attempt)return boss;
 if(attempt===1)return ['neo','yeoni','luna'];
 if(attempt===2&&crew.includes('yun'))return ['neo','yun','luna'];
 return trialTeam(team,id,career);
}
function link(s,first,chains){
 const targets=s.oath.targets||[first.boss.id];
 let best;
 for(const target of targets){
  const deal=dealOath(s,target);
  if(!deal||deal.boss.id!==target)continue;
  const priority=s.operation.kind==='boss'&&target===s.oath.target?12:0;
  for(let i=0;i<5;i++)for(let j=0;j<5;j++)for(let k=0;k<5;k++){
   if(i===j||j===k||i===k)continue;
   const picks=[i,j,k],c=readChain(s,picks,target);
   assert.ok(c);
   const aid=c.heals?.reduce((v,a)=>v+a.amount,0)||0;
   const support=(c.march?5:0)+(c.bind?3:0)+(c.silence?6:0)+aid;
   const response=(c.countered?9:0)+(c.art?1:0)-(c.recoil?.amount||0)*2;
   const score=(c.after?0:500)+c.amount+c.shield*1.17+c.light*.5+support+response+priority;
   if(!best||score>best.score)best={score,picks,c,deal,target};
  }
 }
 const {c,picks,deal,target}=best;
 chains.push({round:s.round,revision:s.revision,hp:deal.boss.hp,weak:deal.weak,locked:deal.locked,picks,
  target,pattern:deal.pattern,artist:c.artist,art:c.art?.name,countered:c.countered,recoil:c.recoil,heals:c.heals,
  heroes:c.cards.map(a=>a.id),signs:c.cards.map(a=>a.kind),amount:c.amount,shield:c.shield,light:c.light,burst:c.burst,broken:c.broken});
 return {type:'oath',revision:s.revision,picks,...(s.oath.targets?{target}:{})};
}
// 초대된 인연이 있다면 치유·교대·필살기 목표를 먼저 시도한다.
function invitation(s){
 const goal=trialState(s);
 if(!goal||goal.acted||s.pendingLink)return;
 const {t}=goal,group=['yeoni','moka'].includes(t.id);
 const helper=['luna','bambi'].includes(t.id)&&!allies(s).some(u=>u.id!==t.id&&u.hp<u.maxHp);
 const u=helper?allies(s).find(a=>a.id!==t.id&&!a.acted&&!a.secretUsed):s.units[t.id];
 if(!u?.hp||u.acted)return;
 let best;
 for(const {p,path} of Object.values(reachable(s,u).stops)){
  const v=preview({...s,history:[],commandLog:[]},u.id,p);
  for(const a of v.actions){
   if(helper?!a.secret:!t.check(a))continue;
   if(a.action==='heal'&&a.target===u.id)continue;
   const hits=a.secret?.hits||[];
   if(['neo','raven'].includes(t.id)&&!hits.some(h=>h.amount>=s.units[h.id].hp))continue;
   const score=hits.reduce((v,h)=>v+h.amount,0)-path.length;
   if(!best||score>best.score)best={score,cmd:{type:'turn',revision:s.revision,id:u.id,path,action:a.action,target:a.target,to:a.to}};
  }
 }
 if(best)return best.cmd;
 if(group&&s.round<=2)return {type:'end',revision:s.revision};
}

// 확장 전장에서는 출구·적과 가까운 후보만 골라 미리 본다. 실제 이동·타격 판정은 step에 맡긴다.
function commandForCourt(s){
 if(s.pendingLink)return {type:'link',revision:s.revision,to:null};
 const o=s.operation,foes=units(s).filter(v=>v.enemy);
 const goal=o.kind==='boss'?(s.field==='river'&&!s.boardChanges.gate?s.key:s.field==='eclipse'&&!o.unsealed?o.site:null):
  o.kind==='defend'?o.site:o.carrier?o.exit:o.site;
 const distanceFrom=queue=>{
  const scores=Object.fromEntries(queue.map(k=>[k,0]));
  for(const p of queue)for(const q of neighbors(p))if(scores[q]==null&&Number.isFinite(cost(s,q))){
   scores[q]=scores[p]+1;queue.push(q);
  }
  return scores;
 };
 const route=distanceFrom(goal?[goal]:[]);
 const guide=goal&&(o.carrier||allies(s).sort((a,b)=>route[pos(a)]-route[pos(b)])[0]?.id);
 const front=distanceFrom(foes.map(pos));
 let best;
 for(const u of allies(s).filter(u=>!u.acted)){
  const leader=u.id===guide;
  function estimate({p,path}){
   const range=reach(s,u,p),near=front[p]??30;
   const towards=leader?(p===goal?40:0)-(route[p]??40)*(o.kind==='defend'?3:6):0;
   return towards-2*near+(near<=range?10:0)+(tile(s,p)==='m'&&u.hp<u.maxHp?3:0)-path.length*.05;
  }
  const cells=Object.values(reachable(s,u).stops).map(a=>({...a,value:estimate(a)})).sort((a,b)=>b.value-a.value);
  for(const {p,path,value} of cells.slice(0,6)){
   const pv=preview({...s,commandLog:[],history:[]},u.id,p);
   const risk=pv.state.intents.flatMap(i=>i.hits).filter(h=>h.p===p).reduce((sum,h)=>sum+h.amount,0);
   for(const a of pv.actions){
    if(!['attack','wait','heal','cut','smash','aim'].includes(a.action))continue;
    const v=s.units[a.target],amount=a.chance?.amount?.[0]||0;
    const benefit=a.action==='heal'?2*amount:3*amount+(v&&v.hp<=amount?18:0)+(a.action==='cut'?4:0);
    const score=value+benefit-(risk>=u.hp?30:0)-risk*1.7;
    if(!best||best.score<score)best={score,cmd:{type:'turn',revision:s.revision,id:u.id,path,action:a.action,target:a.target,to:a.to}};
   }
  }
 }
 return best?.cmd||{type:'end',revision:s.revision};
}

function orders(s,attempt){
 const task=!attempt&&invitation(s);
 if(task)return task;
 const c=s.prep.court===1&&!attempt?commandForCourt(s):choose(s,attempt!==2);
 if(c.type!=='turn'||attempt===1)return c;
 const goal=trialState(s);
 if(goal&&!goal.acted&&goal.t.id===c.id)return c;
 const u=s.units[c.id],p=c.path.at(-1)||pos(u);
 if(u.secretUsed)return c;
 const options=preview(s,c.id,p).actions.filter(a=>a.action==='secret');
 let best;
 for(const a of options){
  const {hits,heals,shields,cost}=a.secret;
  const total=[...hits,...heals,...shields].reduce((v,t)=>v+t.amount,0);
  const boss=a.target===s.oath?.target;
  const value=total-cost+(boss?20:0)+(a.target===c.target?2:0);
  if(value>0&&(!best||best.value<value))best={value,target:a.target};
 }
 return best?{...c,action:'secret',target:best.target,to:null}:c;
}
function expedition(id){
 const n=episode(id).number,file=String(n).padStart(2,'0');
 storage.setItem(SAVE_KEYS.dev,serialize(cafe));
 book.sync();
 assert.equal(book.lockFor(id),'',id+' '+book.lockFor(id));
 const {career,profile}=book.data,crew=availableHeroes(career);
 assert.equal(Object.keys(career.wins).length,n-1);
 assert.equal(crew.length,4+Object.keys(joined).length);
 for(let attempt=0;attempt<4;attempt++){
  const team=teamFor(id,career,attempt);
  const start=book.make(id,{difficulty:0,team,front:attempt===3?0:1});
  assert.equal(start.prep.requestOwner,cafe.meta.createdAt);
  if(start.prep.court===1)assert.equal(new Set(start.oath.targets).size,2);
  assert.deepEqual(start.initialProfile,profile);
  const levels=team.map(k=>start.units[k].level);
  for(const [i,k] of team.entries()){
   assert.ok(crew.includes(k));
   assert.equal(levels[i],profile?.[k]?.level||1);
   if(joined[k])assert.ok(cafe.roster[k].usableFrom<=cafe.day);
  }
  let s=start;
  const chains=[];
  book.save(s);
  while(!s.result){
   assert.ok(s.commandLog.length<150);
   const deal=dealOath(s);
   const c=deal?link(s,deal,chains):orders(s,attempt);
   const r=step(s,c);
   assert.ok(r.ok,JSON.stringify(c));
   s=r.state;
   if(c.type==='oath'){
    const chain=chains.at(-1);
    assert.equal(s.units[chain.target].hp,chain.hp-chain.amount);
    assert.equal(s.oath.light,chain.light);
    const event=r.events.find(e=>e.kind==='oath');
    assert.equal(event.target,chain.target);
    if(s.units[chain.target].commander)assert.ok(s.units[chain.target].hp>=1);
    assert.equal(event.countered,chain.countered);
    assert.equal(event.art||undefined,chain.art);
   }
   book.save(s);
   if(s.revision===4&&!s.result)s=replay(JSON.parse(storage.getItem(book.key)).run);
  }
  const {run}=JSON.parse(storage.getItem(book.key));
  assert.deepEqual(JSON.parse(JSON.stringify(replay(run))),JSON.parse(JSON.stringify(s)));
  const events=s.history.flatMap(row=>row.events);
  const arts=events.filter(e=>e.kind==='action'&&e.secret).map(e=>e.id);
  const stats={n,id,day:cafe.day,year:1+Math.floor((cafe.day-1)/36),kind:s.operation.kind,attempt:attempt+1,team,levels,
   trial:trialFor(id)?.id,earned:trialState(s)?.earned,crew,arts,round:s.round,result:s.result,commands:run.commandLog.length,
   front:run.prep.front,oath:run.prep.oath,court:run.prep.court,targets:s.oath?.targets,actions:events.filter(e=>e.kind==='action').map(e=>e.action),
   survivors:allies(s).length,chains,hp:team.map(k=>s.units[k].hp),after:team.map(k=>s.units[k].level)};
  write(file+(s.result==='win'?'':'-loss'+(attempt+1)),{career,profile,run,cafe,stats});
  appendFileSync(log,JSON.stringify(stats)+'\n');
  battles.push(stats);
  console.log(n,cafe.day,team.join('/'),levels.join('/'),s.result,s.round,'턴',chains.length,'연계');
  if(s.result!=='win'){
   assert.deepEqual(book.data.profile,profile);
   assert.deepEqual(book.data.career,career);
   continue;
  }
  if(s.operation.kind==='boss'||s.prep.court===1)assert.ok(chains.length&&events.some(e=>e.kind==='action'&&e.action!=='wait'));
  assert.equal(book.data.career.wins[id],1);
  assert.deepEqual(book.data.profile,s.profile);
  for(const k of team){first[k]??=n;played[k]=(played[k]||0)+1}
  for(const k of arts)secrets[k]=(secrets[k]||0)+1;
  const proof=book.data.requests[id],before=cafe.gold;
  const {gold}=cmd('defense.request',{proof});
  assert.ok(cmd('defense.request',{proof}).duplicate);
  assert.equal(cafe.gold,before+gold);
  return;
 }
 throw Error(n+'전 재도전 실패');
}
cmd('story.seen',{id:'prologue'});
for(let day=1;day<=180;day++){
 assert.equal(cafe.day,day);
 morning(day);
 if(day>=10&&(day-10)%3===0&&day<=163)expedition(fieldOrder[(day-10)/3]);
 cmd('shift.start');
 service(cafe,day<10?8:6,day%3===0);
 cmd('settlement.close');
 story();
 if(day%9===0){
  const loaded=deserialize(serialize(cafe));
  assert.ok(loaded.ok);
  cafe=loaded.state;
 }
}
const {profile,career}=book.data;
const result={ending:cafe.calendar.endingId,shifts:cafe.stats.shiftsCompleted,joined,first,played,secrets,requests:requestProgress(cafe),
 wins:Object.keys(career.wins).length,attempts:battles.length,commands:battles.reduce((sum,b)=>sum+b.commands,0),
 levels:Object.fromEntries(Object.entries(profile).map(([k,v])=>[k,v.level])),trials:career.trials,letters:career.trialLetters};
write('result',result);
console.log(result);
assert.ok(cafe.calendar.ended);
assert.equal(result.wins,52);
assert.equal(result.requests.paid,52);
assert.equal(result.shifts,180);
assert.equal(Object.keys(first).length,12);
assert.equal(Object.keys(secrets).length,12);
assert.equal(new Set(Object.values(joined).map(d=>Math.floor((d-1)/36))).size,5);
