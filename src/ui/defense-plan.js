import {DIRECTIONS,MAPS,stats} from '../data/tactics.js';
import {canDeploy,covers} from '../game/tactics.js';

// 판정과 같은 사거리와 방향을 쓴다. 두 길이 만나는 칸은 양쪽 적을 모두 노릴 수 있다.
export function routeCounts(map,origin,range,dir){
 return MAPS[map].routes.map(path=>path.reduce((count,p)=>count+Number(covers(origin,p,range,dir)),0));
}

// 고지 배치 전용 도움말. 실제 배치와 DP 소비는 플레이어가 확정할 때까지 보류한다.
export function scoutHighGround(b,id){
 const unit=stats(id,b.training[id]);
 if(!unit.actor||unit.tile!=='high'||b.phase!=='ready')return null;
 const map=MAPS[b.map],first=b.schedule[0].lane;
 const cover=b.units.filter(u=>u.stats.power&&u.stats.range);
 const lanes=map.routes.map(path=>path.map(p=>({
  p,open:!cover.some(u=>covers(u,p,u.stats.range,u.dir,!u.stats.actor))
 })));
 let best=null;
 for(const tile of map.high){
  if(!canDeploy(b,id,tile.x,tile.y).ok)continue;
  for(const dir of Object.keys(DIRECTIONS)){
   const reach=target=>covers(tile,target,unit.range,dir);
   // 빈 구간부터 보강하고, 두 길을 고루 지킬 자리와 부상자를 돌볼 자리를 우선한다.
   const scores=lanes.map(row=>row.reduce((sum,{p,open})=>sum+(reach(p)?open?2:1:0),0));
   const heal=unit.heal?b.units.filter(reach).length*4:0;
   const score=scores.reduce((s,n)=>s+n,0)+Math.min(...scores)+scores[first]/4+heal;
   if(!best||score>best.score)best={tile,dir,score};
  }
 }
 return best;
}

// 철수하거나 쓰러진 동료도 배치 횟수에 남아 있다. 지급·저장 처리는 하지 않는다.
export function duoDefense(b){
 const used=Object.values(b.costUses).reduce((sum,n)=>sum+n,0);
 return b.phase==='result'&&b.won&&!b.metrics.leaks&&used===2&&b.costUses.neo===1&&b.costUses.luna===1;
}

// 첫 지도에선 두 사람으로도 도전할 수 있다. 이후에는 실제로 돌파한 길과 지휘 사용을 기준으로 잡는다.
export function nextDefenseGoal(b){
 if(!b.won||b.phase!=='result')return '';
 if(duoDefense(b))return '✦ 별과 달의 파수꾼　영냥이와 루나 둘이서 한 명도 놓치지 않았어요.';
 const leaks=b.metrics.leaks;
 if(leaks)return leaks===1?'다음 도전 · 마지막 한 명까지 막아 보세요.':'다음 도전 · 돌파를 '+(leaks-1)+'명 이하로 줄여 보세요.';
 if(b.level<=5)return '다음 도전 · 영냥이와 루나만 한 번씩 배치해 돌파 없이 이겨 보세요.';
 return b.orderWave?'다음 도전 · 종과 보급을 아끼고 돌파 없이 이겨 보세요.':'✦ 고요한 배달길　종과 보급 없이 한 명도 놓치지 않았어요.';
}
