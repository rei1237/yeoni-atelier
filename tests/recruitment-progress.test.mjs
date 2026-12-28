import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {dispatch} from '../src/game/engine.js';
import {pendingStory,calendarOf} from '../src/game/calendar.js';
import {recruitView} from '../src/game/economy.js';
import {worldMeetingAccess} from '../src/game/world-meetings.js';
import {hiddenGuestQuest} from '../src/game/hidden-guest.js';
import {bondMonth} from '../src/data/bonds.js';
import {HANBI_BEATS} from '../src/data/hunt-stages.js';
import {serialize,deserialize} from '../src/core/save.js';
import {newCareer,progress} from '../src/rpg/career.js';
import {availableHeroes} from '../src/rpg/crew.js';

const fresh=()=>createGame({dev:true,seed:613,edition:'five'});
const row=(s,id)=>recruitView(s).find(r=>r.id===id);
const recruit=(s,id)=>dispatch(s,{type:'recruit.complete',id});
const sync=(s,base={...newCareer(),storyCrew:true})=>progress(base,{type:'story',cafe:s});
const schedule={moka:3,solv:4,bambi:6,lune:8,raven:10};

test('5월 개업을 놓친 5년판은 현재 달 이야기 전에 한 번만 복구하고 이전 판의 순서는 바꾸지 않는다',()=>{
 const s=fresh();s.day=31;s.affinity.neo=65;
 assert.equal(worldMeetingAccess(s).unlocked,false);
 assert.equal(pendingStory(s),'m2');
 assert.ok(dispatch(s,{type:'story.seen',id:'m2'}).ok);
 assert.equal(worldMeetingAccess(s).available.length,4);
 assert.equal(pendingStory(s),'m10');
 assert.ok(dispatch(s,{type:'story.seen',id:'m2'}).duplicate);
 assert.equal(s.outfits.owned.filter(id=>id==='host_first').length,1);
 const old=createGame();old.day=41;
 assert.equal(pendingStory(old),'m10');
});

test('가게를 내준 결말은 자유 플레이를 고른 뒤에만 미완료 사건과 숨은 동료를 이어 간다',()=>{
 const s=fresh();
 Object.assign(s.calendar,{ended:true,endingId:'bad'});
 for(const {stage} of HANBI_BEATS)s.ledger.rewards['stage:neo:'+stage]={};
 assert.equal(pendingStory(s),'ending:bad');
 assert.equal(dispatch(s,{type:'postgame.open'}).ok,false);
 assert.ok(dispatch(s,{type:'story.seen',id:'ending:bad'}).ok);
 assert.equal(pendingStory(s),null);
 assert.ok(dispatch(s,{type:'postgame.open'}).ok);
 const after=deserialize(serialize(s)).state;
 for(const id of [...HANBI_BEATS.map(b=>'hanbi:'+b.storyId),'ev:bloom']){
  assert.equal(pendingStory(after),id);
  assert.ok(dispatch(after,{type:'story.seen',id}).ok);
 }
 assert.ok(recruit(after,'seohanbi').ok);
 assert.ok(availableHeroes(sync(after)).includes('seohanbi'));
 assert.equal(pendingStory(after),null);
});

test('새 180순과 기존 96주의 초대일·인연 기록은 저장의 실제 달력을 쓴다',()=>{
 for(const s of [fresh(),createGame({dev:true})]){
  const {turnsPerMonth:turns,totalTurns}=s.calendar;
  s.hostbar.open=true;s.affinity.neo=65;
  for(let day=1;day<=totalTurns;day++){
   s.day=day;
   const month=calendarOf(day,turns).monthIdx;
   assert.equal(bondMonth(s),month);
   const roster=recruitView(s);
   for(const [id,first] of Object.entries(schedule)){
    const r=roster.find(r=>r.id===id);
    assert.equal(r.status,month>=first?'available':'locked',day+' '+id);
    assert.equal(!r.lock,month>=first);
   }
  }
 }
});

test('5년차에 처음 영입해도 만남 순서가 뒤엉키지 않으며 읽은 초대장만 원정과 후속 이야기에 반영된다',()=>{
 const s=fresh();
 assert.equal(s.calendar.turnsPerMonth,3);
 s.day=179;s.hostbar.open=true;s.affinity.neo=19;
 assert.match(worldMeetingAccess(s).hint,/19 \/ 20/);
 assert.doesNotMatch(worldMeetingAccess(s).hint,/1년차|7월/);
 assert.match(recruit(s,'raven').reason,/19 \/ 65/);
 s.affinity.neo=65;
 assert.doesNotMatch(row(s,'bambi').meetEvent.lines.join(' '),/솔브가 와 줘서/);
 assert.doesNotMatch(row(s,'moka').meetEvent.title,/6월/);
 let career=sync(s);
 assert.equal(availableHeroes(career).length,4);
 for(const id of ['raven','bambi','lune','solv','moka']){
  assert.ok(recruit(s,id).ok);
  assert.equal(dispatch(s,{type:'cast.story',id}).ok,false);
  const saved=deserialize(serialize(s)).state;
  career=sync(saved,career);
  assert.ok(availableHeroes(career).includes(id));
  assert.equal(recruit(s,id).ok,false);
 }
 assert.equal(s.stats.recruited,5);
 s.day++;
 for(const id of Object.keys(schedule))assert.ok(dispatch(s,{type:'cast.story',id}).ok);
 const restored=deserialize(serialize(s)).state;
 assert.ok(Object.keys(schedule).every(id=>restored.ledger.story['cast:'+id]));
 assert.equal(availableHeroes(sync(restored,career)).length,9);
});

test('윤달·무성·검은 호랑이 영입 거절 이유는 달력 대신 실제 다음 조건을 안내한다',()=>{
 const s=fresh();
 assert.match(recruit(s,'yun').reason,/6단계/);
 s.hunter.maxStage=7;
 assert.match(recruit(s,'yun').reason,/공방 거래/);
 s.yunQuest={gold:10000,moonstone:0,status:'locked'};
 assert.match(recruit(s,'yun').reason,/부탁/);
 assert.ok(dispatch(s,{type:'yun.quest'}).ok);
 assert.match(recruit(s,'yun').reason,/보스/);
 assert.match(recruit(s,'museong').reason,/90초/);
 assert.equal(hiddenGuestQuest(s).revealed,false);
 for(const {storyId,stage} of HANBI_BEATS){
  assert.match(recruit(s,'seohanbi').reason,new RegExp(stage+'단계'));
  s.ledger.rewards['stage:neo:'+stage]={};
  for(let i=0;i<24&&pendingStory(s);i++){
   const next=pendingStory(s);
   assert.ok(dispatch(s,{type:'story.seen',id:next}).ok);
  }
  assert.ok(s.ledger.story['hanbi:'+storyId]);
 }
 assert.equal(row(s,'seohanbi').status,'available');
 assert.ok(recruit(s,'seohanbi').ok);
 assert.ok(availableHeroes(sync(s)).includes('seohanbi'));
});
