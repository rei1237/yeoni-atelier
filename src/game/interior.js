// 인테리어 편집: 영업 전·마감 후에만. 초안(draft)에서 이동·회전·보관·배치 → 미리보기 검증 → 적용 / 취소(원상 복구).
// 초안은 저장하지 않는다. 적용할 때만 실제 배치(state.interior.furniture)가 바뀐다.

import { FURNITURE, GRID, cafeLayout } from '../data/layout.js';
import { inBounds, validateLayout, lockedSet, furnitureCells, buildGrid, tableGeometry } from './space.js';

export function editCheck(state) {
  if (state.mode !== 'prep') return { ok: false, reason: state.mode === 'shift' ? '영업 중에는 인테리어를 바꿀 수 없습니다' : state.mode === 'hunt' ? '사냥 중에는 인테리어를 바꿀 수 없습니다' : '결산을 닫은 뒤 편집할 수 있습니다' };
  return { ok: true };
}

const previewCache=new WeakMap();
const findDraft = (state, uid) => state.interior.draft?.furniture.find(f => f.uid === uid) || null;

export function begin(state) {
  const chk = editCheck(state);
  if (!chk.ok) return chk;
  if (state.interior.draft) return { ok: true };
  state.interior.draft = { furniture: state.interior.furniture.map(f => ({ ...f })), selected: null, checkoutLayout:state.interior.checkoutLayout||'legacy' };
  return { ok: true };
}

function needDraft(state, uid) {
  if (!state.interior.draft) return { error: { ok: false, reason: '편집 모드가 아닙니다' } };
  const f = findDraft(state, uid);
  if (!f) return { error: { ok: false, reason: '없는 가구입니다' } };
  return { f };
}

export function select(state, uid) {
  if (!state.interior.draft) return { ok: false, reason: '편집 모드가 아닙니다' };
  state.interior.draft.selected = uid && findDraft(state, uid) ? uid : null;
  return { ok: true };
}

export function move(state, uid, x, y) {
  const { f, error } = needDraft(state, uid);
  if (error) return error;
  if (f.x == null) return { ok: false, reason: '보관함의 가구는 먼저 배치해 주세요' };
  if (!inBounds(x, y)) return { ok: false, reason: '가게 밖으로는 옮길 수 없습니다' };
  f.x = x; f.y = y;
  return { ok: true };
}

export function nudge(state, uid, dx, dy) {
  const f = findDraft(state, uid);
  if (!f || f.x == null) return { ok: false, reason: '배치된 가구를 골라 주세요' };
  return move(state, uid, f.x + dx, f.y + dy);
}

export function rotate(state, uid) {
  const { f, error } = needDraft(state, uid);
  if (error) return error;
  if (f.x == null) return { ok: false, reason: '보관함의 가구는 회전할 수 없습니다' };
  f.rot = (f.rot + 1) & 3;
  return { ok: true };
}

export function store(state, uid) {
  const { f, error } = needDraft(state, uid);
  if (error) return error;
  if (FURNITURE[f.defId].storable === false) return { ok: false, reason: `${FURNITURE[f.defId].name}은(는) 보관할 수 없습니다 (테이블은 늘릴 수만 있어요)` };
  (state.interior.draft.undo??=[]).push({uid,before:{...(state.interior.draft.itemBefore||f)}});
  f.x = null; f.y = null; f.rot = 0;
  state.interior.draft.itemBefore=null;
  return { ok: true };
}

// 보관함 가구 꺼내기: 지정 칸, 없으면 문제가 없는 첫 빈 칸을 찾는다
export function place(state, uid, x, y) {
  const { f, error } = needDraft(state, uid);
  if (error) return error;
  if (f.x != null) return { ok: false, reason: '이미 배치된 가구입니다' };
  if (x != null && y != null) { f.x = x; f.y = y; return { ok: true }; }
  const spot = suggestSpot(state, uid);
  if (!spot) return { ok: false, reason: '놓을 수 있는 빈 자리가 없습니다' };
  Object.assign(f, spot);
  return { ok: true };
}

