import {test} from 'node:test';
import assert from 'node:assert/strict';
import {openingLines,fieldStory} from '../src/rpg/field-story.js';
import {fieldOrder} from '../src/rpg/episodes.js';
import {homeNote,lastWin,rememberWin,routeNote} from '../src/rpg/homecoming.js';
import {expedition} from '../src/rpg/battle.js';
import {exchange} from '../src/rpg/dialogue.js';
import {newCareer,progress} from '../src/rpg/career.js';

test('52전의 이전 단서와 귀환 한 줄은 승리 후에만 열리며 기본 편성은 대화를 주고받는다',()=>{
 const store={setItem(k,v){this[k]=v},getItem(k){return this[k]}};
 const wins={};
 assert.equal(new Set(fieldOrder.map(homeNote)).size,52);
 for(const [i,id] of fieldOrder.entries()){
  assert.ok(homeNote(id));
  assert.equal(routeNote(id,wins),i?homeNote(fieldOrder[i-1]):'');
  rememberWin(store,id);assert.equal(lastWin(store,wins),undefined);
  wins[id]=1;assert.equal(lastWin(store,wins),id);
  const s=expedition(id),events=[{kind:'round'}];
  exchange(s,events);
  assert.equal(events.at(-1).a,fieldStory(id).action[0].text);
 }
 assert.equal(lastWin(store,{}),undefined);
});
test('원정 직행은 첫 약속·답장을 소급하지 않고 활동 이력과 실제 구매에만 반응한다',()=>{
 const empty=newCareer(),live=progress(empty,{type:'sync',cafe:{meta:{devData:true},farm:{harvests:1},hunter:{kills:2},ledger:{rewards:{'performance:1':{},'defense:1':{}}}}});
 const text=(id,c,m=null,s=null)=>openingLines(id,c,m,s).map(b=>b.t).join(' ');
 for(const id of ['road05','road20','road21','road22','hunt','keep'])assert.notEqual(text(id,empty),text(id,live));
 assert.notEqual(text('road06',live),text('road06',live,null,{meta:{devData:true},ap:{shopped:true}}));
 for(const id of ['garden','road11','road39','road50','road51','eclipse']){
  assert.doesNotMatch(text(id,empty),/답장|첫 손님|그날 빵/);
  assert.notEqual(text(id,empty),text(id,empty,{part:'done',paid:true}));
 }
 assert.match(text('eclipse',empty,{part:'done'}),/답장.*빵/);
 assert.deepEqual(empty,newCareer());
});
