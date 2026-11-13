import {FURNITURE,GRID} from '../data/layout.js';
import {furnitureCells} from '../game/space.js';

// 의자와 상판의 논리 점유 칸을 기준으로 바로 옆에 같은 종류 가구가 있는지만 기록한다.
// 정상 영업에서는 배치가 고정되고, 편집 중에는 이동·회전할 때마다 새 좌표를 읽는다.
const layouts=new WeakMap();
export function tightSeating(furniture,editing=false){
  if(!editing&&layouts.has(furniture))return layouts.get(furniture);
  const tables=new Map(),chairs=new Map();
  for(const f of furniture){
    const def=FURNITURE[f.defId];
    if(f.x==null||(!def.table&&!def.chair))continue;
    for(const c of furnitureCells(f)){
      const cells=c.kind==='table'?tables:c.kind==='chair'?chairs:null;
      cells?.set(c.y*GRID.cols+c.x,f.uid);
    }
  }
  function adjacent(cells){
    const ids=new Set();
    for(const [key,uid] of cells){
      const next=cells.get(key+1);
      if((key+1)%GRID.cols!==0&&next&&next!==uid){ids.add(uid);ids.add(next);}
    }
    return ids;
  }
  const result={tables:adjacent(tables),chairs:adjacent(chairs)};
  if(!editing)layouts.set(furniture,result);
  return result;
}
