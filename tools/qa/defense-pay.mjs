// 새 메모리 카페로 의뢰를 모두 완료하고 지급마다 저장·복원과 중복 요청을 확인한다.
import assert from 'node:assert/strict';
import {trial} from '../expedition.mjs';
import {record} from '../../src/rpg/battle.js';
import {request,eligible,verifiedReward,pendingRequests} from '../../src/rpg/requests.js';
import {fieldOrder} from '../../src/rpg/episodes.js';
import {createGame} from '../../src/game/state.js';
import {serialize,deserialize} from '../../src/core/save.js';
import {registerDefenseRequests,dispatch} from '../../src/game/engine.js';
registerDefenseRequests(verifiedReward);
let s=createGame({dev:true,seed:613}),wins={},requests={},start=s.gold;
for(const id of fieldOrder){
 assert.ok(eligible(s,id,wins));
 const battle=trial(id,613,false,{raid:1,operation:1,requestOwner:s.meta.createdAt});
 assert.equal(battle.result,'win');
 requests[id]=record(battle);wins[id]=1;
}
const str=JSON.stringify({requests});
const store={getItem:()=>str};
for(const proof of pendingRequests(s,store)){
 const result=dispatch(s,{type:'defense.request',proof});
 assert.equal(result.gold,request(proof.mapId.slice(4)).gold);
 s=deserialize(serialize(s)).state;
 assert.ok(dispatch(s,{type:'defense.request',proof}).duplicate);
}
assert.equal(s.gold-start,51575000);assert.deepEqual(pendingRequests(s,store),[]);
console.log('52 victories',s.gold-start,'G',str.length,'bytes, 0 pending after reload');
