import test from 'node:test';
import assert from 'node:assert/strict';
import {delivery} from '../src/data/deliveries.js';
import {scheduleFor,MAPS} from '../src/data/tactics.js';

test('배달 의뢰마다 다른 사연과 회신이 있고 저장 난수 없이 예고를 읽는다',()=>{
 const story=Array.from({length:20},(_,i)=>delivery(i+1));
 for(const key of ['sender','request','call','reply'])assert.equal(new Set(story.map(row=>row[key])).size,20);
 for(const map of Object.keys(MAPS))for(let level=1;level<=20;level++){
  const list=scheduleFor(level,map);
  assert.deepEqual(scheduleFor(level,map,()=>0),list);
  assert.ok(list.every((s,i)=>MAPS[map].routes[s.lane]&&(!i||s.at>list[i-1].at)));
  assert.equal(list.filter(s=>s.id==='boss1').length,level>=15?2:level>=5?1:0);
 }
});
