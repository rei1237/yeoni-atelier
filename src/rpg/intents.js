import {allies,at,pos,dist,reachable,reach,neighbors,damage,xy} from './board.js';

export function plan(s){
 s.intents=[];
 for(const id of Object.keys(s.units).filter(id=>s.units[id].enemy)){
  const u=s.units[id];
  if(!u.hp)continue;
  if(id==='eclipse'){
   const enrage=u.hp<=19;
   const shape=s.round%2?'cross':'hunt';
   const cells=shape==='cross'?Object.keys(s.board).filter(p=>{
    const d=dist(pos(u),p);
    return d>0&&d<=3&&(p[0]===pos(u)[0]||p[1]===pos(u)[1]);
   }):allies(s).map(pos);
   if(enrage)cells.push(...neighbors(pos(u)));
   s.intents.push({id,path:[],cells:[...new Set(cells)],reason:(shape==='cross'?'십자 파동':'동료가 있던 칸 추적')+(enrage?' · 인접 칸 추가':'')});
   continue;
  }
  if(id==='bell'){
   if(s.round%2)s.intents.push({id,path:[],cells:neighbors(pos(u)),reason:'홀수 라운드 울림'});
   continue;
  }
  const carrier=s.objective.holder;
  const target=allies(s).sort((a,b)=>Number(b.id===carrier)-Number(a.id===carrier)||
    dist(pos(u),pos(a))-dist(pos(u),pos(b))||a.id.localeCompare(b.id))[0];
  const goal=pos(target), options=Object.values(reachable(s,u).stops);
  const can=({p})=>dist(p,goal)<=reach(s,u,p);
  const order=(a,b)=>a.cost-b.cost||a.p[1]-b.p[1]||a.p.charCodeAt(0)-b.p.charCodeAt(0);
  const attack=options.filter(can).sort(order)[0];
  const best=attack||options.sort((a,b)=>dist(a.p,goal)-dist(b.p,goal)||order(a,b))[0];
  s.intents.push({id,path:best.path,cells:attack?[goal]:[],goal,reason:(carrier?'운반자 ':'가장 가까운 ')+target.name+(attack?' 조준':' 추적')});
 }
 refresh(s);
}
// 예고한 칸과 경로는 고정하고 장애물과 방어 효과만 다시 계산한다.
export function refresh(s){
 if(s.round===s.limit){s.intents=[];return}
 s.intents=s.intents.filter(i=>s.units[i.id].hp>0);
 const shadow={...s,units:structuredClone(s.units)};
 for(const intent of s.intents){
  const u=shadow.units[intent.id];
  let n=0;
  if(!u.bound)for(const [j,p] of intent.path.entries()){
   const occupant=at(shadow,p);
   if(occupant&&!occupant.enemy)break;
   if(!occupant)n=j+1;
  }
  intent.route=intent.path.slice(0,n);
  if(n)Object.assign(u,xy(intent.route.at(-1)));
  intent.hits=intent.cells.filter(p=>dist(pos(u),p)<=reach(shadow,u)).map(p=>{
   const v=at(shadow,p);
   const amount=v&&!v.enemy?damage(shadow,u,v):null;
   return {p,amount,attack:u.atk};
  });
 }
}
