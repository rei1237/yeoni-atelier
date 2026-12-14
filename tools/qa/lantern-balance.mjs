import {simulate} from './tactics-balance.mjs';
const results=[];
for(const level of [12,16,20]){
 for(const order of ['none','bell','supply','mixed']){
  let wins=0,hp=0;
  for(let seed=1;seed<=25;seed++){
   const {won,gate}=simulate(seed*613,level,'garden','skills',true,0,order);
   wins+=won;hp+=gate;
  }
  results.push({level,order,wins,tries:25,gate:hp/25});
 }
}
console.log(JSON.stringify(results,null,2));
