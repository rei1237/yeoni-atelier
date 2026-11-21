import test from 'node:test';import assert from 'node:assert/strict';
import {ASSETS} from '../src/render/assets.js';
import {DEST1NOVA_MEMBERS} from '../src/data/dest1nova-profiles.js';
test('밤비 기본·네 의상·공연·대화는 새 외형을 쓰고 네오 에셋은 유지한다',()=>{
 for(const key of ['bambi','bambi@bambi_formal','bambi@bambi_moon','bambi@bambi_garden','bambi@bambi_swim','bambi_stage'])assert.match(ASSETS.actors[key].path,/_v2\.webp$/);
 for(const group of ['portraits','talking','badges'])assert.match(ASSETS[group].bambi.path,/_v2\.webp$/);
 for(const style of ['formal','moon','garden','swim']){
  const d=ASSETS.actors['bambi@bambi_'+style];assert.deepEqual(d.directions,['down','left','right','up']);assert.equal(d.states.idle.frameOffset,0);assert.equal(d.states.walk.frames,4);
  for(const group of ['portraits','wardrobe'])assert.match(ASSETS[group]['bambi@bambi_'+style].path,/_v2\.webp$/);
 }
 assert.deepEqual(ASSETS.actors.bambi_stage.stateRows,{sing:0,dance:1,greet:2});
 assert.match(ASSETS.actors.neo_stage.path,/\/neo_stage\.webp$/);
 assert.match(DEST1NOVA_MEMBERS.find(x=>x.id==='bambi').humanLook,/회갈색/);
});
