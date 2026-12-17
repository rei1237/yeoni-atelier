import {INGREDIENTS,MENUS} from '../data/menus.js';
// TEMP · 첫 수확 구간에는 한 잔분, 기존 본 수확 구간에는 생존 시간에 따른 수량을 준다.
const rare=Object.values(MENUS).filter(m=>m.nominationOnly).map(m=>{
 const id=Object.keys(m.ingredients).find(k=>INGREDIENTS[k].huntOnly);
 return {id,first:m.huntStage,bulk:m.bulkStage,portion:m.ingredients[id]};
});
// 무한 생존: 필드 수집과 생존 보너스를 따로 보여 주고 정산 원장으로 한 번만 지급한다.
export function survivalReward(hunt) {
  const seconds = Math.max(0, Math.floor((hunt.elapsedMs || 0) / 1000));
  const depth = Math.max(1, hunt.depth || 1);
  const moonstone = Math.floor(seconds / 30) * (4 + depth);
  const harvests = Math.floor(seconds / 60);
  const ingredients = ['tea','milk','flour','bean','sugar','night_dew'];
  const items = {};
  for(let i=0;i<ingredients.length;i++) {
    const n = Math.floor((harvests + ingredients.length - 1 - i) / ingredients.length) * 2;
    if(n) items[ingredients[i]] = n;
  }
  for(const {id,first,bulk,portion} of rare){
    if(depth>=first&&seconds>=120)items[id]=depth>=bulk?Math.max(portion,Math.floor(seconds/120)):portion;
  }
  return { moonstone, items };
}
