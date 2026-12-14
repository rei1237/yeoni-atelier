import test from 'node:test';
import assert from 'node:assert/strict';
import {handValue} from '../src/ui/hand-cook.js';
import {craftHeat,newCraft,mixCraft,craftQuality} from '../src/ui/crafting.js';
import {cookingDifficulty} from '../src/data/cooking-quality.js';
import {cafeReply} from '../src/ui/reactions.js';
import {expedition} from '../src/rpg/battle.js';
import {raider} from '../src/rpg/raiders.js';

test('밀대는 위치를 따르고 잔은 누른 시간과 레시피 속도를 따른다',()=>{
 for(const [menu,oven] of [['flower_cookie',true],['fortune_latte',false]]){
  const c=newCraft(menu);
  assert.ok(mixCraft(c,100));
  const speed=cookingDifficulty(menu).speedMs;
  c.hand={oven,x:.5,start:100};
  assert.equal(craftHeat(c,100+speed*1.5),50);
  assert.equal(craftQuality(50,menu),'완벽');
  assert.equal(handValue(oven,-1,-.1,speed),0);
  assert.equal(handValue(oven,4000,1.1,speed),100);
  c.assist=true;
  assert.equal(craftHeat(c,4000),50);
  delete c.hand;c.assist=false;
  assert.equal(craftHeat(c,100),0);
 }
});
test('반복 인사보다 서빙·청소가 우선하고 주인공의 모습은 영업과 맞는다',()=>{
 assert.notEqual(cafeReply('yeoni',null,false,false,0),cafeReply('yeoni',null,false,false,1));
 assert.match(cafeReply('luna',{carry:{}},true,false,1),/나를게/);
 assert.match(cafeReply('luna_sis',{action:'clean'},true,false,1),/자리/);
});
test('의뢰의 세 보스는 정체와 약점이 구분된다',()=>{
 for(const [id,form,weak] of [['river','cheongtokki','smash'],['hunt','seohanbi_tiger','aim'],['eclipse','heukwol_fragment','smash']]){
  const boss=Object.values(expedition(id,{raid:1}).units).find(u=>u.form===form);
  assert.equal(raider(boss).weak,weak);
 }
});
