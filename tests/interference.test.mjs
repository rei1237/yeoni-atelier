import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {pendingStory} from '../src/game/calendar.js';
import {dispatch} from '../src/game/engine.js';
import {serialize,deserialize} from '../src/core/save.js';
import {defenseOpen} from '../src/game/interference.js';

for(const dev of [false,true])test('개업과 상환 뒤 방해 사건을 한 번 보고 방어전을 연다 · dev='+dev,()=>{
 const s=createGame({dev}),open={type:'session.open',kind:'defense'};
 assert.equal(dispatch(s,open).ok,false);
 if(dev)assert.equal(dispatch(s,{type:'shift.start',gardenWatch:true}).ok,false);
 assert.ok(dispatch(s,{type:'story.seen',id:'m0'}).ok);
 s.day=9;s.stats.shiftsCompleted=8;
 assert.ok(dispatch(s,{type:'story.seen',id:'m2'}).ok);
 assert.equal(defenseOpen(s),false);
 assert.ok(dispatch(s,{type:'debt.repay',amount:100,requestId:'first'}).ok);
 assert.equal(pendingStory(s),'ev:obstruction');
 assert.equal(dispatch(s,open).ok,false);
 assert.ok(dispatch(s,{type:'story.seen',id:'ev:obstruction'}).ok);
 const loaded=deserialize(serialize(s)).state;
 assert.notEqual(pendingStory(loaded),'ev:obstruction');
 assert.ok(dispatch(loaded,open).ok);
});
