// 새 일반 카페의 주문·거래·결산과 의뢰를 엔진 명령으로 이어 간다. 화면 조작과 별도인 자동 시계 회귀 검사다.
import {createGame} from '../../src/game/state.js';
import {dispatch,tick} from '../../src/game/engine.js';
import {pendingStory} from '../../src/game/calendar.js';
import {serialize,deserialize} from '../../src/core/save.js';
import {PIECES,MAPS,DIRECTIONS,CLOCK,upgradeCost} from '../../src/data/tactics.js';
import {covers,canDeploy} from '../../src/game/tactics.js';
import {cafeTasks} from '../../src/ui/table-ui.js';
import {openDemands} from '../../src/game/counter-demand.js';
import {writeFileSync,readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

function checked(s,type,args={}){
 const r=dispatch(s,{type,...args});
 assert.ok(r.ok,type+' '+r.reason);
 return r;
}
export function story(s){
 for(let i=0;i<40&&pendingStory(s);i++)checked(s,'story.seen',{id:pendingStory(s)});
}
export function work(s){
 const before=s.gold;
 story(s);
 checked(s,'shift.start');
 let spent=0,actions=0;
 for(let ms=0;ms<600000&&s.mode==='shift';ms+=1000){
  if(ms%3000===0){
   for(const [ingredientId,n] of Object.entries(s.stock)){
    if(n>=2||!['bean','milk','tea','flour','egg','sugar'].includes(ingredientId))continue;
    const r=dispatch(s,{type:'shop.buy',ingredientId,qty:6});
    if(r.ok)spent+=r.cost;
   }
   const guest=openDemands(s)[0];
   if(guest)dispatch(s,{type:'counter.respond',visitId:guest.id});
   for(const {action:type,args} of cafeTasks(s)){
    const r=dispatch(s,{type,...args,itemId:args.item,orderId:args.id,tableNo:args.no,timing:[37,22,56,66,82][actions%5]});
    if(r.ok){actions++;break}
   }
  }
  tick(s,1000);
 }
 assert.equal(s.mode,'settlement');assert.equal(s.shift.elapsedMs,600000);
 const {servedCount,sales,result,day,referrals}=s.lastSettlement;
 checked(s,'settlement.close');story(s);
 return {day,before,sales,spent,result,servedCount,gold:s.gold,referrals};
}
export function runBattle(s,level,map,rank,order,commands=true){
 assert.equal(s.meta.devData,false);assert.ok(!s.auto);
 const before=s.gold;
 const sessionId=checked(s,'session.open',{kind:'defense'}).id;
 const send=(op,args={})=>dispatch(s,{type:'tactics.'+op,sessionId,runId:s.activity.battle?.runId,...args});
 assert.ok(send('prepare',{level,map}).ok);
 const b=s.activity.battle,route=MAPS[map].routes.flat(),moves=[];
 assert.equal(b.practice,false);
 for(let i=0;i<rank;i++)for(const id of ['neo','luna']){
  if(s.gold>=upgradeCost(i)+600&&(b.training[id]?.rank||0)===i){
   assert.ok(send('upgrade',{id,rank:i+1}).ok);
   if(id==='neo')assert.ok(send('specialize',{id,branch:1}).ok);
  }
 }
 const cost=before-s.gold;
 let slot=0;
  function deploy(){
    if(slot>=order.length){
      const fallen=order.findIndex(id=>PIECES[id].actor&&!b.units.some(u=>u.id===id));
      if(fallen>=0)slot=fallen;
      else return;
    }
    while(slot<order.length&&PIECES[order[slot]].actor&&b.units.some(u=>u.id===order[slot]))slot++;
    if(slot>=order.length)return;
    const id=order[slot],spec=PIECES[id],candidates=[];
    for(let x=0;x<7;x++)for(let y=0;y<6;y++){
      if(!canDeploy(b,id,x,y).ok)continue;
      for(const dir of Object.keys(DIRECTIONS)){
        const p={x,y};
        let score=0;
        for(const [n,c] of route.entries())if(covers(p,c,spec.range,dir,!spec.actor))score+=1+.04*n;
        if(spec.block)score+=route.reduce((r,v,n)=>v.x===x&&v.y===y?r+n/route.length:r,0);
        if(spec.heal&&b.units.some(u=>u.block&&covers(p,u,spec.range,dir)))score+=6;
        candidates.push({score,x,y,dir});
      }
    }
    candidates.sort((a,c)=>c.score-a.score);
    if(candidates.length&&send('place',{id,...candidates[0]}).ok){slot++;moves.push([b.turn,id,candidates[0].x,candidates[0].y,candidates[0].dir]);if(spec.actor)send('auto',{uid:b.units.at(-1).uid,on:true});}
  }

 deploy();deploy();send('launch');
 while(b.phase==='fighting'&&b.turn<2600){
  if(commands&&b.orderWave!==b.wave){
   if(b.wave===1&&b.dp<=CLOCK.maxDp-5)send('order',{order:'supply'});
   else if(b.wave>1&&b.enemies.length>=3)send('order',{order:'bell'});
  }
  if(b.turn%10===0)deploy();
  send('tick',{ms:100});
 }
 assert.equal(b.phase,'result');
 const reward=b.receipt.gold;
 assert.equal(before-cost+reward,s.gold);
 const out={day:s.day,level,map,won:b.won,gate:b.gate,before,cost,reward,gold:s.gold,rank:b.training.neo?.rank||0,seconds:b.turn/10,moves};
 checked(s,'session.close',{sessionId});
 return out;
}
const orders=[
 ['neo','barrier','luna','lantern','lantern','barrier'],
 ['neo','luna','barrier','bell','lantern','barrier','lantern','lantern'],
 ['neo','barrier','luna','bell','lantern','lantern','lantern','barrier','lantern','barrier','lantern']
];
export function campaign(seed,style=0,loaded,limit=20){
 let s=loaded||createGame({seed});const log=[];
 if(!loaded){checked(s,'story.seen',{id:'prologue'});log.push(work(s))}
 else {if(s.mode==='settlement')checked(s,'settlement.close');story(s)}
 for(let level=1;level<=limit;level++){
  let won=false;
  for(let attempt=0;attempt<3&&!won;attempt++){
   const b=runBattle(s,level,level<=5?'cafe':level<=11?'forest':'garden',Math.min(4,1+Math.floor(level/5)),orders[style]);
   log.push(b);won=b.won;
   s=deserialize(serialize(s)).state;
   if(s.paused)checked(s,'resume');
  }
  if(!won)break;
  if(level%5===0&&level<limit)log.push(work(s));
 }
 return {s,log};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const res=[];
 for(let i=0;i<Number(process.argv[3]||1);i++)for(let style=0;style<orders.length;style++){
  const seed=613*(i+1);
  const {s,log}=campaign(seed,style,process.argv[4]?deserialize(readFileSync(process.argv[4],'utf8')).state:null);
  console.log(seed,style,s.defenseProgress.highest,s.gold,log.map(r=>r.level?r.gate:'영업'+r.gold).join(' '));
  res.push({seed,style,highest:s.defenseProgress.highest,log});
 }
 if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(res,null,1));
}
