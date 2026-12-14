import test from 'node:test';
import assert from 'node:assert/strict';
import {scoreScene,scoreStatus,scoreControls} from '../src/audio/score.js';
test('장면 악보는 외부 재생기로 전환하지 않는다',()=>{
 for(const id of ['title','cafe','shift','farm','journey','camp','battle','boss','eclipse','victory','return']){
  scoreScene(id);assert.equal(scoreStatus().theme,id);assert.equal(scoreStatus().source,'score');
 }
 assert.doesNotMatch(scoreControls(),/data-ost/);
});
