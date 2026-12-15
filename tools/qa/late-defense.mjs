// 같은 지도, 편성, 배치 규칙, 25개 시드로 후반의 난도 변화를 비교한다.
import {simulate} from './tactics-balance.mjs';
import {writeFileSync} from 'node:fs';
const rows=[];
for(const level of [12,14,15,16,17,18,19,20]){
 for(const policy of ['skills','ensemble']){
  for(const rank of [0,2,4]){
   const wins=[];
   for(const order of ['none','mixed']){
    const samples=Array.from({length:25},(_,i)=>simulate(613*(i+1),level,'garden',policy,true,rank,order));
    wins.push(samples.reduce((n,b)=>n+b.won,0));
   }
   rows.push({level,policy,rank,none:wins[0],mixed:wins[1],runs:25});
  }
 }
}
for(const policy of ['skills','ensemble']){
 console.log(policy,'승리 수 / 25 (지휘 없음, 첫 보급 후 종)');
 for(const l of new Set(rows.map(r=>r.level)))console.log(l,...rows.filter(r=>r.level===l&&r.policy===policy).map(r=>r.none+'/'+r.mixed));
}
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(rows,null,2)+'\n');
