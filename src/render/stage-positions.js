import {GRID,cafeLayout} from '../data/layout.js';
import {buildGrid} from '../game/space.js';
import {catCafeActive} from '../game/cat-cafe-rules.js';

// 영업 중 가구는 움직이지 않는다. 같은 공연의 그림과 말풍선은 같은 위치를 사용한다.
const positionsByStage=new WeakMap();
export function stagePositions(state) {
  const stage=state.stage;
  if(stage?.activeUntil==null)return null;
  let positions=positionsByStage.get(stage);
  if(positions)return positions;

  const ids=stage.performers.filter(id=>state.people[id]?.activity==='performing'&&!(id==='neo'&&catCafeActive(state)));
  ids.sort((a,b)=>Number(b==='neo')-Number(a==='neo'));
  const layout=cafeLayout(state),grid=buildGrid(state.interior.furniture,state.interior.areas,layout);
  const seats=state.tables.flatMap(t=>[t.chair,t.table]).filter(Boolean);
  const reserved=new Set(layout.reserved.map(([x,y])=>y*GRID.cols+x));
  const crew=Object.values(state.staff||{}).filter(a=>!ids.includes(a.id));
  const staffHomes=crew.map(a=>a.home||{x:Math.floor(a.x),y:Math.floor(a.y)});
  function freeFloor(p){
    const x=Math.floor(p.x),y=Math.floor(p.y);
    return grid.walkable(x,y)&&!reserved.has(y*GRID.cols+x)&&
      staffHomes.every(h=>Math.abs(p.x-h.x-.5)>=.9||Math.abs(p.y-h.y-.5)>=1.4);
  }
  function clear(p){
    return freeFloor(p)&&seats.every(s=>Math.abs(s.x+.5-p.x)>=1.05||Math.abs(s.y+.5-p.y)>=1.4);
  }
  // 기본 무대는 LP 옆 (6,7). 그 자리에 사용자가 가구를 놓았다면 가까운 빈 무대로 옮긴다.
  const candidates=[];
  for(let y=2;y<GRID.rows;y++)for(let x=0;x<GRID.cols;x++)if(grid.walkable(x,y))candidates.push({x,y});
  candidates.sort((a,b)=>(a.x-6)**2+(a.y-7)**2-((b.x-6)**2+(b.y-7)**2));
  positions={};
  const offsets=ids.map((_,i)=>i?Math.ceil(i/2)*(i%2?-1:1)*1.5:0);
  for(const mid of candidates){
    const row=offsets.map(dx=>({x:mid.x+dx,y:mid.y}));
    if(row.every(clear)){
      ids.forEach((id,i)=>{positions[id]=row[i];});
      break;
    }
  }
  // 좁게 꾸민 홀은 대형을 나눈다. 계산 대기칸과 직원 근무칸은 끝까지 비워 둔다.
  if(!Object.keys(positions).length){
    const floor=candidates.map(({x,y})=>({x:x+.5,y:y+.5})).filter(freeFloor);
    const preferred=floor.filter(clear);
    for(const id of ids){
      const taken=Object.values(positions),separate=p=>taken.every(s=>Math.hypot(s.x-p.x,s.y-p.y)>=1.4);
      const spot=preferred.find(separate)||floor.find(separate)||floor.find(p=>taken.every(s=>s.x!==p.x||s.y!==p.y));
      if(spot)positions[id]=spot;
    }
  }
  positionsByStage.set(stage,positions);
  return positions;
}
