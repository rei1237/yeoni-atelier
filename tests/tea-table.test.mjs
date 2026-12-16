import test from 'node:test';
import assert from 'node:assert/strict';
import {memories,teaTable} from '../src/ui/window-table.js';
import {createGame} from '../src/game/state.js';
import {clips,reelKey} from '../src/rpg/reels.js';
import {readFileSync,readdirSync} from 'node:fs';
import {extraHeroes} from '../src/rpg/crew.js';
import {fieldOrder} from '../src/rpg/episodes.js';
import {expedition} from '../src/rpg/battle.js';

test('티타임은 활동 영수증만 읽고 분기와 다시 보기에서 장부를 수정하지 않는다',()=>{
 const s=createGame({dev:true,seed:613});
 assert.deepEqual(memories(s).map(c=>c[0]),['opening']);
 for(const key of ['farm','hunt','performance','defense-request','tactics','defense'])s.ledger.rewards[key+':1']=true;
 const before=JSON.stringify(s);
 assert.equal(memories(s).length,7);
 for(const [tab] of memories(s)){
  assert.match(teaTable(s,{tab,no:1}),/다시 읽기/);
  assert.notEqual(teaTable(s,{tab,no:1}),teaTable(s,{tab,no:2}));
 }
 assert.equal(JSON.stringify(s),before);
});
test('기존 적과 신규 병과, 초대 동료를 포함한 25종 행동 시트가 네 방향에 존재한다',()=>{
 const dir='art/operations/cast',names=new Set([...extraHeroes,'lurker','blue_rabbit']);
 for(const raid of [0,1])for(const id of fieldOrder){
  for(const u of Object.values(expedition(id,{raid,operation:raid,difficulty:2}).units))names.add(reelKey(u));
 }
 assert.equal(Object.values(clips).reduce((n,x)=>n+x,0),57);
 assert.equal(names.size,25);assert.equal(readdirSync(dir).length,100);
 for(const name of names)for(let d=0;d<4;d++){
  const buf=readFileSync(dir+'/'+name+'-'+d+'.webp');
  assert.equal(buf.toString('ascii',8,12),'WEBP');
  assert.equal(buf.readUInt32LE(4)+8,buf.length);
  const size=['seohanbi_tiger','cheongtokki','heukwol_fragment'].includes(name)?3072:2048;
  assert.equal(buf.readUIntLE(24,3)+1,size);
  assert.equal(buf.readUIntLE(27,3)+1,size);
 }
});

import {dispatch,tick} from '../src/game/engine.js';
import {serialize,deserialize} from '../src/core/save.js';
import {DEFENSE} from '../src/game/cafe-defense.js';
test('경비는 직접 선택한 영업에만 시작하고 연습과 실전의 영수증을 구분한다',()=>{
 for(const practice of [true,false]){
  let s=createGame({dev:true,seed:613});
  s.ledger.story['ev:obstruction']=true;
  if(!practice){s.day=3;s.repaidTotal=10;s.hostbar.open=true}
  assert.ok(dispatch(s,{type:'shift.start',gardenWatch:true}).ok);
  s=deserialize(serialize(s)).state;
  if(s.paused)assert.ok(dispatch(s,{type:'resume'}).ok);
  const w=s.shift.gardenWatch;
  assert.equal(w.practice,practice);
  s.shift.elapsedMs=w.startMs-10;
  tick(s,9);assert.ok(!s.shift.defense);tick(s,1);tick(s,1500);
  const d=s.shift.defense;assert.equal(d.spawned,1);
  // 마지막 한 명까지 수동 지원으로 처리했을 때의 정산
  d.spawned=DEFENSE.count;d.enemies[0].hp=1;
  const cmd={type:'defense.repel',lane:d.enemies[0].lane},before=s.gold;
  assert.ok(dispatch(s,cmd).ok);assert.ok(d.won);
  assert.ok(!dispatch(s,cmd).ok);assert.equal(s.gold-before,practice?0:DEFENSE.reward);
  assert.equal(!!s.ledger.rewards['defense:'+s.shift.id],!practice);
 }
 const normal=createGame();dispatch(normal,{type:'shift.start',gardenWatch:true});
 assert.equal(normal.shift.gardenWatch,undefined);
});
