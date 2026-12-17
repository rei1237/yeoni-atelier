import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {dispatch,registerDefenseRequests} from '../src/game/engine.js';
import {serialize,deserialize} from '../src/core/save.js';
import {trial} from '../tools/expedition.mjs';
import {record,expedition,step} from '../src/rpg/battle.js';
import {fieldOrder} from '../src/rpg/episodes.js';
import {eligible,verifiedReward,request,receiptKey,pendingRequests,requestProgress} from '../src/rpg/requests.js';

registerDefenseRequests(verifiedReward);
test('주민 의뢰 누계는 이 카페에 실제 지급된 사례금만 세고 판매와 보급 소비는 분리한다',()=>{
 const s=createGame({dev:true});
 const rewards=s.ledger.rewards;
 rewards['defense-request:unknown']={gold:5};
 rewards[receiptKey('garden')]={gold:250,used:1,sold:1};
 assert.deepEqual(requestProgress(s),{paid:1,total:52,gold:250});
 for(const id of fieldOrder.slice(1))rewards[receiptKey(id)]={gold:100};
 assert.deepEqual(requestProgress(s),{paid:52,total:52,gold:5350});
});
test('방어 의뢰 52건 · 의뢰별 사연과 특별 사례금',()=>{
 const all=fieldOrder.map(request);
 assert.equal(new Set(all.map(q=>q.reason)).size,52);
 assert.ok(all.every(q=>q.client&&q.reason&&q.gold>=100000));
 assert.deepEqual(all.filter(q=>q.boss).map(q=>q.gold),[2000000,4000000,10000000]);
});
test('새 카페의 의뢰 승리만 한 번 정산하고 금고와 원장을 함께 복원한다',()=>{
 const s=createGame({dev:true}),start=s.gold;
 const prep={raid:1,requestOwner:s.meta.createdAt};
 assert.ok(!eligible(s,'garden',{}));
 const early=record(trial('garden',613,false,{...prep,growth:1,operation:1}));
 assert.equal(dispatch(s,{type:'defense.request',proof:early}).ok,false);
 assert.equal(s.gold,start);
 s.ledger.story['ev:obstruction']=true;
 assert.ok(!eligible(s,'garden',{}));
 s.stats.shiftsCompleted=4;s.yeoniGrowth.xp=144;
 assert.ok(eligible(s,'garden',{}));
 assert.ok(!eligible(s,'eclipse',{}));
 const proof=record(trial('garden',613,false,prep)),cmd={type:'defense.request',proof};
 const store={getItem:()=>JSON.stringify({requests:{garden:proof}})};
 assert.deepEqual(pendingRequests(s,store),[JSON.parse(JSON.stringify(proof))]);
 const fresh=expedition('garden',prep,613);
 const quit=step(fresh,{type:'quit',revision:fresh.revision}).state;
 for(const invalid of [record(fresh),record(quit),{...proof,prep:{}},{...proof,commandLog:[{}]},{...proof,prep:{...prep,requestOwner:1}}])
  assert.equal(dispatch(s,{...cmd,proof:invalid}).ok,false);
 assert.equal(dispatch(createGame(),cmd).ok,false);
 assert.equal(s.gold,start);
 assert.ok(dispatch(s,cmd).ok);
 assert.equal(s.gold,start+100000);
 const saved=deserialize(serialize(s)).state;
 assert.ok(dispatch(saved,cmd).ok);
 assert.equal(saved.gold,s.gold);
 assert.equal(saved.ledger.rewards[receiptKey('garden')].gold,100000);
 assert.ok(!eligible(saved,'garden',{garden:1}));
 assert.deepEqual(pendingRequests(saved,store),[]);
});
