// 공간: 격자, 길찾기(BFS), 배치 검증, 테이블 위치 계산.

import { GRID, FIXTURES, RESERVED, FURNITURE, SPOTS, AREAS, areaCells, cafeLayout } from '../data/layout.js';

const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

// rot: 0~3 (시계 방향 90도 단위)
export function rotateCell(dx, dy, rot) {
  let a = dx, b = dy;
  for (let i = 0; i < (rot & 3); i++) [a, b] = [-b, a];
  return [a, b];
}

export function furnitureCells(f) {
  if (f.x == null || f.y == null) return [];
  return FURNITURE[f.defId].cells.map(c => {
    const [dx, dy] = rotateCell(c.dx, c.dy, f.rot);
    return { x: f.x + dx, y: f.y + dy, kind: c.kind };
  });
}

export const inBounds = (x, y) => x >= 0 && y >= 0 && x < GRID.cols && y < GRID.rows;
const key = (x, y) => y * GRID.cols + x;

// 아직 열지 않은 구역의 칸(key 집합). open: 연 구역 id 목록
export function lockedSet(open = []) {
  const set = new Set();
  for (const a of AREAS) if (!open.includes(a.id)) for (const [x, y] of areaCells(a)) set.add(key(x, y));
  return set;
}

export function buildGrid(furniture, open = [], layout = cafeLayout()) {
  const n = GRID.cols * GRID.rows;
  const locked = lockedSet(open);
  for(const [x,y] of layout.serviceCells||[])locked.delete(key(x,y));
  const fixture = new Array(n).fill(null);
  const block = new Array(n).fill(null);
  const floor = new Array(n).fill(null);
  for (const fx of layout.fixtures) for (const [x, y] of fx.cells) fixture[key(x, y)] = fx.id;
  for (const f of furniture) {
    for (const c of furnitureCells(f)) {
      if (!inBounds(c.x, c.y)) continue;
      if (c.kind === 'floor') floor[key(c.x, c.y)] = f.uid;
      else block[key(c.x, c.y)] = { uid: f.uid, kind: c.kind };
    }
  }
  // 서 있는 배우의 머리는 발보다 약 두 칸 위에 있다. 의자 앞쪽은 되도록 손님 시야로 비운다.
  const seatAisle = new Set();
  for (let i=0;i<n;i++) if (block[i]?.kind==='chair') {
    for (const dy of [-1,1,2]) if(inBounds(i%GRID.cols,Math.floor(i/GRID.cols)+dy))seatAisle.add(i+dy*GRID.cols);
  }
  return {
    fixture, block, floor, locked, furniture, layout, seatAisle,
    walkable: (x, y) => inBounds(x, y) && !fixture[key(x, y)] && !block[key(x, y)] && !locked.has(key(x, y)),
    blockAt: (x, y) => (inBounds(x, y) ? block[key(x, y)] : null),
  };
}

// BFS 4방향. 반환: 시작 칸을 뺀 칸 목록([x,y]...). 목표가 막힌 칸(의자 등)이어도 goalBlocked 이면 도착 허용.
export function findPath(grid, from, to, { goalBlocked = false, avoid } = {}) {
  if (from.x === to.x && from.y === to.y) return [];
  if (!inBounds(to.x, to.y)) return null;
  if (!goalBlocked && !grid.walkable(to.x, to.y)) return null;
  const prev = new Map();
  const startK = key(from.x, from.y);
  prev.set(startK, -1);
  const queue = [[from.x, from.y]];
  for (let qi = 0; qi < queue.length; qi++) {
    const [x, y] = queue[qi];
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (!inBounds(nx, ny)) continue;
      const k = key(nx, ny);
      if (prev.has(k)) continue;
      const isGoal = nx === to.x && ny === to.y;
      if (!isGoal && (!grid.walkable(nx, ny) || avoid?.has(k))) continue;
      prev.set(k, key(x, y));
      if (isGoal) {
        const path = [];
        let c = k;
        while (c !== startK) { path.push([c % GRID.cols, Math.floor(c / GRID.cols)]); c = prev.get(c); }
        return path.reverse();
      }
      queue.push([nx, ny]);
    }
  }
  return null;
}

