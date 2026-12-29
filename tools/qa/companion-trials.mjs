// node tools/qa/companion-trials.mjs · 인연 임무 12개와 재회 6곳을 실제 전투 명령으로 달성한다.
import assert from 'node:assert/strict';
import {choose} from '../expedition.mjs';
import {trials,trialSites,trialFor,trialState,trialTeam} from '../../src/rpg/companion-trials.js';
import {newCareer,progress,loadout} from '../../src/rpg/career.js';
import {moonClass} from '../../src/game/route-gifts.js';
import {fieldOrder} from '../../src/rpg/episodes.js';
import {expedition,command,step,record,replay,preview} from '../../src/rpg/battle.js';
import {practiceBattle} from '../../src/rpg/practice.js';
import {reachable,allies,pos} from '../../src/rpg/board.js';

const crew=['neo','yeoni','luna'];
// 동료 영입·카페·사냥은 고정 표본이다. 장비는 +0으로 두고 승리로 얻은 레벨과 전직만 잇는다.
const cafe={meta:{devData:true},day:36,stats:{shiftsCompleted:22},hunter:{kills:500},
 roster:Object.fromEntries(trials.map(({id})=>[id,{usableFrom:1}])),
 ledger:{rewards:Object.fromEntries(Array.from({length:10},(_,i)=>['stage:neo:'+(i+1),{}]))}};
let career=progress(progress(newCareer(),{type:'story',cafe}),{type:'sync',cafe}),profile=null;
const prep=field=>({
 ...loadout(career,'2026-12-28'),team:trialTeam(crew,field,career),front:1,difficulty:0,raid:1,operation:1,
 growth:1,traits:1,pace:1,campaign:1,pincer:1,pressure:1,retarget:1,collection:1,secret:1,
 moonRank:moonClass(cafe,profile?.neo?.level).rank
});

// 미리보기의 실제 도달 칸과 예측값만 사용한다. 전투·기록·레벨은 엔진 명령으로만 진행한다.
function tacticalMove(s,t){
 const aid=t.id==='luna'||t.id==='bambi';
 const hurt=allies(s).some(u=>u.id!==t.id&&u.hp<u.maxHp);
 const id=aid&&!hurt?'yeoni':t.id,u=s.units[id];
 if(!u?.hp||u.acted||s.pendingLink)return;
 let best;
 for(const {p,path} of Object.values(reachable(s,u).stops)){
  const pv=preview({...s,history:[],commandLog:[]},id,p);
  const risk=pv.state.intents.flatMap(i=>i.hits).filter(h=>h.p===p).reduce((n,h)=>n+h.amount,0);
  for(const a of pv.actions){
   if(id!==t.id?a.action!=='secret':!t.check(a))continue;
   if(a.action==='heal'&&a.target===id)continue;
   const hits=a.secret?.hits||[],kills=hits.filter(h=>s.units[h.id].hp<=h.amount).length;
   if((id==='neo'||id==='raven')&&!kills)continue;
   const score=kills*22+hits.reduce((v,h)=>v+h.amount,0)-risk*4-path.length;
   if(!best||best.score<score)best={score,cmd:command(s,id,p,a.action,a.target,a.to)};
  }
 }
 return best?.cmd;
}
function run(start,t){
 let s=start,action,checked=false;
 while(!s.result&&s.round<=40){
  const attempt=!checked&&t&&tacticalMove(s,t);
  // 5전은 좌우의 적이 모여야 만자천홍이 두 명에게 닿는다.
  const gather=t?.id==='yeoni'&&!checked&&!attempt&&s.round<=2;
  const cmd=attempt||(gather?{type:'end',revision:s.revision}:choose(s));
  const next=step(s,cmd);
  assert.ok(next.ok,s.field);
  if(!checked&&t&&trialState(next.state)?.acted){
   action=next.events.find(e=>e.id===t.id&&e.kind==='action');
   if(!next.state.result){
    const undo=step(next.state,{type:'rewind',revision:next.state.revision});
    assert.ok(undo.ok);
    assert.equal(trialState(undo.state).acted,false);
    assert.deepEqual(replay(record(undo.state)),undo.state);
    const retry=step(undo.state,{...cmd,revision:undo.state.revision});
    assert.ok(retry.ok);
    assert.equal(trialState(retry.state).acted,true);
    s=retry.state;checked=true;continue;
   }
   checked=true;
  }
  s=next.state;
 }
 const restored=replay(JSON.parse(JSON.stringify(record(s))));
 assert.deepEqual(restored,s);
 if(t&&!s.prep.practice){
  assert.ok(checked,t.id);
  console.log(t.n,t.id,action.action,action.target,s.result,s.round,trialState(s).earned);
 }
 return s;
}

// 필살기의 체력 비용을 스스로 회복한 경우에는 다친 동료 회복으로 세지 않는다.
function selfHeal(id,p,target){
 const field=trials.find(t=>t.id===id).field;
 let s=expedition(field,prep(field),614);
 const own=step(s,command(s,id,p,'secret',target));
 assert.ok(own.ok,id);
 s=own.state;
 s=step(s,{type:'end',revision:s.revision}).state;
 const heal=step(s,command(s,id,pos(s.units[id]),'heal',id));
 assert.ok(heal.ok,id);
 assert.ok(heal.events.some(e=>e.kind==='heal'&&e.target===id&&e.amount>0));
 assert.equal(heal.events.filter(e=>e.kind==='heal').length,1);
 assert.equal(trialState(heal.state).acted,false);
}
selfHeal('luna','K13','right');
selfHeal('bambi','J14','left');

const practice=run(practiceBattle(),trials[0]);
assert.equal(practice.result,'win');
assert.equal(trialState(practice),null);
assert.equal(progress(career,{type:'win',state:practice}),career);

const sites=trials.flatMap(trialSites);
for(const field of fieldOrder.slice(0,Math.max(...sites.map(t=>t.n)))){
 const t=trialFor(field);
 // 이미 편지를 받은 재회 전장에서는 같은 동료를 직접 편성해 최단 기록을 비교한다.
 const setup=prep(field),best=t&&career.trials?.[t.id];
 if(best)setup.team=trialTeam(crew,field,{...career,trials:{}});
 const start=expedition(field,setup,613,profile);
 const s=run(start,t);
 assert.equal(s.result,'win',field);
 const updated=progress(career,{type:'win',state:s});
 if(t){
  assert.ok(trialState(s).earned,t.id);
  assert.equal(updated.trials[t.id],Math.min(best??s.round,s.round));
  if(best&&s.round<best)assert.equal(updated.trialLetters[t.id],field);
  assert.deepEqual(progress(updated,{type:'win',state:s}),updated);
  assert.deepEqual(trialTeam(crew,field,updated),crew);
 }
 career=updated;profile=s.profile;
}
assert.equal(Object.keys(career.trials).length,trials.length);
assert.equal(career.spent,0);
console.log('인연 임무',career.trials,'사용 광석',career.spent);
