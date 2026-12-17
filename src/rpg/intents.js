import {allies,at,pos,dist,reachable,reach,neighbors,damage,xy,cost,tile,travelCost} from './board.js';

// 4방향 가중 거리. 강을 건너는 우회 경로도 추적하고 같은 칸은 먼저 온 적에게 양보한다.
function distances(s,goal,u){
 const costs={[goal]:0},queue=[goal];
 while(queue.length){
  queue.sort((a,b)=>costs[a]-costs[b]);
  const p=queue.shift();
  for(const q of neighbors(p)){
   if(!isFinite(cost(s,q)))continue;
   const d=costs[p]+travelCost(s,p,u);
   if(d<(costs[q]??Infinity)){costs[q]=d;queue.push(q)}
  }
 }
 return costs;
}
export function plan(s){
 s.intents=[];
 // TEMP · 첫 지역과 옛 원정은 그대로 둔다. 수계부터 돌격대가 길목을 막고 산맥부터 수비대도 합류한다.
 const n=s.prep?.pressure===1?s.operation?.n:0;
 const sortie=n>=13?4-s.difficulty-Number(n>=25):4;
 for(const id of Object.keys(s.units).filter(id=>s.units[id].enemy)){
  const u=s.units[id];
  if(!u.hp)continue;
  if(id==='eclipse'){
   const enrage=u.hp<=u.maxHp/2;
   const shape=s.round%2?'cross':'hunt';
   const cells=shape==='cross'?Object.keys(s.board).filter(p=>{
    const d=dist(pos(u),p);
    return d>0&&d<=3&&(p[0]===pos(u)[0]||p[1]===pos(u)[1]);
   }):allies(s).map(pos);
   if(s.field&&shape==='hunt')for(const p of cells.slice())if(s.difficulty===2)cells.push(...neighbors(p));
   if(enrage)cells.push(...neighbors(pos(u)));
   s.intents.push({id,path:[],cells:[...new Set(cells)],reason:(shape==='cross'?'십자 파동':'동료가 있던 칸 추적')+(enrage?' · 인접 칸 추가':'')});
   continue;
  }
  if(id==='bell'){
   const roar=s.prep?.traits===1&&u.raid==='seohanbi_tiger';
   if(s.round%2)s.intents.push({id,path:[],cells:roar?Object.keys(s.board).filter(p=>dist(pos(u),p)>0&&dist(pos(u),p)<=2):neighbors(pos(u)),reason:u.form==='cheongtokki'?'홀수 턴 장부 봉인':u.form==='seohanbi_tiger'?'홀수 턴 포효':'홀수 라운드 울림'});
   continue;
  }
  if(s.field){
   const goalSite=s.operation?.kind==='defend'&&u.role==='rush'?s.operation.site:null;
   if(goalSite&&(!at(s,goalSite)?.enemy||goalSite===pos(u))){
    const reserved=new Set(s.intents.map(i=>i.path.at(-1)));
    const options=Object.values(reachable(s,u).stops).filter(a=>!reserved.has(a.p));
    const d=distances(s,goalSite,u);
    const best=options.sort((a,b)=>d[a.p]-d[b.p]||a.cost-b.cost||a.p.localeCompare(b.p))[0];
    const target=allies(s).sort((a,b)=>dist(pos(a),best?.p||pos(u))-dist(pos(b),best?.p||pos(u)))[0];
    s.intents.push({id,path:best?.path||[],cells:target?[pos(target)]:[],reason:'가게 점령 · '+goalSite});
    continue;
   }
   const party=allies(s);
   const score=v=>dist(pos(v),pos(u))+(u.role==='flank'?v.hp/v.maxHp*7:0);
   const target=party.sort((a,b)=>score(a)-score(b)||a.id.localeCompare(b.id))[0];
   const goal=pos(target);
   if(u.role==='guard'&&s.round<sortie&&dist(goal,pos(u))>6){
    s.intents.push({id,path:[],cells:[],reason:'거점 경계'});continue;
   }
   const reserved=new Set(s.intents.map(i=>i.path.at(-1)).filter(Boolean));
   const options=Object.values(reachable(s,u).stops).filter(a=>!reserved.has(a.p));
   const range=({p})=>dist(p,goal)<=reach(s,u,p)&&damage(s,u,target,p,goal)>0;
   const order=(a,b)=>a.cost-b.cost||a.p.localeCompare(b.p);
   const strike=options.filter(range).sort(order)[0];
   const d=strike?{}:distances(s,goal,u);
   const best=strike||options.sort((a,b)=>d[a.p]-d[b.p]||order(a,b))[0];
   // 난이도별로 넓히는 칸도 아군 차례 전에 고정한다. 이동이 막히면 refresh에서 다시 사거리를 거른다.
   const cover=n>=25?2:n>=13&&u.role==='rush'?1:0;
   const spread=(s.prep.pace===1?s.difficulty:0)+cover;
   const end=best?.p||pos(u);
   const cells=spread?Object.keys(s.board).filter(p=>p!==end&&Number.isFinite(cost(s,p))&&
    dist(p,end)<=reach(s,u,end)&&dist(p,goal)<=spread&&!(tile(s,p)==='f'&&dist(p,end)>=2)):strike?[goal]:[];
   // 인접 공격의 양옆은 목표에서 두 걸음이다. 정면과 수직인 두 칸만 더한다.
   if(s.prep.pincer===1&&s.operation.n>=13&&u.role==='flank'&&strike&&dist(end,goal)===1){
    for(const p of neighbors(end)){
     if((p[0]===end[0])!==(goal[0]===end[0])&&Number.isFinite(cost(s,p))&&!cells.includes(p))cells.push(p);
    }
   }
   s.intents.push({id,path:best?.path||[],cells,goal,reason:(u.role==='flank'?'측면 · ':u.role==='guard'?'수비 · ':'')+target.name+((spread&&cells.length||cells.length>1)?' 길목 차단':strike?' 조준':' 추적')});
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
