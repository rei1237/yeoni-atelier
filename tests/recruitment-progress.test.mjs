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
import {careerMonthStory} from '../src/story/career.js';
import {hanbiStory} from '../src/story/hanbi.js';
import {invitationRows,invitationBook} from '../src/ui/invitations.js';
import {armorySheet} from '../src/ui/armory.js';
import {SPEAKERS} from '../src/story/prologue.js';

const fresh=()=>createGame({dev:true,seed:613,edition:'five'});
const row=(s,id)=>recruitView(s).find(r=>r.id===id);
const recruit=(s,id)=>dispatch(s,{type:'recruit.complete',id});
const sync=(s,base={...newCareer(),storyCrew:true})=>progress(base,{type:'story',cafe:s});
const schedule={moka:3,solv:4,bambi:6,lune:8,raven:10};
const fiveSchedule={moka:3,yun:8,solv:16,museong:21,bambi:30,lune:36,seohanbi:44,raven:51};

test('5년판의 영입 조합 256가지 모두 60개월 대사와 당시의 회상 장면이 유효하다',()=>{
 const ids=Object.keys(fiveSchedule);
 for(let mask=0;mask<2**ids.length;mask++){
  const s=fresh();
  // 회상 시점에는 이후 만난 동료들도 명단에 남아 있다.
  for(const [i,id] of ids.entries())if(mask&(1<<i))s.roster[id]={usableFrom:3*fiveSchedule[id]+1};
  for(let index=0;index<60;index++){
   s.day=3*index+1;
   const scene=careerMonthStory(index,s);
   assert.ok(scene.length>=4&&scene[0].chapter?.[1],mask+' '+index);
   for(const beat of scene.slice(1)){
    assert.ok(beat.t&&!/undefined|NaN/.test(beat.t));
    // 모카는 첫해부터 마을 재료상으로 등장한다.
    if(index>=12&&ids.includes(beat.s))assert.ok(s.roster[beat.s]?.usableFrom<=s.day,mask+' '+index+' '+beat.s);
   }
  }
 }
});

test('공방·무성 의뢰 4조합과 달그늘 0~5개 단서가 매달 초대장에 반영된다',()=>{
 for(let quests=0;quests<4;quests++)for(let clues=0;clues<=HANBI_BEATS.length;clues++){
  const s=fresh();
  s.yunQuest={gold:10000,moonstone:0,status:quests&1?'complete':'active'};
  s.museongEncounter=!!(quests&2);
  for(const {storyId} of HANBI_BEATS.slice(0,clues))s.ledger.story['hanbi:'+storyId]=true;
  for(let month=0;month<60;month++){
   s.day=3*month+1;s.ledger.story['m'+month]=true;
   const rows=invitationRows(s);
   for(const [id,done] of [['yun',!!(quests&1)],['museong',!!(quests&2)],['seohanbi',clues===HANBI_BEATS.length]]){
    const row=rows.find(r=>r.id===id);
    assert.equal(row?.status==='available',done&&month>=fiveSchedule[id]);
    if(row?.status==='locked')assert.ok(row.note&&!/undefined|NaN/.test(row.note),id+' '+month);
   }
  }
 }
});

test('2년차 초대를 모두 미뤄도 장면마다 대답이 다르고 해당 달 전에 합류한 동료의 대화만 돌아온다',()=>{
 const s=fresh();
 const replies=Array.from({length:12},(_,i)=>careerMonthStory(i+12,s)[3].t);
 assert.equal(new Set(replies).size,12);
 s.roster.solv={usableFrom:55};
 assert.ok(!careerMonthStory(17,s).some(b=>b.s==='solv'));
 assert.ok(careerMonthStory(19,s).some(b=>b.s==='solv'));
});