// 테이블 세트의 테이블 칸·의자 칸·서빙 칸(서빙대에서 가장 가까운 테이블 옆 통로)
export function tableGeometry(grid, f) {
  const cells = furnitureCells(f);
  const tableCells=cells.filter(c=>c.kind==='table');
  let table = tableCells[0];
  if(!table)return null;
  let chair=cells.find(c=>c.kind==='chair'),chairUid=f.uid,facing=['up','right','down','left'][f.rot&3];
  if(!chair){const candidates=(grid.furniture||[]).filter(x=>FURNITURE[x.defId]?.chair&&x.x!=null).sort((a,b)=>a.uid.localeCompare(b.uid));
   const seat=candidates.find(x=>{const [dx,dy]=[[0,-1],[1,0],[0,1],[-1,0]][x.rot&3];return tableCells.some(t=>x.x+dx===t.x&&x.y+dy===t.y);});
   if(seat){chair={x:seat.x,y:seat.y};chairUid=seat.uid;facing=['up','right','down','left'][seat.rot&3];const [dx,dy]=DIRS[seat.rot&3];table=tableCells.find(t=>seat.x+dx===t.x&&seat.y+dy===t.y);}
  }
  let best = null;
  for (const edge of tableCells) for (const [dx, dy] of DIRS) {
    const sx = edge.x + dx, sy = edge.y + dy;
    if (!grid.walkable(sx, sy)) continue;
    const p = findPath(grid, (grid.layout?.spots||SPOTS).pickup, { x: sx, y: sy });
    // 같은 세로줄에서 손님의 몸을 가리는 칸보다 테이블 옆을 먼저 쓴다.
    const rank=(grid.seatAisle.has(key(sx,sy))?2:0)+(dx===0?1:0);
    if (p && (!best || rank<best.rank || rank===best.rank && p.length<best.len)) best={x:sx,y:sy,len:p.length,rank};
  }
  return { table: { x: table.x, y: table.y }, chair: chair?{ x: chair.x, y: chair.y }:null, chairUid:chair?chairUid:null, facing, service: best ? { x: best.x, y: best.y } : null };
}

const RESERVED_SET = new Set(RESERVED.map(([x, y]) => key(x, y)));
const FIXTURE_SET = new Set(FIXTURES.flatMap(f => f.cells.map(([x, y]) => key(x, y))));

// 배치 검증: 겹침, 입구 막기, 통로(입구→좌석, 서빙대→테이블, 입구→서빙대·주방·대기 자리)
export function validateLayout(furniture, open = [], layout = cafeLayout()) {
  const SPOTS=layout.spots,RESERVED_SET=new Set(layout.reserved.map(([x,y])=>key(x,y))),FIXTURE_SET=new Set(layout.fixtures.flatMap(f=>f.cells.map(([x,y])=>key(x,y))));
  const problems = [];
  const locked = lockedSet(open);
  const blockOwner = new Map();
  const floorOwner = new Map();
  const placed = furniture.filter(f => f.x != null);
  for (const f of placed) {
    const name = FURNITURE[f.defId].name;
    for (const c of furnitureCells(f)) {
      if (!inBounds(c.x, c.y)) { problems.push({ code: 'bounds', uid: f.uid, msg: `${name}: 가게 밖으로 나갔습니다` }); continue; }
      const k = key(c.x, c.y);
      if (FIXTURE_SET.has(k)) problems.push({ code: 'fixture', uid: f.uid, x:c.x,y:c.y,msg: `${name}: 고정 설비와 겹칩니다 (${c.x+1}열 ${c.y+1}행)` });
      if (RESERVED_SET.has(k)) problems.push({ code: 'reserved', uid: f.uid, x:c.x,y:c.y,msg: `${name}: 주방·입구·계산 대기칸은 비워 주세요 (${c.x+1}열 ${c.y+1}행)` });
      if (locked.has(k)) problems.push({ code: 'locked', uid: f.uid, msg: `${name}: 아직 열지 않은 구역입니다 (마을 공방에서 증축)` });
      const owners = c.kind === 'floor' ? floorOwner : blockOwner;
      if (owners.has(k) && owners.get(k) !== f.uid) problems.push({ code: 'overlap', uid: f.uid, msg: `${name}: 다른 가구와 겹칩니다` });
      owners.set(k, f.uid);
    }
  }
  const tables = placed.filter(f => FURNITURE[f.defId].table);
  const totalTables = furniture.filter(f => FURNITURE[f.defId].table).length;
  if (placed.filter(f=>FURNITURE[f.defId].table&&FURNITURE[f.defId].storable===false).length !== furniture.filter(f=>FURNITURE[f.defId].table&&FURNITURE[f.defId].storable===false).length) problems.push({ code: 'tables', msg: '테이블 세트는 모두 배치해야 합니다' });

  if (!problems.length) {
    const grid = buildGrid(placed, open, layout);
    const reach = (from, to, opts) => !!findPath(grid, from, to, opts);
    for (const f of tables) {
      const g = tableGeometry(grid, f);
      const label = `${f.tableNo}번 테이블`;
      if(!g.chair)continue;
      if (!g.service) problems.push({ code: 'service', uid: f.uid, msg: `${label}: 서빙대에서 갈 수 있는 테이블 옆 통로가 없습니다` });
      if (!reach(SPOTS.entrance, g.chair, { goalBlocked: true })) problems.push({ code: 'seat', uid: f.uid, msg: `${label}: 입구에서 의자까지 길이 막혔습니다` });
    }
    const must = [['pickup', '서빙대'], ['yeoniHome', '연이 계산 자리'], ['checkout','손님 계산 자리'], ['neoHome', '대기 자리'], ['drinkFront', '음료 머신'], ['ovenFront', '오븐']];
    for(const point of layout.queue||[])if(!reach(SPOTS.entrance,point))problems.push({code:'queue',msg:'계산 대기칸까지 통로가 막혔습니다'});
    for (const [spot, label] of must) {
      if (!reach(SPOTS.entrance, SPOTS[spot])) problems.push({ code: 'aisle', msg: `입구에서 ${label}까지 통로가 막혔습니다` });
    }
  }
  return { ok: problems.length === 0, problems };
}
