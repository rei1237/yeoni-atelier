import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {ENEMIES} from '../src/data/hunt-kit.js';
import {TEMP} from '../src/config/balance.temp.js';
import {bearings,clipsFor,moonIndex,stride} from '../src/render/moon-layout.js';
import {catPose,enemyPose,endPose} from '../src/render/moon-actor.js';
import {clearFalls,fallsFor,rememberContact} from '../src/game/hunt-falls.js';
import {stepEnemyBehaviors} from '../src/game/enemy-behaviors.js';

test('방향과 동작마다 전용 셀이 있으며 마지막 컷은 다음 동작으로 넘어가지 않는다',()=>{
 for(const id of ['neo_cat',...Object.keys(ENEMIES)]){
  for(const folder of ['','small/'])assert.ok(existsSync('art/moon-motion/'+folder+id+'.webp'),id);
  const cells=new Set();
  for(const d of bearings)for(const [clip,[offset,n]] of Object.entries(clipsFor(id))){
   if(offset>=stride(id))continue;
   for(let i=0;i<=100;i++)cells.add(moonIndex(id,d,clip,i/100));
   assert.equal(moonIndex(id,d,clip,1),moonIndex(id,d,clip,.999));
   assert.equal(moonIndex(id,d,clip,-1),moonIndex(id,d,clip,0));
  }
  assert.equal(cells.size,stride(id)*4);
  assert.equal(Math.max(...cells),cells.size-1);
 }
});
test('영냥이의 90ms 참격과 피격, 시전, 마지막 자세가 전투 시계와 맞는다',()=>{
 const p={facing:'right',attackFacing:'up',swing:{at:100,hitAt:190,until:460},hurtUntil:175+TEMP.HUNT.HURT_IFRAME_MS};
 const cat=t=>catPose(p,t,null,false,1);
 assert.deepEqual(cat(190),['up','attack',.25]);
 assert.equal(cat(260)[1],'hit');
 p.cast={at:460,until:780,facing:'left'};
 assert.deepEqual(cat(620),['left','special',.5]);
 const h=Object.freeze({hunterId:'neo',status:'down'});
 assert.equal(endPose(h,500).elapsed,0);
 assert.deepEqual(catPose(p,620,endPose(h,1025),false,1),['left','fall',1]);
 assert.deepEqual(catPose(p,620,endPose(h,1026),true,1),['left','fall',1]);
 assert.deepEqual(catPose(p,620,null,true,1),['left','idle',0]);
});
test('예고와 돌진은 세로 조준을 유지하고 풀을 재사용하면 접촉 반동이 사라진다',()=>{
 const e={uid:1,facing:'right',aimX:.2,aimY:-.9,rolePhase:'warning',roleUntil:1750};
 const pose=t=>enemyPose(e,ENEMIES.rabbit_scout,t,1,false);
 assert.deepEqual(pose(1375),['up','attack',.25]);
 e.rolePhase='dash';e.roleUntil=2170;
 assert.deepEqual(pose(1750),['up','attack',.5]);
 e.rolePhase='approach';
 assert.deepEqual(pose(2170),['up','attack',.75]);
 e.hitAt=2500;
 assert.deepEqual(pose(2600),['right','hit',.5]);
 rememberContact(e,3000);
 assert.equal(pose(3040)[1],'attack');
 e.uid++;
 assert.equal(pose(3040)[1],'walk');
});
test('자폭한 적은 풀에서 빠져도 마지막 자세가 남는다',()=>{
 const e={type:'moon_bomber',x:10,y:15,rolePhase:'fuse',roleUntil:1000,uid:4,speed:70};
 const w={player:{x:500,y:500},enemies:{count:1,items:[e],release(){this.count--}},fx:[],hostile:[]};
 stepEnemyBehaviors({},w,1000,16);
 e.x=800;
 assert.equal(w.enemies.count,0);
 assert.equal(fallsFor(w)[0].x,10);
 clearFalls(w);
 assert.equal(fallsFor(w).length,0);
});
test('참격·강타 타점, 눈 깜박임과 정찰병 착지가 전용 원화에 맞는다',()=>{
 const cell=(id,clip,p)=>moonIndex(id,'down',clip,p);
 assert.equal(cell('neo_cat','attack',.25),9);
 assert.equal(cell('neo_cat','idle',.91),19);
 assert.equal(cell('rabbit_brute','attack',.49),5);
 assert.equal(cell('rabbit_brute','attack',.5),6);
 assert.equal(cell('rabbit_scout','attack',.75),7);
 assert.equal(cell('moon_bomber','attack',.48),4);
});
