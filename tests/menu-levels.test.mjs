import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {MENU_ORDER,MENUS,menuLevel,menuUnlocked,menuRequirement} from '../src/data/menus.js';
import {yeoniThreshold} from '../src/data/yeoni-level.js';
import {serialize,deserialize} from '../src/core/save.js';
import {tryCombo} from '../src/game/recipe.js';
import {placeOrder,cook} from '../src/game/cafe.js';
import {seat,quietShift} from './helpers.mjs';

const fresh=['americano','fortune_latte','starlight_tea','flower_cookie'];
const available=s=>MENU_ORDER.filter(id=>menuUnlocked(s,id));
test('새 영업은 네 메뉴로 시작하며 25종 모두 연이 레벨과 각자 획득 경로를 지킨다',()=>{
 const s=createGame();
 assert.deepEqual(available(s),fresh);
 assert.deepEqual(available(deserialize(serialize(s)).state),fresh);
 s.yeoniGrowth.xp=yeoniThreshold(10);
 assert.deepEqual(available(s),[...fresh,'moon_pudding','lucky_sand']);
 s.bondRank.luna_sis=10;
 for(const id of MENU_ORDER)s.learned[id]=true;
 for(const [i,n] of [4,7,12,15,16,19,20,21,23,25].entries()){
  s.yeoniGrowth.xp=yeoniThreshold(i+1);
  assert.equal(available(s).length,n,'Lv.'+(i+1));
  for(const id of MENU_ORDER)assert.equal(menuUnlocked(s,id),menuLevel(id)<=i+1,id);
 }
});
test('미리 알아낸 조합은 저장되지만 해당 레벨 전에는 주문과 조리가 모두 잠긴다',()=>{
 const s=quietShift(),g=seat(s,{kind:'regular'}),visit=s.visits[g.vid];
 const id='moon_milk_tea';
 assert.ok(tryCombo(s,['tea','milk','sugar']).discovered);
 assert.match(menuRequirement(s,id),/Lv.2/);
 const stock={...s.stock};
 assert.equal(placeOrder(s,visit,id),null);
 assert.equal(cook(s,id).ok,false);
 assert.deepEqual(s.stock,stock);
 const saved=deserialize(serialize(s)).state;
 assert.equal(menuUnlocked(saved,id),false);
 saved.yeoniGrowth.xp=yeoniThreshold(2);
 assert.equal(menuUnlocked(saved,id),true);
});
test('재료 조합으로 수확·사냥·인연·직접 조리 등록 조건을 건너뛸 수 없다',()=>{
 assert.match(menuRequirement(createGame(),'night_dew_latte'),/밤이슬 꽃 수확 또는 특별 재료 퀘스트/);
 for(const id of ['lotus_berry_tart','lotus_moon','night_dew_latte','luna_crescent_latte','yeoni_moon_latte']){
  const s=createGame();s.yeoniGrowth.xp=yeoniThreshold(10);
  Object.assign(s.stock,MENUS[id].ingredients);
  tryCombo(s,Object.entries(MENUS[id].ingredients).flatMap(([key,n])=>Array(n).fill(key)));
  assert.equal(menuUnlocked(s,id),false,id);
 }
});
test('이전 일반·개발 저장은 기존 메뉴만 이관하고 새로 발견한 메뉴에는 조건을 적용한다',()=>{
 for(const dev of [true,false]){
  const s=createGame({dev});delete s.legacyMenus;
  s.bondRank.luna_sis=3;s.learned.lotus_moon=true;
  const old=deserialize(serialize(s)).state;
  for(const id of ['luna_crescent_latte','lotus_moon','lucky_sand','moon_pudding'])assert.ok(menuUnlocked(old,id),id);
  old.learned.honey_peach=true;
  const next=deserialize(serialize(old)).state;
  assert.equal(menuUnlocked(next,'honey_peach'),false);
  assert.ok(menuUnlocked(next,'lotus_moon'));
 }
});
