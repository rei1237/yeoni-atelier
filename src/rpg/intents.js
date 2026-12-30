import {allies,at,pos,dist,reachable,reach,neighbors,damage,xy,coord,cost,tile,travelCost} from './board.js';
import {canCollect,collectionTarget,strikeOrder} from './collection.js';
import {pursue,pursuitMap} from './pursuit.js';
import {phaseInfo} from './oath-phases.js';
import {counter,strike} from './counter.js';
import {outcome} from './operation.js';
export {strike};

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
// 추적 칸은 예고 시점에 고정한다. 경계를 넘어 새 공격이 시작되기 전까지 회피한 동료를 다시 쫓지 않는다.
function phaseIntent(s,u,phase){
 const {number,range,rule,name}=phase,from=pos(u);
 const intent={id:u.id,path:[],phase:number,reason:name+' · '+rule};
 let marked=[];
 if(!u.commander&&number===2&&s.field!=='river'){
  marked=allies(s);
  if(s.field==='hunt'){
   marked.sort((a,b)=>dist(from,pos(b))-dist(from,pos(a)));
   marked=marked.slice(0,1);
   intent.mark=marked[0]?.id;
  }
 }
 const cells=Object.keys(s.board).filter(p=>{
  const d=dist(from,p);
  if(!d||d>range||d>=2&&tile(s,p)==='f')return false;
  if(u.commander)return true;
  const {x,y}=xy(p),cross=x===u.x||y===u.y;
  if(s.field==='river')return number===1|| (number===2?d>=2:cross);
  if(number===2)return marked.some(v=>dist(pos(v),p)<=1);
  if(s.field==='hunt')return number===1||d!==2;
  if(number===1)return cross;
  return d===1||(s.round%2?cross&&d<=3:Math.abs(x-u.x)===Math.abs(y-u.y));
 });
 return {...intent,cells};
}

