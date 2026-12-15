import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {frames} from '../src/render/stride-frames.js';
import {raidForm,huntForm,defenseForm,defenseGesture,enemySheet,paintStride} from '../src/render/stride-art.js';
import {ENEMIES as hunted} from '../src/data/hunt-kit.js';
import {ENEMIES,threat} from '../src/data/tactics.js';

test('원정 5직군, 두 시기 방어 16종과 사냥 적이 전용 시트에서 여섯 공격 자세를 쓴다',()=>{
 const roles=['signal','runner','guard','lurker','porter'].map(raid=>raidForm({form:'blue_rabbit',raid}));
 const defense=['shadows','zombies'].flatMap(ch=>Object.keys(ENEMIES).map(id=>defenseForm(ch,id,threat(ch,id))));
 const hunt=Object.entries(hunted).filter(([id])=>id!=='boss_hanbi').map(([id,e])=>huntForm(id,e));
 assert.equal(raidForm({form:'blue_rabbit'}),'blue_rabbit');
 for(const group of [roles,defense,hunt]){
  assert.equal(new Set(group.map(enemySheet)).size,group.length);
  for(const form of group){
   const sheet=enemySheet(form);
   assert.equal(frames[sheet]?.length,36,form);
   assert.ok(existsSync('art/stride/'+sheet+'.png'));
   const tiles=new Set();
   for(let i=0;i<60;i++){
    const ctx={save(){},restore(){},translate(){},scale(){},drawImage(img,x,y){tiles.add(x+','+y)}};
    assert.ok(paintStride(ctx,key=>{assert.equal(key,'../stride/'+sheet);return {width:1254}},form,2,'attack',i/60,10,10,50));
   }
   assert.equal(tiles.size,6,form);
  }
 }
});
test('후열 연사, 돌진 예고, 빠른 도약이 서로 다른 박자로 끝난다',()=>{
 assert.ok(defenseGesture({id:'gunner',attackAt:1},7));
 assert.equal(defenseGesture({id:'runner',attackAt:1},7),undefined);
 assert.ok(defenseGesture({windup:20,id:'boss1'},17).t<.5);
});
