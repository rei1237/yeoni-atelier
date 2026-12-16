import test from 'node:test';
import assert from 'node:assert/strict';
import {catPose,monsterPose} from '../src/render/hunt-classic.js';
import {actorDef} from '../src/render/assets.js';
import {ENEMIES} from '../src/data/hunt-kit.js';

test('영냥이 네 방향의 발 디딤, 시전, 참격을 원래 고해상도 시트에 맞춘다',()=>{
 for(const [row,facing] of ['down','left','right','up'].entries()){
  for(const action of ['walk','attack','special']){
   const poses=Array.from({length:12},(_,i)=>catPose(action,facing,i/12));
   assert.deepEqual([...new Set(poses.map(p=>p.col))],[0,1,2,3]);
   assert.ok(poses.every(p=>p.row===row&&p.rise>=0));
  }
  assert.equal(catPose('attack',facing,89/360).col,0);
  assert.equal(catPose('attack',facing,90/360).col,1);
  assert.equal(catPose('attack',facing,1).advance,0);
  assert.equal(catPose('special',facing,.5).key,'neo_cat_cast');
 }
});
test('사냥 적 전체의 공격·피격·퇴장 프레임이 시트 안에 있고 서한비의 호랑이 전용 시트를 보존한다',()=>{
 for(const [id,def] of Object.entries(ENEMIES)){
  for(const action of ['walk','hit','guard','attack','fall','idle'])for(let k=0;k<=12;k++){
   const pose=monsterPose(id,def,action,k/12);
   if(id==='boss_hanbi'){assert.equal(pose,null);continue}
   const {dimensions,frame}=actorDef(pose.key);
   assert.ok((pose.row+1)*frame.h<=dimensions[1]&&(pose.col+1)*frame.w<=dimensions[0],id);
  }
 }
 assert.equal(monsterPose('rabbit_scout',ENEMIES.rabbit_scout,'fall',.7).row,2);
 assert.equal(monsterPose('boss_hand',ENEMIES.boss_hand,'attack',.55).row,2);
});