export function plan(s){
 s.intents=[];
 // TEMP · 첫 지역과 옛 원정은 그대로 둔다. 수계부터 돌격대가 길목을 막고 산맥부터 수비대도 합류한다.
 const n=s.prep?.pressure===1?s.operation?.n:0;
 const sortie=n>=13?4-s.difficulty-Number(n>=25):4;
 for(const id of Object.keys(s.units).filter(id=>s.units[id].enemy)){
  const u=s.units[id];
  if(!u.hp)continue;
  const phase=phaseInfo(s,u);
  if(phase?.range){
   s.intents.push(phaseIntent(s,u,phase));
   continue;
  }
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
  if(s.prep?.pursuit===1){
   // 순서만 고정한다. 이동과 표적은 앞선 적의 행동을 반영한 refresh에서 정한다.
   s.intents.push({id,path:[],cells:[]});
   continue;
  }
  if(s.field){
   const collect=s.prep.collection===1;
   const goalSite=s.operation?.kind==='defend'&&u.role==='rush'?s.operation.site:null;
   if(goalSite&&(!at(s,goalSite)?.enemy||goalSite===pos(u))){
    const reserved=new Set(s.intents.map(i=>i.path.at(-1)));
    const options=Object.values(reachable(s,u).stops).filter(a=>!reserved.has(a.p));
    const d=distances(s,goalSite,u);
    const party=allies(s);
    options.sort((a,b)=>d[a.p]-d[b.p]||a.cost-b.cost||a.p.localeCompare(b.p));
    const best=(collect&&options.find(({p})=>party.some(v=>canCollect(s,u,p,v))))||options[0];
    const end=best?.p||pos(u);
    party.sort((a,b)=>dist(pos(a),end)-dist(pos(b),end));
    const target=(collect&&party.find(v=>canCollect(s,u,end,v)))||party[0];
    s.intents.push({id,path:best?.path||[],cells:target?[pos(target)]:[],reason:'가게 점령 · '+goalSite});
    continue;
   }
   const party=allies(s);
   const score=v=>dist(pos(v),pos(u))+(u.role==='flank'?v.hp/v.maxHp*7:0);
   party.sort((a,b)=>score(a)-score(b)||a.id.localeCompare(b.id));
   const reserved=new Set(s.intents.map(i=>i.path.at(-1)).filter(Boolean));
   const options=Object.values(reachable(s,u).stops).filter(a=>!reserved.has(a.p));
   const target=collect?collectionTarget(s,u,party,options):party[0];
   const goal=pos(target);
   const range=({p})=>dist(p,goal)<=reach(s,u,p)&&damage(s,u,target,p,goal)>0;
   const order=(a,b)=>a.cost-b.cost||a.p.localeCompare(b.p);
   const strike=options.filter(range).sort((a,b)=>(collect&&strikeOrder(u,goal,a,b))||order(a,b))[0];
   if(u.role==='guard'&&s.round<sortie&&dist(goal,pos(u))>6&&(!collect||!strike)){
    s.intents.push({id,path:[],cells:[],reason:'거점 경계'});continue;
   }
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
// 특수 공격은 고정이다. 기본 공격은 이동을 마친 곳에서 원래 예고 밖의 후보를 찾는다.
function fallbackCells(s,u,i,occupied){
 if(u.id==='bell'||u.id==='eclipse')return [];
 const radius=reach(s,u),cells=[];
 for(let dx=-radius;dx<=radius;dx++){
  const dy=radius-Math.abs(dx);
  for(let y=-dy;y<=dy;y++){
   const p=coord(u.x+dx,u.y+y);
   if(!p||i.cells.includes(p)||!Number.isFinite(cost(s,p))||occupied.has(p))continue;
   if(tile(s,p)==='f'&&Math.abs(dx)+Math.abs(y)>=2)continue;
   cells.push(p);
  }
 }
 return cells;
}

// 예고 범위에 한 명이라도 맞으면 그대로 공격한다. 전원이 피했을 때만 한 명을 다시 고른다.
export function targets(s,u,i){
 const from=pos(u),radius=reach(s,u);
 const aimed=i.cells.filter(p=>dist(from,p)<=radius).map(p=>at(s,p)).filter(v=>v&&!v.enemy);
 i.retargeted=false;
 if(aimed.some(v=>damage(s,u,v)))return aimed;
 const other=allies(s).filter(v=>i.fallbackCells.includes(pos(v))).sort((a,b)=>
  (u.role==='flank'?a.hp/a.maxHp-b.hp/b.maxHp:0)||dist(from,pos(a))-dist(from,pos(b))||a.id.localeCompare(b.id));
 if(!other.length)return aimed; // 원래 칸에 숨은 동료만 회피 연출을 받는다.
 i.retargeted=true;
 return [other[0]];
}

// 한 번의 범위 공격을 먼저 모두 적용한다. 첫 동료가 반격으로 적을 쓰러뜨려도 나머지 칸은 맞는다.
export function volley(s,u,victims){
 const hits=victims.map(v=>strike(s,u,v));
 if(s.prep?.counter===1)for(const h of hits){
  if(!h.amount)continue;
  const reply=counter(s,s.units[h.target],u);
  if(reply)h.counter=reply;
 }
 return hits;
}

// 앞선 타격으로 쓰러진 동료와 소진한 보호막은 다음 적의 경로와 조준에도 반영한다.
export function refresh(s){
 if(s.round===s.limit){s.intents=[];return}
 s.intents=s.intents.filter(i=>s.units[i.id].hp>0);
 const shadow={...s,units:structuredClone(s.units)};
 const occupied=s.prep?.retarget===1||s.prep?.pursuit===1||s.prep?.counter===1?new Set(Object.values(shadow.units).filter(u=>u.enemy&&u.hp).map(pos)):null;
 const chase=s.prep?.pursuit===1&&pursuitMap(s);
 let finished=false;
 for(const intent of s.intents){
  if(finished){
   Object.assign(intent,{route:[],hits:[],fallbackCells:[],retargeted:false});
   continue;
  }
  const u=shadow.units[intent.id];
  // 끊기·침묵으로 사라진 공격은 복구하지 않는다. 적 이동 전의 위치가 실제 예고와 같다.
  if(intent.phase){
   const phase=phaseInfo(s,s.units[intent.id]);
   if(phase&&phase.number!==intent.phase){
    delete intent.mark;
    Object.assign(intent,phaseIntent(s,s.units[intent.id],phase));
   }
  }
  if(chase&&!intent.phase&&u.id!=='bell'&&u.id!=='eclipse'){
   Object.assign(intent,pursue(shadow,u,chase));
  }
  let n=0;
  if(!u.bound)for(const [j,p] of intent.path.entries()){
   const occupant=at(shadow,p);
   if(occupant&&!occupant.enemy)break;
   if(!occupant)n=j+1;
  }
  intent.route=intent.path.slice(0,n);
  if(n){
   occupied?.delete(pos(u));
   Object.assign(u,xy(intent.route.at(-1)));
   occupied?.add(pos(u));
  }
  if(occupied){
   intent.fallbackCells=fallbackCells(shadow,u,intent,occupied);
   intent.hits=volley(shadow,u,targets(shadow,u,intent)).filter(h=>h.amount>0);
   if(!u.hp){
    occupied.delete(pos(u));
    finished=outcome(shadow,[])==='win';
   }
   continue;
  }
  intent.hits=intent.cells.filter(p=>dist(pos(u),p)<=reach(shadow,u)).map(p=>{
   const v=at(shadow,p);
   const amount=v&&!v.enemy?damage(shadow,u,v):null;
   return {p,amount,attack:u.atk};
  });
 }
}
