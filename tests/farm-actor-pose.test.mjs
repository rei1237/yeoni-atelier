import test from 'node:test';
import assert from 'node:assert/strict';
import {farmActorPose} from '../src/ui/farm.js';
import {ASSETS} from '../src/render/assets.js';
test('농장 대기·이동은 새 정면 시트, 작업은 인물별 농장 시트를 쓴다',()=>{
 const idle=farmActorPose(null,Infinity,false);assert.equal(idle.key,'yeoni_farm_front');assert.equal(idle.facing,'down');assert.equal(idle.animationFrame,0);
 const walk=farmActorPose(null,Infinity,true);assert.equal(walk.key,'yeoni_farm_front');assert.equal(walk.state,'walk');assert.equal(walk.facing,'down');
 for(const kind of ['plant','water','tend','harvest']){
  const pose=farmActorPose({kind},950,false);assert.equal(pose.key,'yeoni_farm_v2');assert.equal(pose.state,kind);assert.equal(pose.animationFrame,2);assert.equal(pose.facing,'down');assert.ok(ASSETS.actors[pose.key].states[kind]);
  assert.equal(farmActorPose({kind,actor:'neo_cat'},950,false).key,'neo_cat_farm');
  assert.equal(farmActorPose({kind},950,false,true).animationFrame,3);
 }
});