test('5월 개업을 놓친 5년판은 현재 달 이야기 전에 한 번만 복구하고 이전 판의 순서는 바꾸지 않는다',()=>{
 const s=fresh();s.day=31;s.affinity.neo=65;
 assert.equal(worldMeetingAccess(s).unlocked,false);
 assert.equal(pendingStory(s),'m2');
 assert.ok(dispatch(s,{type:'story.seen',id:'m2'}).ok);
 assert.equal(worldMeetingAccess(s).available.length,0);
 assert.match(worldMeetingAccess(s).hint,/2년차 7월/);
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
  s.yunQuest={status:'complete'};s.museongEncounter=true;
  for(const {storyId} of HANBI_BEATS)s.ledger.story['hanbi:'+storyId]=true;
  for(let day=1;day<=totalTurns;day++){
   s.day=day;
   const month=calendarOf(day,turns).monthIdx;
   assert.equal(bondMonth(s),month);
   const five=s.calendar.edition==='five';
   const newcomer=five&&Object.keys(fiveSchedule).find(id=>fiveSchedule[id]===month);
   if(newcomer&&!s.ledger.story['m'+month]){
    assert.match(recruit(s,newcomer).reason,/이번 달 이야기/);
    const chapter=careerMonthStory(month,s);
    const event=row(s,newcomer).meetEvent;
    assert.ok(chapter.some(b=>b.t?.includes(event.title)));
    for(const line of event.lines){
     assert.ok(Object.values(SPEAKERS).some(v=>v.name===line.split(':')[0]));
     assert.ok(line.split(/(?<=[.!?])\s+/).length<=2,line);
    }
    assert.ok(dispatch(s,{type:'story.seen',id:'m'+month}).ok);
   }
   const roster=recruitView(s);
   for(const [id,first] of Object.entries(five?fiveSchedule:schedule)){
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

test('윤달·무성·검은 호랑이는 먼저 푼 의뢰를 기록하고 만남의 달에 초대한다',()=>{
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
 assert.match(hanbiStory(s,100).at(-1).t,/4년차 11월/);
 assert.match(recruit(s,'seohanbi').reason,/4년차 11월/);
 assert.equal(row(s,'seohanbi').status,'locked');
 s.yunQuest.status='complete';s.museongEncounter=true;
 const restored=deserialize(serialize(s)).state;
 const html=invitationBook(restored,null,()=>''),gear=armorySheet(restored,{armoryTab:'quests'});
 assert.doesNotMatch(html,/서한비|undefined|NaN/);
 assert.doesNotMatch(gear,/data-action="recruit.event"/);
 for(const [id,date] of [['yun','1년차 11월'],['museong','2년차 12월'],['seohanbi','4년차 11월']]){
  const waiting=invitationRows(restored).find(r=>r.id===id);
  assert.equal(waiting.stamp,date);
  assert.match(waiting.note,/약속을 지켰어요/);
  assert.equal(waiting.button,undefined);
 }
 s.day=133;
 assert.ok(dispatch(s,{type:'story.seen',id:'m2'}).ok);
 assert.equal(pendingStory(s),'m44');
 assert.ok(dispatch(s,{type:'story.seen',id:'m44'}).ok);
 assert.equal(row(s,'seohanbi').status,'available');
 assert.ok(recruit(s,'seohanbi').ok);
 assert.ok(availableHeroes(sync(s)).includes('seohanbi'));
});

test('예전 5년판에서 먼저 만난 멤버는 유지하며, 뒤늦게 스토리가 돌아와도 다시 초대하지 않는다',()=>{
 const s=fresh();
 s.day=31;s.recruitment.raven={status:'recruited',at:31};s.roster.raven={usableFrom:31};
 const restored=deserialize(serialize(s)).state;
 assert.equal(row(restored,'raven').status,'recruited');
 assert.equal(recruit(restored,'raven').ok,false);
 assert.ok(availableHeroes(sync(restored)).includes('raven'));
 assert.ok(!careerMonthStory(51,restored).some(b=>b.t?.includes('동료 초대장')));
});

test('청토끼는 결말과 정산 뒤에 초대한다. 완납을 서둘러도 5년차 이야기의 채권자 역할을 유지한다',()=>{
 const s=fresh();s.day=80;s.debt=0;s.gold=1000000;
 assert.match(recruit(s,'cheongtokki').reason,/결말/);
 Object.assign(s.calendar,{ended:true,endingId:'clear'});s.day=181;
 assert.equal(recruit(s,'cheongtokki').ok,false);
 assert.ok(dispatch(s,{type:'story.seen',id:'ending:clear'}).ok);
 s.gold--;assert.match(recruit(s,'cheongtokki').reason,/보유금/);
 s.gold++;assert.ok(recruit(s,'cheongtokki').ok);
 assert.equal(recruit(s,'cheongtokki').ok,false);
});
