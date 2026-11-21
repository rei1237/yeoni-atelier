import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {dispatch} from '../src/game/engine.js';
import {bondQuestion,BOND_DIALOGUES} from '../src/data/bond-dialogues.js';
import {DAILY_REPLIES} from '../src/data/bond-replies.js';
import {serialize,deserialize} from '../src/core/save.js';
import {BOND_STORIES} from '../src/story/bonds.js';

test('동료별 세 선택은 복원 후에도 같은 답과 보상으로 이어지고 중복 지급하지 않는다',()=>{
 for(const id of Object.keys(DAILY_REPLIES))for(let day=1;day<=BOND_DIALOGUES[id].length;day++)for(const choiceId of ['listen','practical','dismiss']){
  const initial=createGame();initial.day=day;initial.roster[id]={usableFrom:1};
  const s=deserialize(serialize(initial)).state,q=bondQuestion(s,id);
  assert.deepEqual(q,bondQuestion(initial,id));
  const answer=q.answers.find(a=>a.id===choiceId),before=s.affinity[id]||0;
  const r=dispatch(s,{type:'bond.talk',id,choiceId,token:q.token});
  assert.ok(r.ok,JSON.stringify({id,day,r}));assert.equal(r.line,answer.response);
  assert.equal(s.affinity[id]-before,answer.gain);
  const after=s.affinity[id];dispatch(s,{type:'bond.talk',id,choiceId,token:q.token});assert.equal(s.affinity[id],after);
 }
});
test('루나의 위로 선택은 쟁반 연습보다 먼저 나오며 배지 분기는 언니의 칭찬으로 이어진다',()=>{
 const scene=BOND_STORIES.luna[0];
 assert.ok(scene.findIndex(b=>b.choices)<scene.findIndex(b=>b.t?.includes('나랑 한 바퀴')));
 const apron=BOND_STORIES.luna[3].find(b=>b.choices).choices.find(c=>c.id==='apron');
 assert.match(apron.beats.at(-1).t,/루나야/);assert.equal(apron.beats.at(-1).s,'luna_sis');
});
