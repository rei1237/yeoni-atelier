// 외전 전용. 대화 완료 횟수의 스냅숏만 출전할 때 사용한다.
import {dist,pos,allies} from './board.js';
export const pairs=['neo.yeoni','luna.yeoni','neo.yun','luna.neo','luna.yun','yeoni.yun'];
export const bondKey='yeoni-atelier.dev-lab.bonds.v1';
export function ranks(data){
 return Object.fromEntries(pairs.filter(k=>[1,2,3,4,5].includes(data?.[k])).map(k=>[k,data[k]]));
}
export function support(s,u,p=pos(u)){
 if(u.enemy)return 0;
 return Math.max(0,...allies(s).filter(w=>w.id!==u.id&&dist(pos(w),p)===1).map(w=>s.bonds?.[[w.id,u.id].sort().join('.')]||0));
}
