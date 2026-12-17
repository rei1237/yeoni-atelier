import test from 'node:test';
import assert from 'node:assert/strict';
import {quietShift,seat} from './helpers.mjs';
import {createGame} from '../src/game/state.js';
import {dispatch,tick} from '../src/game/engine.js';
import {yeoniThreshold,yeoniProgress,YEONI_GROWTH} from '../src/data/yeoni-level.js';
import {menuUnlocked,MENUS,INGREDIENTS,menuRequirement} from '../src/data/menus.js';
import {serialize,deserialize} from '../src/core/save.js';
import {survivalReward} from '../src/game/hunt-rewards.js';
import {settlementScreen} from '../src/ui/settlement.js';
import {sheetHtml} from '../src/ui/sheets.js';
import {signatureAction} from '../src/ui/food-gifts.js';
import {placeOrder} from '../src/game/cafe.js';
import {work} from '../tools/qa/cafe-career.mjs';

test('새 영업을 끝내면 마감 전 실적만 한 번 정산하고 푸딩을 다음 날에도 판매한다',()=>{
 const s=createGame({seed:613});
 dispatch(s,{type:'story.seen',id:'prologue'});
 assert.equal(menuUnlocked(s,'moon_pudding'),false);
 work(s);
 const g=s.lastSettlement.growth;
 assert.ok(g.delivered>YEONI_GROWTH.shiftCap);
 assert.equal(g.earned,24);assert.equal(g.level,2);
 assert.deepEqual(g.unlocked,['moon_pudding']);
 assert.match(settlementScreen(s),/달빛 푸딩/);
 const copy=deserialize(serialize(s)).state;
 assert.equal(menuUnlocked(copy,'moon_pudding'),true);
 assert.ok(!dispatch(copy,{type:'settlement.close'}).ok);
 assert.equal(yeoniProgress(copy).xp,24);
});
test('마감 자동 정산, 방치 및 중복 결산으로 연이 경험치를 얻지 못한다',()=>{
 const s=quietShift();
 const {vid}=seat(s,{kind:'regular'});
 assert.ok(placeOrder(s,s.visits[vid],'americano'));
 s.shift.elapsedMs=s.shift.durationMs-1;tick(s,1);
 assert.ok(s.lastSettlement.servedCount>0);
 assert.equal(s.lastSettlement.growth.earned,0);
 assert.equal(s.yeoniGrowth.xp,0);
 tick(s,600000);assert.equal(s.yeoniGrowth.xp,0);
});
test('서빙 1건의 성장 정산은 저장 후 중복되지 않는다',()=>{
 const s=quietShift();s.shift.servedCount=1;
 tick(s,600000);
 const copy=deserialize(serialize(s)).state;
 assert.equal(copy.yeoniGrowth.xp,1);
 dispatch(copy,{type:'settlement.close'});
 assert.equal(copy.yeoniGrowth.xp,1);
});
test('지명 차는 안내한 단계부터 생존 2분에 한 잔분을 얻고 깊은 구간은 기존 수량을 유지한다',()=>{
 const state=createGame();
 const teas=Object.values(MENUS).filter(m=>m.nominationOnly);
 assert.deepEqual(teas.map(m=>m.huntStage),[8,12,16,20,24,30]);
 for(const m of teas){
  const id=Object.keys(m.ingredients).find(i=>INGREDIENTS[i].huntOnly);
  const pick=(depth,elapsedMs)=>survivalReward({depth,elapsedMs}).items[id];
  assert.ok(menuRequirement(state,m.id).includes(m.huntStage+'단계'));
  assert.equal(pick(m.huntStage-1,360000),undefined);
  assert.equal(pick(m.huntStage,119999),undefined);
  assert.equal(pick(m.huntStage,120000),m.ingredients[id]);
  assert.equal(pick(m.huntStage,600000),m.ingredients[id]);
  assert.equal(pick(m.bulkStage,600000),5);
 }
});
test('특별 메뉴는 주방에서 직접 완성해야 등록되고 비밀 조합은 레벨부터 단서를 보인다',()=>{
 const s=createGame(),m=MENUS.yeoni_moon_latte,book=()=>sheetHtml(s,{sheet:{kind:'kitchen'}});
 assert.doesNotMatch(book(),/combo-clue/);
 s.yeoniGrowth.xp=yeoniThreshold(3);
 assert.match(book(),/combo-clue/);assert.match(signatureAction(s,m),/gift.prepare/);
 assert.ok(dispatch(s,{type:'gift.cook',menuId:m.id,requestId:'first',timing:50}).ok);
 tick(s,5000);
 assert.match(signatureAction(s,m),/yeoni.register/);
 assert.equal(menuUnlocked(s,m.id),false);
 assert.ok(dispatch(s,{type:'yeoni.menu.register',menuId:m.id}).ok);
 assert.ok(menuUnlocked(s,m.id));
});
