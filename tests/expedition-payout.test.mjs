import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {record} from '../src/rpg/battle.js';
import {requestPayout,verifiedReward,receiptKey} from '../src/rpg/requests.js';
import {trial} from '../tools/expedition.mjs';

test('의뢰 승리창은 출전한 카페의 정산 가능 여부를 보여 주고 원장과 전투를 그대로 둔다',()=>{
 const s=createGame({dev:true,edition:'five'});
 s.ledger.story['ev:obstruction']=true;
 s.stats.shiftsCompleted=72;
 s.yeoniGrowth.xp=11620;
 const battle=trial('garden',613,false,{raid:1,operation:1,growth:1,moonRank:0,requestOwner:s.meta.createdAt});
 const before=structuredClone({s,battle});
 const proof=record(battle);
 assert.equal(requestPayout(s,battle),'ready');
 assert.equal(verifiedReward(s,proof)?.key,receiptKey('garden'));
 for(const other of [null,{...s,meta:{...s.meta,createdAt:'other'}}]){
  assert.equal(requestPayout(other,battle),'detached');
  assert.equal(verifiedReward(other,proof),undefined);
 }
 const paused={...s,paused:true};
 assert.equal(requestPayout(paused,battle),'waiting');
 assert.equal(verifiedReward(paused,proof),undefined);
 const paid={...s,ledger:{...s.ledger,rewards:{[receiptKey('garden')]:{gold:100000}}}};
 assert.equal(requestPayout(paid,battle),'paid');
 assert.equal(requestPayout(s,{...battle,prep:{}}),'');
 assert.equal(requestPayout(s,{...battle,result:'quit'}),'');
 assert.equal(requestPayout(s,{...battle,prep:{...battle.prep,practice:1}}),'');
 assert.deepEqual({s,battle},before);
});
