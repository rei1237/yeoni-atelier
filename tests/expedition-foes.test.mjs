import test from 'node:test';
import assert from 'node:assert/strict';
import {foePose} from '../src/rpg/foes.js';
import {ids,buildField} from '../src/rpg/fields.js';

test('원정 모든 전장의 적 형태와 네 방향 동작이 대응한다',()=>{
 const forms=new Set(ids.flatMap(id=>Object.values(buildField(id,{difficulty:2}).units).filter(u=>u.enemy).map(u=>u.form)));
 assert.deepEqual([...forms].sort(),['blue_rabbit','cheongtokki','clock','heukwol_fragment','seohanbi_tiger','shade_bat','shade_blob','shade_hand']);
 for(let dir=0;dir<4;dir++){
  const poses=row=>Array.from({length:8},(_,i)=>foePose(row+dir,i));
  const attack=poses(0),hurt=poses(4),down=poses(8),walk=poses(12);
  assert.equal(attack[4].strike,1);
  assert.equal(attack[0].strike,attack[7].strike);
  assert.ok(hurt[2].hurt>0&&hurt[5].hurt<0);
  assert.equal(down[0].fall,0);assert.equal(down[7].fall,1);
  assert.equal(walk[1].step,-walk[3].step);
  assert.ok(poses(16).every(p=>p.dir===dir&&p.back===(dir===3)&&p.side===(dir===1||dir===2)&&!p.strike&&!p.step&&!p.fall&&!p.hurt));
 }
});
