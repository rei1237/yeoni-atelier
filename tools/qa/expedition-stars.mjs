// node tools/qa/expedition-stars.mjs · 별 156개를 실제 이동·전투 명령으로 획득하고 재생한다.
import assert from 'node:assert/strict';
import {trial,choose} from '../expedition.mjs';
import {fieldOrder} from '../../src/rpg/episodes.js';
import {assignment} from '../../src/rpg/operation.js';
import {starBook,starCard} from '../../src/rpg/stars.js';
import {moonClass} from '../../src/game/route-gifts.js';
import {newCareer,progress,loadout} from '../../src/rpg/career.js';
import {expedition,command,step,record,replay} from '../../src/rpg/battle.js';
import {reachable,pos,dist} from '../../src/rpg/board.js';

// 카페·사냥 실적은 고정 표본이다. 동료 레벨, 전직, 광석, 장비는 실제 성장과 비용을 적용한다.
const team=['neo','yeoni','luna'];
const cafe={meta:{devData:true},stats:{shiftsCompleted:22},hunter:{kills:500},
 ledger:{rewards:Object.fromEntries(Array.from({length:10},(_,i)=>['stage:neo:'+(i+1),{}]))}};
let career=progress(newCareer(),{type:'sync',cafe}),profile=null,orders=0,battles=0;
function prep(front,difficulty){
 return {...loadout(career,'2026-12-28'),team,front,difficulty,raid:1,operation:1,storyCrew:true,
  growth:1,traits:1,pace:1,campaign:1,pincer:1,pressure:1,retarget:1,collection:1,secret:1,
  moonRank:moonClass(cafe,profile?.neo?.level).rank};
}
function settle(s){
 assert.equal(s.result,'win',s.field);
 career=progress(career,{type:'win',state:s});
 profile=s.profile;
 orders+=s.commandLog.length;battles++;
}

// 공격 위주 전술은 적 전멸로도 승리한다. 직접 수송할 때는 영냥이가 먼저 이동하고 나머지는 방어한다.
function escort(s){
 const {carrier,site,exit}=s.operation,goal=carrier?exit:site;
 const lead=s.units[carrier||'neo'];
 if(!lead.hp||s.pendingLink)return choose(s);
 if(lead.acted)return {type:'end',revision:s.revision};
 const row=Object.values(reachable(s,lead).stops).sort((a,b)=>dist(a.p,goal)-dist(b.p,goal))[0];
 if(dist(row.p,goal)<dist(pos(lead),goal))return command(s,lead.id,row.p,'wait');
 return choose(s);
}
for(const id of fieldOrder)settle(trial(id,613,false,prep(1,0),true,profile));
console.log('일반 52전',starBook(career).count,'개');
for(const id of team)for(const slot of [0,1])for(let level=0;level<6;level++){
 career=progress(career,{type:'forge',id,slot,level});
 assert.equal(career.gear[id][slot],level+1);
}
for(const id of fieldOrder){
 const front=Number(assignment(id)==='defend');
 settle(trial(id,613,false,prep(front,starCard(career,id).difficulty),true,profile));
}
console.log('어려움·고난도 52전',starBook(career).count,'개');
for(const id of fieldOrder){
 if(starCard(career,id).count===3)continue;
 assert.equal(assignment(id),'cargo',id);
 // 창가 의자는 좁은 길 대신 확장 전장으로 우회한다.
 let s=expedition(id,prep(Number(id==='road16'),0),613,profile);
 while(!s.result&&s.round<=24){
  const r=step(s,escort(s));assert.ok(r.ok);s=r.state;
 }
 assert.deepEqual(replay(record(s)),s);
 assert.equal(s.operation.safe,true,id);
 settle(s);
}
const book=starBook(career);
assert.equal(book.count,156);
assert.equal(book.complete,52);
assert.equal(book.next,null);
console.log({battles,orders,stars:book.count,regions:book.regions.map(r=>r.count)});
