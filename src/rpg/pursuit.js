import {allies,at,pos,dist,reachable,reach,neighbors,tile,travelCost} from './board.js';
import {canCollect,collectionTarget,strikeOrder} from './collection.js';

// 지형만 재사용한다. 점유 칸과 남은 이동력, 공격 우선순위는 적마다 다시 확인한다.
let terrainKey,fields=new Map();
export function pursuitMap(s){
 const key=JSON.stringify([s.field,s.width,s.height,s.round,s.clear,s.bridge,s.gate,s.boardChanges,s.board]);
 if(terrainKey!==key){fields.clear();terrainKey=key}
 return fields;
}
function distanceTo(s,u,goal,site,cache,blocked){
 const key=[goal,site,u.move,u.range,s.prep.traits===1&&u.raid==='bat'].join('/');
 if(cache?.has(key))return cache.get(key);
 // 거점 또는 실제로 공격할 수 있는 칸부터 역방향 탐색. 강 너머나 수풀에서 멈춰 서지 않는다.
 const costs={},queue=[];
 for(const p in s.board){
  if(blocked?.has(p)||!Number.isFinite(travelCost(s,p,u)))continue;
  const d=dist(p,goal);
  if(site?p!==goal:!d||d>reach(s,u,p)||d>1&&tile(s,goal)==='f')continue;
  costs[p]=0;queue.push(p);
 }
 for(let head=0;head<queue.length;head++){
  const p=queue[head],step=travelCost(s,p,u);
  if(step>u.move)continue;
  const next=costs[p]+step;
  for(const q of neighbors(p)){
   if(next>=(costs[q]??Infinity)||!Number.isFinite(travelCost(s,q,u)))continue;
   costs[q]=next;queue.push(q);
  }
 }
 if(cache?.size>=64)cache.clear();
 cache?.set(key,costs);
 return costs;
}

const order=(a,b)=>a.cost-b.cost||a.p.localeCompare(b.p);
export function pursue(s,u,cache){
 const party=allies(s),from=pos(u);
 if(!party.length)return {goal:null,path:[],cells:[],reason:''};
 const options=u.bound||!u.move?[{p:from,path:[],cost:0}]:Object.values(reachable(s,u).stops);
 const score=v=>dist(pos(v),from)+(u.role==='flank'?v.hp/v.maxHp*7:0);
 party.sort((a,b)=>score(a)-score(b)||a.id.localeCompare(b.id));
 const target=collectionTarget(s,u,party,options),aim=pos(target);
 const hit=options.filter(o=>canCollect(s,u,o.p,target)).sort((a,b)=>strikeOrder(u,aim,a,b)||order(a,b))[0];
 if(hit)return {goal:aim,path:hit.path,cells:[aim],reason:target.name+' 조준'};
 const post=s.operation?.kind==='defend'&&u.role==='rush'&&s.operation.site;
 const site=!!post&&(from===post||!at(s,post)?.enemy);
 const goal=site?post:aim;
 if(options.length>1){
  const rank=d=>options.sort((a,b)=>(d[a.p]??Infinity)-(d[b.p]??Infinity)||order(a,b));
  rank(distanceTo(s,u,goal,site,cache));
  if(!site&&options[0].p===from){
   // 앞줄이 공격 자리를 차지했으면 빈 측면으로 돌아간다. 점유 정보는 캐시하지 않는다.
   const occupied=new Set(Object.values(s.units).filter(v=>v.hp&&v!==u).map(pos));
   rank(distanceTo(s,u,goal,site,null,occupied));
  }
 }
 return {goal,path:options[0].path,cells:[],reason:site?'가게 점령 · '+post:target.name+' 추격'};
}
