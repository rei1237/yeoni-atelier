import {CROPS} from './farm.js';
// 전투 훈련용 TEMP. 수확으로 조리법을 열고, 출전할 때 한 개를 챙긴다.
export const meals={
 wheat:{name:'달빛 식빵',hp:5},tea:{name:'별빛 냉차',move:1},beet:{name:'사탕 방패',shield:4},
 berry:{name:'딸기 샌드',hp:3,shield:2},rice:{name:'초승달 주먹밥',hp:2,move:1},
 coffee:{name:'밤샘 커피',shield:2,move:1},pumpkin:{name:'호박 수프',hp:6},dew:{name:'이슬 라테',hp:3,shield:3}
};
export function portion(id,bonus=0){
 const item={...meals[id]};
 for(const k of ['hp','shield'])if(item[k])item[k]=Math.round(item[k]*(1+bonus/100));
 return item;
}
export function effect(id,bonus=0){
 const {hp,shield,move}=portion(id,bonus);
 return [hp&&'HP +'+hp,shield&&'보호막 +'+shield,move&&'이동 +'+move].filter(Boolean).join(' · ');
}
export function recipes(state){
 if(!state?.meta?.devData)return [];
 const ingredients=new Set(Object.entries(state.ledger?.rewards||{}).filter(([k,v])=>k.startsWith('farm:crop-')&&v?.qty>0).map(([,v])=>v.ingredient));
 return Object.keys(meals).filter(id=>ingredients.has(CROPS[id].ingredient));
}
