import {pos} from './board.js';
import {meals} from '../data/field-meals.js';
export function canEat(u,item){
 return !!(item&&u?.hp&&!u.enemy&&(!item.move||!u.acted)&&
  (item.move||item.shield||item.hp&&u.hp<u.maxHp));
}
export function provision(s,c,events){
 if(c.type==='pack'){
  if(s.commandLog.length||!s.recipes.includes(c.crop))return false;
  s.packed=c.crop;events.push({kind:'pack',crop:c.crop});return true;
 }
 const u=s.units[c.id],base=meals[s.packed];
 const item=base&&{...base};
 for(const k of ['hp','shield'])if(item?.[k])item[k]=Math.round(item[k]*(1+(s.foodBonus||0)/100));
 if(s.ate||!canEat(u,item))return false;
 s.ate=true;
 events.push({kind:'meal',id:u.id,crop:s.packed});
 if(item.move){u.extraMove=(u.extraMove||0)+item.move;u.move+=item.move}
 if(item.hp){
  const amount=Math.min(item.hp,u.maxHp-u.hp);
  u.hp+=amount;
  if(amount)events.push({kind:'heal',id:u.id,target:u.id,p:pos(u),amount});
 }
 if(item.shield){
  u.shield+=item.shield;
  events.push({kind:'shield',id:u.id,target:u.id,p:pos(u),amount:item.shield});
 }
 return true;
}
