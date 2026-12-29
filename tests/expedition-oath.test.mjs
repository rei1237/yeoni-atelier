import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {expedition,step,record,replay} from '../src/rpg/battle.js';
import {practiceBattle} from '../src/rpg/practice.js';
import {dealOath,readChain} from '../src/rpg/oath.js';
import {allies,xy,pos,neighbors} from '../src/rpg/board.js';
import {createGame} from '../src/game/state.js';
import {dispatch} from '../src/game/engine.js';
import {foodPatienceMs} from '../src/game/cafe.js';
import {charmDay} from '../src/game/fortune-charm.js';
import {extraHeroes,badgeId} from '../src/rpg/crew.js';

const draw=(s,picks=[2,0,1])=>step(s,{type:'oath',revision:s.revision,picks});
test('서약은 새 세 보스전에서만 열고 모의전과 기존 전투 기록의 규칙을 구분한다',()=>{
 for(const id of ['river','hunt','eclipse']){
  const prep={operation:1,raid:1},past=expedition(id,prep),s=expedition(id,{...prep,oath:1});
  assert.equal(dealOath(past),null);
  assert.equal(draw(past).ok,false);
  const deal=dealOath(s);
  assert.equal(deal.boss.role,'boss');assert.equal(deal.hand.length,5);
  assert.equal(new Set(deal.hand.map(c=>c.id+c.kind)).size,5);
  assert.equal(new Set(deal.hand.map(c=>c.kind)).size,3);
  assert.deepEqual(replay(record(past)),past);
 }
 assert.equal(dealOath(expedition('garden',{operation:1,oath:1})),null);
 assert.equal(dealOath(practiceBattle()),null);
 assert.equal(practiceBattle(true).prep.requestOwner,undefined);
});
test('선택 순서·문양·근접 거리와 길운이 피해와 달빛을 바꾸고 미리보기는 상태를 보존한다',()=>{
 const s=practiceBattle(true,1),a=structuredClone(s);
 const tide=readChain(s,[2,1,0]),leaf=readChain(s,[0,1,2]);
 assert.equal(tide.broken,true);assert.equal(leaf.broken,false);
 assert.ok(tide.shield>leaf.shield);assert.ok(leaf.light>tide.light);
 assert.ok(tide.rainbow);assert.deepEqual(s,a);
 const t=expedition('river',{...s.prep,charm:'stars'});
 assert.equal(t.oath.light,2);
 const release=readChain(t,[0,1,2]);
 assert.ok(release.burst);assert.ok(release.amount>leaf.amount);
 Object.assign(s.units.yeoni,xy(neighbors(pos(s.units.bell))[0]));
 assert.ok(readChain(s,[0,1,2]).amount>leaf.amount);
});
test('위조한 카드·중복·연속 사용은 거절하고 되감기와 저장 재생은 피해·보호막·행동을 복원한다',()=>{
 const s=practiceBattle(true);
 for(const picks of [null,'123',[0,1],[0,1,1],[0,1,-1],[1,2,5],[0,2,'3'],[0,1,1.5]])assert.equal(draw(s,picks).ok,false);
 const before=readChain(s,[2,0,1]),{state:t,ok}=draw(s);
 assert.ok(ok);assert.equal(t.units.bell.hp,before.after);
 assert.ok(allies(t).every(u=>!u.acted&&u.shield===before.shield));
 assert.equal(draw(t).ok,false);assert.deepEqual(replay(record(t)),t);
 const back=step(t,{type:'rewind',revision:t.revision}).state;
 assert.deepEqual(back.oath,s.oath);assert.deepEqual(back.units,s.units);
 assert.deepEqual(replay(record(back)),back);
 const next=step(t,{type:'end',revision:t.revision}).state;
 assert.equal(next.round,2);assert.ok(dealOath(next));assert.ok(allies(next).every(u=>!u.shield));
});
test('보스가 쓰러지기 전 수문과 봉인을 확인하고 이탈한 동료를 다시 뽑지 않는다',()=>{
 for(const id of ['river','hunt','eclipse']){
  const s=expedition(id,{operation:1,raid:1,oath:1});
  s.units.neo.hp=0;
  assert.ok(dealOath(s).hand.every(c=>c.id!=='neo'));
  const boss=s.units[s.oath.target];boss.hp=1;
  if(id!=='hunt'){
   const stopped=draw(s).state;assert.equal(stopped.units[boss.id].hp,1);assert.equal(stopped.result,null);
   if(id==='river')s.boardChanges.gate=true;else s.operation.unsealed=true;
  }
  const done=draw(s);assert.equal(done.state.result,'win');
  assert.equal(done.state.units[boss.id].hp,0);
  assert.equal(draw(done.state).ok,false);
 }
});
test('길운은 등록한 날 새로 시작한 영업에만 음식 대기 8초를 더한다',()=>{
 const play=(day,index)=>{
  const s=createGame({dev:true});s.ledger.story['ev:fortune']=true;
  const mark={type:'fortune.charm',day,index};
  assert.ok(dispatch(s,mark).ok);assert.equal(dispatch(s,mark).ok,false);
  assert.ok(dispatch(s,{type:'shift.start'}).ok);return s;
 };
 const normal=play(charmDay(),0),lucky=play(charmDay(),19),old=play('2000-12-31',19);
 assert.equal(foodPatienceMs(lucky),foodPatienceMs(normal)+8000);
 assert.equal(foodPatienceMs(old),foodPatienceMs(normal));
 assert.equal(lucky.shift.durationMs,600000);
});
test('월정서약 원화·보석과 원정대 초상의 로컬 경로를 확인한다',()=>{
 const paths=['lotus-court','command-jewels','yeon','neo','ln','yun','pje','moka'].map(k=>'art/oath/'+k+'.webp');
 paths.push('assets/ui/rose-frame.svg',...extraHeroes.map(id=>'assets/illustrated/portraits/'+badgeId(id)+'.webp'));
 for(const key of paths)assert.ok(existsSync(new URL('../'+key,import.meta.url)),key);
});
