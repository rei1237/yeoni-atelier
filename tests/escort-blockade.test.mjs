import test from 'node:test';
import assert from 'node:assert/strict';
import {expedition,record,replay,step} from '../src/rpg/battle.js';
import {xy} from '../src/rpg/board.js';
import {campaignIds} from '../src/rpg/fields.js';
import {starterDeck} from '../src/rpg/oath-deck.js';
import {dealOath,playOath} from '../src/rpg/oath.js';
import {openingLines} from '../src/rpg/field-story.js';
import {blockade,onFall,onSite,outcome,missionText,objectiveTip,sealPreview} from '../src/rpg/operation.js';

const prep={deck:starterDeck(),oath:2,court:1,operation:1,front:1,raid:1,retarget:1};
const stage=(n,overrides={})=>expedition(campaignIds[n-1],{...prep,...overrides});

test('확장 고난도 네 전장에서만 각 지휘관에게 한 번씩 대응하며 저장 판본을 보존한다',()=>{
 const paired={difficulty:2,pairedSeal:1};
 for(const n of [40,43,46,49]){
  const s=stage(n,paired);
  assert.equal(s.operation.pairedSeal,true);
  assert.equal(replay(record(s)).operation.pairedSeal,true);
  assert.equal(new Set(s.oath.targets).size,2);
  assert.match(objectiveTip(s),/한 번씩/);
  const [a,b]=s.oath.targets;
  assert.equal(sealPreview(s,a),'봉쇄 해제 1/2');
  s.operation.answers[a]=1;
  assert.match(sealPreview(s,a),/봉쇄 유지/);
  assert.equal(sealPreview(s,b),'귀환로 개방');
  for(const id of [a,b]){
   const copy=structuredClone(s);
   copy.units[id].hp=0;
   assert.equal(blockade(copy),'open');
  }
  const old=replay(record(stage(n,{difficulty:2})));
  old.operation.answers[a]=old.operation.answers[b]=1;
  assert.equal(blockade(old),'closed');
  old.operation.answers[a]=2;
  assert.equal(blockade(old),'open');
  for(const opts of [{difficulty:0},{difficulty:1},{front:0},{practice:1},{court:0},{deck:null}]){
   assert.equal(stage(n,{...paired,...opts}).operation.pairedSeal,undefined);
  }
 }
 for(const n of [20,22,24,28,30,34,35,37,38,41,47,50]){
  const s=stage(n,paired);
  assert.equal(s.operation.pairedSeal,undefined);
  assert.match(objectiveTip(s),/같은 지휘관/);
 }
});

test('40전 수송대장에게 다시 대응해도 진척은 유지되고 다른 지휘관에게 대응해야 열린다',()=>{
 const s=stage(40,{difficulty:2,pairedSeal:1}),[first,other]=s.oath.targets;
 for(const previous of [first,other]){
  const copy=structuredClone(s),events=[];
  copy.operation.answers[previous]=1;
  // 40전 수송대장의 겹짐에 홍련 두 장으로 대응한다.
  assert.ok(playOath(copy,[2,3,0],events,first));
  assert.equal(copy.operation.answers[first],1);
  assert.equal(blockade(copy),previous===first?'closed':'open');
  assert.match(events.find(e=>e.kind==='incident').text,previous===first?/이미 대응/:/귀환로 개방/);
 }
});

test('첫 봉쇄 구출·수송에 출전한 영냥이만 귀환 방법을 말하고 저장 명령은 바뀌지 않는다',()=>{
 for(const n of [20,22,24]){
  for(const lead of ['neo','yun'])for(const deck of [starterDeck(),null]){
   const s=stage(n,{team:[lead,'yeoni','luna'],deck}),before=structuredClone(record(s));
   const lines=openingLines(s.field,{},null,null,s);
   const cue=lines.find(line=>line.t.includes('월정서약으로'));
   assert.equal(!!cue,!!deck&&lead==='neo'&&n!==24);
   if(cue){
    assert.equal(cue.s,'neo_cat');
    assert.match(cue.t,n===20?/관객/:/악보/);
    assert.ok(cue.t.length<=72);
   }
   if(deck){
    assert.match(missionText(s),/서약 대응 0\/2/);
    assert.match(objectiveTip(s),/운반자 주변 두 칸/);
   }
   assert.deepEqual(record(s),before);
  }
 }
});

