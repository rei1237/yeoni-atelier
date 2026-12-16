import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {dispatch,tick} from '../src/game/engine.js';
import {placeOrder,spawnCustomer} from '../src/game/cafe.js';
import {deserialize,serialize,memoryStorage} from '../src/core/save.js';
import {createSaveSlot} from '../src/ui/save-slot.js';

const checkpoint=s=>structuredClone([s.day,s.shift,s.stations,s.stock,s.orders,s.visits,s.customers,s.tray,s.ap,s.huntVisits,s.rng,s.gold]);
for(const kind of ['defense','performance']) test('두 주문이 있는 카페에서 '+kind+'에 들어갔다 복귀한다',()=>{
 const s=createGame({dev:true,seed:42});s.ledger.story['ev:obstruction']=true;assert.ok(dispatch(s,{type:'shift.start'}).ok);
 const guest=spawnCustomer(s,{kind:'regular'});
 for(let i=0;i<500&&s.customers[guest.id].state==='entering';i++)tick(s,100);
 const visit=s.visits[guest.visitId];placeOrder(s,visit,'americano');placeOrder(s,visit,'fortune_latte');
 assert.ok(visit.orderIds.length>=2);
 const before=checkpoint(s),r=dispatch(s,{type:'session.open',kind});assert.ok(r.ok);
 assert.equal(dispatch(s,{type:'session.open',kind}).ok,false);
 assert.equal(dispatch(s,{type:'shift.start'}).ok,false);
 tick(s,180000);assert.deepEqual(checkpoint(s),before);
 assert.ok(dispatch(s,{type:'session.close',sessionId:r.id}).ok);assert.equal(s.paused,false);
 assert.deepEqual(checkpoint(s),before);
 const elapsed=s.shift.elapsedMs;tick(s,100);assert.equal(s.shift.elapsedMs,elapsed+100);
});

test('구 저장 이행 후 재로드, 미완료 공연 무보상, 방어전 일시정지',()=>{
 const s=createGame();s.version=3;s.ledger.rewards['defense:shift-12']={gold:300};s.roster.seohanbi=true;
 const migrated=deserialize(serialize(s)).state;
 const again=deserialize(serialize(migrated)).state;
 assert.deepEqual(again,migrated);assert.equal(again.roster.seohanbi,true);
 assert.deepEqual(again.ledger.rewards['defense:shift-12'],{gold:300});
 for(const kind of ['defense','performance']){
  const candidate=structuredClone(again);dispatch(candidate,{type:'session.open',kind});
  if(kind==='performance')candidate.activity.run={id:'incomplete'};
  else {
    const sessionId=candidate.activity.id;
    assert.ok(dispatch(candidate,{type:'tactics.prepare',sessionId,map:'cafe',level:1}).ok);
    assert.ok(dispatch(candidate,{type:'tactics.launch',sessionId,runId:candidate.activity.battle.runId}).ok);
  }
  const restored=deserialize(serialize(candidate)).state;
  assert.equal(restored.gold,again.gold);
  assert.deepEqual(restored.ledger.rewards,again.ledger.rewards);
  if(kind==='performance')assert.equal(restored.activity,null);
  else assert.equal(restored.activity.battle.paused,true);
 }
});

test('저장 용량 부족과 다른 탭의 변경은 기존 체크포인트를 보존한다',async()=>{
 const store=memoryStorage(),s=createGame(),writer=createSaveSlot(store,'dev',null);
 await writer.acquire();assert.ok(writer.save(s,serialize).ok);
 const old=store.getItem('dev');
 const write=store.setItem;store.setItem=()=>{throw Error('quota');};
 s.gold++;const failed=writer.save(s,serialize);
 assert.equal(failed.ok,false);assert.equal(failed.previous.gold,s.gold-1);assert.equal(store.getItem('dev'),old);
 store.setItem=write;store.setItem('dev','{"newer":true}');
 assert.equal(writer.save(s,serialize).ok,false);assert.equal(store.getItem('dev'),'{"newer":true}');
});

test('종료 또는 다른 게임 진입 뒤 원래 세션으로 전송한 결과만 재조회한다',()=>{
 const s=createGame({dev:true,seed:512});s.ledger.story['ev:obstruction']=true;
 const {id:sessionId}=dispatch(s,{type:'session.open',kind:'defense'});
 dispatch(s,{type:'tactics.prepare',sessionId,map:'cafe',level:1});
 const b=s.activity.battle,runId=b.runId;
 dispatch(s,{type:'tactics.launch',sessionId,runId});b.schedule=[];
 dispatch(s,{type:'tactics.tick',sessionId,runId,ms:100});
 const receipt=b.receipt,gold=s.gold;assert.ok(receipt.base>0);
 const request={type:'tactics.settle',sessionId,runId};
 dispatch(s,{type:'session.close',sessionId});assert.deepEqual(dispatch(s,request).receipt,receipt);
 const other=dispatch(s,{type:'session.open',kind:'defense'});
 assert.equal(dispatch(s,{...request,sessionId:other.id}).ok,false);
 assert.deepEqual(dispatch(s,request).receipt,receipt);assert.equal(s.gold,gold);
});

test('읽을 수 없는 이전 체크포인트와 용량 초과를 함께 만나도 저장 오류를 돌려준다',async()=>{
 const storage=memoryStorage();storage.setItem('dev','{');
 const slot=createSaveSlot(storage,'dev',null);await slot.acquire();
 storage.setItem=()=>{throw Error('quota');};const result=slot.save(createGame(),serialize);
 assert.equal(result.ok,false);assert.equal(result.previous,null);
});

test('재로드한 편성 화면에서 배치 가능하고 읽을 수 없는 전투는 카페로 복구한다',()=>{
 const s=createGame();s.ledger.story['ev:obstruction']=true;const {id:sessionId}=dispatch(s,{type:'session.open',kind:'defense'});
 dispatch(s,{type:'tactics.prepare',sessionId,map:'cafe',level:1});
 assert.equal(deserialize(serialize(s)).state.activity.battle.paused,false);
 s.activity.battle={phase:'fighting',runId:'stale'};const loaded=deserialize(serialize(s)).state;
 assert.equal(loaded.activity,null);assert.equal(loaded.gold,s.gold);
 assert.ok(dispatch(loaded,{type:'session.open',kind:'performance'}).ok);
});
