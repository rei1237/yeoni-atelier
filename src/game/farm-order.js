// 계절 납품은 순마다 바뀌며 재료와 보상을 명시한다. 모두 게임 오리지널 임시 수치.
import { CROPS, orderCrop } from '../data/farm.js';
import {farmCheck} from './farm.js';
export function farmOrder(state){
 const key = `farm-order:${state.day}`, receipt = state.ledger.rewards[key];
 const delivered = receipt && Object.keys(CROPS).find(id => CROPS[id].ingredient === receipt.ingredient);
 const id = delivered || orderCrop(state), crop = CROPS[id];
 return { id, crop, qty: receipt?.qty ?? 3, gold: receipt?.gold ?? 250 + crop.level * 100, key, claimed: !!receipt };
}
export function deliverFarmOrder(state){const c=farmCheck(state);if(!c.ok)return c;const order=farmOrder(state);if(order.claimed)return {ok:false,reason:'이번 순 납품을 이미 마쳤어요'};if((state.stock[order.crop.ingredient]||0)<order.qty)return {ok:false,reason:'납품할 재료가 부족해요'};state.stock[order.crop.ingredient]-=order.qty;state.gold+=order.gold;state.ledger.rewards[order.key]={ingredient:order.crop.ingredient,qty:order.qty,gold:order.gold};return {ok:true,...order};}