function arrive(s,p){
 const u=s.units.neo;
 Object.assign(u,xy(p));
 onSite(s,u,[]);
}

test('후반 구출·수송 16곳에만 봉쇄가 생기며 기존 기록과 연습은 그대로다',()=>{
 const blocked=[];
 for(const [i] of campaignIds.entries()){
  const s=stage(i+1);
  if(blockade(s)==='closed'){
   blocked.push(i+1);
   assert.equal(s.oath.targets.length,2);
   assert.deepEqual(s.operation.answers,{});
   assert.match(missionText(s),/대응 0\/2/);
   assert.match(objectiveTip(s),/같은 지휘관/);
  }else assert.equal(blockade(s),null);
 }
 assert.deepEqual(blocked,[20,22,24,28,30,34,35,37,38,40,41,43,46,47,49,50]);
 for(const changes of [{deck:null},{front:0},{practice:1}]){
  const s=stage(20,changes);
  assert.equal(blockade(s),null);
  assert.equal(s.operation.answers,undefined);
  arrive(s,s.operation.site);
  arrive(s,s.operation.exit);
  assert.equal(outcome(s,[]),'win');
 }
});

test('출구에서 기다리다 두 지휘관 중 아무나 쓰러지면 승리하며 출구를 떠나면 다시 와야 한다',()=>{
 for(const index of [0,1]){
  const s=stage(35),op=s.operation;
  arrive(s,op.site);arrive(s,op.exit);
  assert.equal(op.safe,true);
  assert.equal(outcome(s,[]),null);
  if(index===1){
   arrive(s,op.site);
   assert.equal(op.safe,false);
  }
  s.units[s.oath.targets[index]].hp=0;
  assert.equal(blockade(s),'open');
  assert.match(missionText(s),/귀환로 개방/);
  assert.equal(outcome(s,[]),index===0?'win':null);
  arrive(s,op.exit);
  assert.equal(outcome(s,[]),'win');
 }
});

test('서로 다른 대응은 합산하지 않고 같은 표적 두 번째 대응이 출구에서 즉시 승리로 이어진다',()=>{
 const s=stage(22),op=s.operation;
 const [a,b]=s.oath.targets;
 arrive(s,op.site);arrive(s,op.exit);
 op.answers[a]=op.answers[b]=1;
 assert.equal(blockade(s),'closed');
 assert.match(missionText(s),/대응 1\/2/);
 const {hand,pattern}=dealOath(s,b);
 // 22전의 종탑 감찰관은 둘째 장 문양으로 대응한다.
 assert.equal(pattern.slot,1);
 const check=success=>{
  const middle=hand.findIndex(c=>(c.kind===pattern.kind)===success);
  const [first,last]=[0,1,2,3,4].filter(k=>k!==middle);
  const r=step(s,{type:'oath',target:b,revision:0,picks:[first,middle,last]});
  assert.ok(r.ok);
  return r.state;
 };
 assert.equal(blockade(check(false)),'closed');
 const t=check(true);
 assert.equal(t.operation.answers[b],2);
 assert.equal(blockade(t),'open');
 assert.equal(t.result,'win');
});

test('봉쇄 중 출구에서 쓰러지면 다음 동료가 인계할 때까지 승리를 보류한다',()=>{
 const s=stage(34),op=s.operation;
 arrive(s,op.site);arrive(s,op.exit);
 s.units.neo.hp=0;onFall(s,s.units.neo,[]);
 assert.equal(op.safe,false);
 assert.equal(op.site,op.exit);
 s.units[s.oath.targets[1]].hp=0;
 assert.equal(outcome(s,[]),null);
 Object.assign(s.units.yeoni,xy(op.site));
 onSite(s,s.units.yeoni,[]);
 assert.equal(outcome(s,[]),'win');
});
