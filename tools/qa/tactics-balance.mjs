// 개발 전투실의 실제 엔진 명령만 사용한다. 각 전략은 같은 seed·레벨·성장으로 비교한다.
import {createGame} from '../../src/game/state.js';
import {tacticsCommand,canDeploy,covers} from '../../src/game/tactics.js';
import {PIECES,MAPS,DIRECTIONS,CLOCK,terrain} from '../../src/data/tactics.js';
const policies={
  attack:['neo','luna','lantern','lantern','bell','barrier'],
  front:['seohanbi','barrier','neo','lantern','luna','barrier'],
  support:['barrier','yeoni','neo','lantern','luna','barrier'],
  ensemble:['yun','museong','moka','neo','lantern','barrier'],
  skills:['neo','seohanbi','yeoni','luna','lantern','barrier']
};
export function simulate(seed,level,map,policy,practice=true,rank=0,directive='none'){
  const state=createGame({dev:practice,seed});
  state.activity={kind:'defense',id:'qa'};
  state.defenseProgress={highest:level-1,training:Object.fromEntries(['neo','seohanbi','yeoni','luna','yun','museong','moka'].map(id=>[id,{rank,branch:id==='neo'?1:0}]))};
  const send=(op,args={})=>tacticsCommand(state,{type:'tactics.'+op,sessionId:'qa',runId:state.activity.battle?.runId,...args});
  send('prepare',{map,level,practice});const b=state.activity.battle,route=MAPS[map].routes.flat();
  const order=practice?policies[policy]:['neo','barrier','luna','lantern','lantern','barrier'];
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
    if(candidates.length&&send('place',{id,...candidates[0]}).ok)slot++;
  }
  for(let i=0;i<3;i++)deploy();
  send('launch');
  while(b.phase==='fighting'&&b.turn<3600){
    if(directive!=='none'&&b.orderWave!==b.wave){
      const order=directive==='mixed'?(b.wave===1?'supply':'bell'):directive;
      if(order==='supply'?b.dp<=CLOCK.maxDp-5:b.enemies.length>=3)send('order',{order});
    }
    if(b.turn%10===0)deploy();
    if(['skills','ensemble'].includes(policy)&&b.enemies.length>=2)for(const u of b.units)if(u.stats.skill&&b.turn>=u.skillAt)send('skill',{uid:u.uid});
    send('tick',{ms:CLOCK.step});
  }
  const r=b.receipt||{};
  return {won:Number(b.won),gate:b.gate,seconds:b.turn/10,dp:b.dp,gold:r.gold||0,...b.metrics};
}
if(process.argv[1] && import.meta.url===(await import('node:url')).pathToFileURL(process.argv[1]).href){
  const output=[];
  for(const [level,map] of [[1,'cafe'],[6,'forest'],[12,'garden'],[20,'garden']])for(const policy of Object.keys(policies)){
    const totals={};const runs=25;
    for(let seed=1;seed<=runs;seed++)for(const [k,v] of Object.entries(simulate(seed*613,level,map,policy)))totals[k]=(totals[k]||0)+v;
    output.push({level,map,policy,runs,...Object.fromEntries(Object.entries(totals).map(([k,v])=>[k,+(v/runs).toFixed(2)]))});
  }
  const levelSweep=Array.from({length:20},(_,index)=>{
    const level=index+1,map=level<6?'cafe':level<12?'forest':'garden';
    const {won,seconds,gate}=simulate(613,level,map,'skills',true,4);
    return {level,map,won,seconds,gate};
  });
  console.log(JSON.stringify({levelSweep,firstRun:simulate(613,1,'cafe','attack',false),trainedFinal:simulate(613,20,'garden','skills',true,4),strategies:output},null,2));
}
