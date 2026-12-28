import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fieldOrder} from '../src/rpg/episodes.js';
import {fieldArt,scenery} from '../src/rpg/field-guide.js';
import {restPose,advancePose,strikePose} from '../src/rpg/field-motion.js';
import {forecastLayer,threatZones} from '../src/rpg/tactical-tiles.js';
import {stridePlan} from '../src/rpg/stride.js';

test('전장마다 실제 원화의 유효한 구역을 쓰고 꽃등 마을과 다음 골목을 구별한다',()=>{
 for(const id of fieldOrder){
  const {name,cell,cols,margin}=fieldArt(id);
  assert.ok(existsSync(new URL('../art/operations/'+name+'.png',import.meta.url)),id);
  assert.ok(Number.isInteger(cell)&&cell>=0&&cell<cols*cols,id);
  assert.ok(margin>0&&margin<.5,id);
 }
 assert.equal(fieldArt('garden').name,'garden');
 assert.notDeepEqual(fieldArt('garden'),fieldArt('road02'));
});

test('이동·축소·배치 미리보기에서 같은 원화를 같은 판 좌표에 그리며 판 밖 여백만 달라진다',()=>{
 const original=globalThis.Image;
 globalThis.Image=class{width=1536;height=1024;naturalWidth=this.width};
 try{
  const s={field:'river',width:20,height:18};
  function frames(width,height,left,top,size){
   const calls=[];
   const c={drawImage(_img,...rect){calls.push(rect)},fillRect(){}};
   assert.ok(scenery(c,s,{width,height},left,top,size));
   return calls;
  }
  const full=frames(2000,1800,0,0,100);
  assert.equal(full.length,1);
  assert.deepEqual(frames(390,620,-180,-310,52),full);
  assert.deepEqual(frames(390,620,-270,-220,52),full);
  const zoomed=frames(1366,690,383,75,30);
  assert.deepEqual(zoomed[0],full[0]);
  assert.equal(zoomed.length,9);
  for(const [x,y,w,h] of zoomed){
   assert.ok(x>=768&&y>=0&&x+w<=1536&&y+h<=512);
  }
  assert.ok(Math.min(...zoomed.map(rect=>rect[4]))<=-383*100/30);
  assert.ok(Math.min(...zoomed.map(rect=>rect[5]))<=-75*100/30);
 }finally{
  if(original===undefined)delete globalThis.Image;
  else globalThis.Image=original;
 }
});

test('대기 중에는 조준받은 칸만 남고 동료 선택과 적 확인 때에는 전체 위험 판정과 일치한다',()=>{
 const s={prep:{retarget:1},units:{foe:{id:'foe',x:2,y:2,range:1}},board:{C3:'.',C4:'.'},boardChanges:{},
  intents:[{id:'foe',route:['C4'],hits:[{p:'C5'}],cells:['C5','B4'],fallbackCells:['D4']}]};
 const before=structuredClone(s);
 const idle=forecastLayer(s,{});
 assert.deepEqual([...idle.danger],['C5']);
 assert.equal(idle.fallback.size,0);
 assert.equal(idle.routes.length,0);
 for(const ui of [{id:'yeoni'},{inspect:'foe'},{pins:{ids:new Set(['foe'])}}]){
  const visible=forecastLayer(s,ui),actual=threatZones(s,ui.inspect);
  assert.deepEqual(visible.danger,actual.danger);
  assert.deepEqual(visible.fallback,actual.fallback);
  if(!ui.id)assert.deepEqual(visible.routes,s.intents);
 }
 assert.deepEqual(s,before);
});

test('연출을 생략하면 정지하고, 이동과 공격 모션은 지면의 원래 좌표로 복귀한다',()=>{
 const u=Object.freeze({id:'yeoni',form:'yeoni_pig'});
 const still=restPose(u,undefined,true);
 assert.equal(still.breath,0);assert.equal(still.lift,0);assert.equal(still.turn,0);
 assert.notEqual(restPose(u,67,true).breath,restPose(u,89,true).breath);
 assert.deepEqual(restPose({...u,acted:true},45),still);
 const a=[50,50],b=[150,50],plan=stridePlan(u.form,[a,b]);
 assert.ok(strikePose(a,b,.15).dx<0&&strikePose(a,b,.6).dx>0);
 assert.ok(strikePose(b,a,.6).dx<0);
 for(const t of [0,1]){
  const stride=plan.at(t),pose=advancePose(stride);
  assert.ok(Math.abs(pose.lift)<.001&&Math.abs(pose.turn)<.001);
  const strike=strikePose(a,b,t);
  assert.ok(Math.abs(strike.dx)<.001&&Math.abs(strike.dy)<.001&&Math.abs(strike.turn)<.001);
 }
});
