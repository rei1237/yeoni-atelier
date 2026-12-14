import {test} from 'node:test';
import assert from 'node:assert/strict';
import {expedition} from '../src/rpg/battle.js';
import {companionInfo} from '../src/rpg/companions.js';
import {heroes,ids} from '../src/rpg/fields.js';
import {equipment,crafts} from '../src/rpg/career.js';

test('동료 수첩은 여덟 전장의 실제 출전 동료와 현재 수치만 보여 준다',()=>{
 for(const id of ids){
  const s=expedition(id),before=structuredClone(s);
  for(const unit of Object.values(s.units)){
   const info=companionInfo(s,unit.id);
   if(unit.enemy){assert.equal(info,null);continue}
   assert.equal(info.u.hp,unit.hp);
   assert.equal(info.u.move,unit.move);
   assert.equal(info.links.length,heroes.length-1);
   assert.deepEqual(info.gear.map(g=>g.name),crafts[unit.id]);
   assert.ok(info.finisher.includes(unit.finisher));
  }
  assert.deepEqual(s,before);
 }
});

test('장비 강화 표시, 인연 순서와 필살기 분기는 전투 스냅숏을 따른다',()=>{
 const gear=[3,6,9],bonus=equipment(gear);
 const s=expedition('river',{gear:{neo:gear},bonds:{'neo.yeoni':4,'luna.neo':2}});
 const neo=companionInfo(s,'neo');
 assert.deepEqual(neo.gear.map(g=>g.level),gear);
 assert.equal(neo.gear[0].line,'공격 +'+bonus.atk+' · 기량 +'+bonus.skill);
 assert.equal(neo.gear[2].line,'행운 +'+bonus.luck+' · 필살 +'+bonus.crit+'%p');
 assert.deepEqual(neo.links.map(l=>l.level),[4,2,0]);
 assert.deepEqual(companionInfo(s,'luna').finisher,['월광의 가호','월광심판','은월의 인도']);
 assert.equal(companionInfo(s,'yun'),null);
});