// 추천 자리: 기준 칸(없으면 가구의 지금 자리·열린 공간 가운데)에서 가까운 순으로 문제를 늘리지 않는 칸을 찾는다.
// 초안 가구는 원래 자리로 되돌려 두고 좌표만 돌려준다.
export function suggestSpot(state, uid, near) {
  const d = state.interior.draft, f = d && findDraft(state, uid);
  if (!f) return null;
  const layout = cafeLayout(state, true), areas = state.interior.areas, saved = { x: f.x, y: f.y, rot: f.rot };
  const k = (x, y) => y * GRID.cols + x;
  f.x = null; f.y = null;
  const base = validateLayout(d.furniture, areas, layout).problems.length;
  const blocked = new Set([...lockedSet(areas), ...layout.reserved.map(([x, y]) => k(x, y)), ...layout.fixtures.flatMap(q => q.cells.map(([x, y]) => k(x, y)))]);
  const floorItem = FURNITURE[f.defId].cells.every(c => c.kind === 'floor');
  for (const o of d.furniture) if (o !== f && o.x != null) for (const c of furnitureCells(o)) if ((c.kind === 'floor') === floorItem) blocked.add(k(c.x, c.y));
  const open = [];
  for (let y = 2; y < GRID.rows; y++) for (let x = 0; x < GRID.cols; x++) if (!blocked.has(k(x, y))) open.push({ x, y });
  if (!open.length) { Object.assign(f, saved); return null; }
  const c0 = near && Number.isFinite(near.x) ? near : saved.x != null ? saved : open.reduce((m, p) => ({ x: m.x + p.x / open.length, y: m.y + p.y / open.length }), { x: 0, y: 0 });
  open.sort((a, b) => Math.hypot(a.x - c0.x, a.y - c0.y) - Math.hypot(b.x - c0.x, b.y - c0.y));
  const tables=d.furniture.filter(o=>o.x!=null&&FURNITURE[o.defId].table);
  if (FURNITURE[f.defId].table) {
    // 여유가 있는 동안은 이웃 상판과 의자 사이에 통로를 한 칸 이상 남긴다.
    const occupied=tables.flatMap(furnitureCells).filter(c=>c.kind==='table');
    for(const p of open)p.cramped=occupied.some(c=>Math.abs(c.x-p.x)<3&&Math.abs(c.y-p.y)<3);
    open.sort((a,b)=>Number(a.cramped)-Number(b.cramped));
  }
  if (FURNITURE[f.defId].chair) {
    const grid=buildGrid(d.furniture,areas,layout);
    const unseated=tables.filter(t=>!tableGeometry(grid,t).chair).flatMap(furnitureCells).filter(c=>c.kind==='table');
    // 의자의 앞 칸이 실제 상판이어야 영업 좌석으로 등록된다.
    for(const p of open){
      const top=unseated.find(c=>Math.abs(c.x-p.x)+Math.abs(c.y-p.y)===1);
      if(top)p.faceTable=top.y<p.y?0:top.x>p.x?1:top.y>p.y?2:3;
    }
    open.sort((a,b)=>Number(b.faceTable!=null)-Number(a.faceTable!=null));
  }
  const rots = [saved.rot, ...[0, 1, 2, 3].filter(r => r !== saved.rot)];
  let tries = 0, found = null;
  outer: for (const p of open) for (const rot of p.faceTable!=null?[p.faceTable]:rots) {
    const cells = furnitureCells({ ...f, x: p.x, y: p.y, rot });
    if (cells.some(c => !inBounds(c.x, c.y) || blocked.has(k(c.x, c.y)))) continue;
    Object.assign(f, { x: p.x, y: p.y, rot });
    const v = validateLayout(d.furniture, areas, layout);
    if (v.problems.length <= base && !v.problems.some(q => q.uid === f.uid)) { found = { x: p.x, y: p.y, rot }; break outer; }
    if (++tries >= 120) break outer;
  }
  Object.assign(f, saved);
  return found;
}

// 추천 자리로 미리보기만 옮긴다. 확정은 confirmItem 으로 한다.
export function suggest(state, uid, near) {
  const picked = pickItem(state, uid);
  if (!picked.ok) return picked;
  const spot = suggestSpot(state, uid, near);
  if (!spot) return { ok: false, reason: '지금 열린 공간에는 놓을 자리가 없어요 · 보관함에 그대로 있어요' };
  Object.assign(findDraft(state, uid), spot);
  return { ok: true, ...spot };
}

