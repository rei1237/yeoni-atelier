import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {pantryTopUp,orderDelivery,deliveryQuote} from '../src/game/delivery.js';

test('모카의 기본 재료 보충은 이미 담은 수량과 특별 재료를 지키고 확정 전에는 잔액을 바꾸지 않는다',()=>{
 const s=createGame(),before=s.gold;
 const cart={bean:23,night_dew:2};
 const filled=pantryTopUp(s,cart);
 assert.equal(filled.bean,23);
 assert.equal(filled.night_dew,2);
 assert.ok((filled.flour||0)+s.stock.flour>=15);
 assert.deepEqual(pantryTopUp(s,filled),filled);
 assert.equal(s.gold,before);
 const price=deliveryQuote(s,filled);
 assert.equal(price.ok,true);
 if(before<price.cost){
   assert.equal(orderDelivery(s,filled,'too-much').ok,false);
   assert.equal(s.gold,before);
 }
});

import {quietShift,seat} from './helpers.mjs';
import {placeOrder} from '../src/game/cafe.js';
import {availableOrder,craftingSheet,newCraft} from '../src/ui/crafting.js';
import {tableCookingOrders} from '../src/game/table-cooking.js';
import {dispatch} from '../src/game/engine.js';

test('조리가 막힌 묶음은 한 메뉴만 먼저 주문하고 나머지는 그대로 남긴다',()=>{
 const s=quietShift(),g=seat(s,{kind:'regular'});
 for(const id of ['americano','fortune_latte'])placeOrder(s,s.visits[g.vid],id);
 const list=tableCookingOrders(s,g.tableNo);
 const c={...newCraft(list[0].menuId,list[0].id),tableNo:g.tableNo,batchMenus:list.map(o=>o.menuId),blocked:'대기열이 가득 찼어요.'};
 assert.match(craftingSheet(s,{craft:c}),/하나 먼저 만들기/);
 const o=availableOrder(s,c);
 const bean=s.stock.bean;
 assert.ok(dispatch(s,{type:'order.quick',orderId:o.id,timing:50}).ok);
 assert.equal(s.stock.bean,bean-1);
 assert.equal(tableCookingOrders(s,g.tableNo).length,1);
});
