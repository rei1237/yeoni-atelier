import test from 'node:test';
import assert from 'node:assert/strict';
import {command,expedition,preview,step,record,replay,project} from '../src/rpg/battle.js';
import {campaignIds} from '../src/rpg/fields.js';
import {attackStyle,raider} from '../src/rpg/raiders.js';
import {fieldReply,cafeReply} from '../src/ui/reactions.js';

test('청토끼 부대는 새 방어전의 다수다. 구 원정과 보스 편성은 보존한다',()=>{
 for(const id of campaignIds){
  const old=expedition(id),next=expedition(id,{raid:1});
  const enemies=Object.values(next.units).filter(u=>u.enemy);
  assert.ok(enemies.filter(u=>u.form==='blue_rabbit').length>enemies.length/2,id);
  for(const u of enemies){
   const prev=old.units[u.id];
   assert.deepEqual([prev.hp,prev.move,prev.range,prev.atk,prev.def],[u.hp,u.move,u.range,u.atk,u.def]);
   if(u.role==='boss')assert.equal(prev.form,u.form);
  }
 }
 const s=expedition('garden');
 assert.equal(s.units.left.form,'shade_blob');
 assert.ok(!step(s,command(s,'neo','D10','aim','left')).ok);
 assert.deepEqual(replay(record(s)),s);
});
test('약점 선택은 확정 전에 되돌릴 수 있고 피해 예측과 실제 명령 복원이 일치한다',()=>{
 const s=expedition('garden',{raid:1}),pv=preview(s,'neo','D10'),base=pv.actions.find(a=>a.action==='attack');
 assert.equal(raider(s.units.hand).weak,'smash');
 assert.equal(attackStyle(base,s.units.hand,'smash').chance.amount[0],9);
 for(const [style,n] of [['aim',9],['smash',6]]){
  const choice=attackStyle(base,s.units.left,style);
  assert.equal(choice.chance.F,0);
  const forecast=project(pv,'neo',choice);
  const r=step(s,command(s,'neo','D10',style,'left'));
  assert.ok(r.ok);assert.equal(r.state.units.left.hp,9-n);
  assert.equal(forecast.units.left.hp,r.state.units.left.hp);
  assert.deepEqual(replay(record(r.state)),r.state);
 }
 assert.equal(s.units.left.hp,9);
 assert.ok(!step(s,command(s,'neo','D10','aim','hand')).ok);
 assert.notEqual(fieldReply(s.units.neo),fieldReply({...s.units.neo,acted:true}));
 assert.match(cafeReply('luna',{carry:{}},true,false),/나를게/);
});