export function preview(state) {
  const list = state.interior.draft ? state.interior.draft.furniture : state.interior.furniture;
  const sig=JSON.stringify([state.interior.areas,list,cafeLayout(state,true).id]);let v=previewCache.get(list);if(v?.sig!==sig){v={sig,result:validateLayout(list,state.interior.areas,cafeLayout(state,true))};previewCache.set(list,v);}return v.result;
}

export function cancel(state) {
  if (!state.interior.draft) return { ok: false, reason: '편집 모드가 아닙니다' };
  state.interior.draft = null; // 실제 배치는 손대지 않았으므로 그대로 복구된다
  return { ok: true };
}

export function apply(state) {
  if (!state.interior.draft) return { ok: false, reason: '편집 모드가 아닙니다' };
  const chk = editCheck(state);
  if (!chk.ok) return chk;
  if(state.interior.draft.itemBefore)return {ok:false,reason:'선택한 가구를 놓거나 이동 취소한 뒤 저장해 주세요'};
  const d=state.interior.draft;
  if(d.checkoutPreview&&d.baseFingerprint!==layoutFingerprint(state))return {ok:false,reason:'원래 배치가 바뀌었어요. 취소한 뒤 다시 미리보기해 주세요'};
  const v = validateLayout(d.furniture, state.interior.areas,cafeLayout(state,true));
  if (!v.ok) return { ok: false, reason: v.problems[0].msg, reasons: v.problems.map(p => p.msg) };
  state.interior.furniture = state.interior.draft.furniture.map(f => ({ ...f }));
  state.interior.checkoutLayout=d.checkoutLayout||'legacy';
  state.interior.draft = null;
  return { ok: true };
}

export function pickItem(state,uid){
 const {f,error}=needDraft(state,uid);if(error)return error;
 const d=state.interior.draft;if(d.itemBefore&&d.selected!==uid)return {ok:false,reason:'고른 가구를 놓거나 이동 취소한 뒤 다른 가구를 선택해 주세요'};
 d.selected=uid;d.itemBefore??={...f};return {ok:true};
}
export function confirmItem(state){
 const d=state.interior.draft;if(!d?.itemBefore)return {ok:false,reason:'먼저 가구를 선택해 주세요'};
 const f=findDraft(state,d.selected);if(f?.x==null)return {ok:false,reason:'바닥을 눌러 놓을 자리를 선택해 주세요'};
 const v=preview(state),blocking=d.checkoutPreview?v.problems.filter(p=>p.uid===f.uid):v.problems;if(blocking.length)return {ok:false,reason:blocking[0].msg};
 (d.undo??=[]).push({uid:d.selected,before:{...d.itemBefore}});if(d.undo.length>30)d.undo.shift();d.itemBefore=null;return {ok:true};
}
export function cancelItem(state){
 const d=state.interior.draft;if(!d?.itemBefore)return {ok:false,reason:'이동 중인 가구가 없습니다'};
 Object.assign(findDraft(state,d.itemBefore.uid),d.itemBefore);d.itemBefore=null;return {ok:true};
}

export function undoItem(state){const d=state.interior.draft;if(!d||d.itemBefore||!d.undo?.length)return {ok:false,reason:'이동을 마친 뒤 확정한 배치를 되돌릴 수 있어요'};const prior=d.undo.pop();Object.assign(findDraft(state,prior.uid),prior.before);d.selected=prior.uid;return {ok:true};}

const layoutFingerprint=state=>JSON.stringify([state.interior.furniture,state.interior.areas,state.interior.checkoutLayout||'legacy']);
export function previewCheckout(state){
 const check=editCheck(state);if(!check.ok)return check;
 if(state.foodGifts?.job)return {ok:false,reason:'진행 중인 선물 조리를 마친 뒤 미리보기해 주세요'};
 if(state.interior.draft?.checkoutPreview)return {ok:true,duplicate:true};
 if(state.interior.draft&&(state.interior.draft.itemBefore||JSON.stringify(state.interior.draft.furniture)!==JSON.stringify(state.interior.furniture)))return {ok:false,reason:'현재 꾸미기를 저장하거나 취소한 뒤 계산대 미리보기를 열어 주세요'};
 if(state.interior.checkoutLayout==='entrance-left')return {ok:false,reason:'이미 입구 왼쪽 계산대를 사용하고 있어요'};
 const baseFingerprint=layoutFingerprint(state);begin(state);
 Object.assign(state.interior.draft,{checkoutLayout:'entrance-left',checkoutPreview:true,baseFingerprint});
 return {ok:true};
}
