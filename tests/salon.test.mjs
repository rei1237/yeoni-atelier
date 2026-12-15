import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {startShift} from '../src/game/shift.js';
import {panelHtml} from '../src/ui/hud.js';
import {cafeBounds,wideCafeHall,computeView,cellToPx,pxToCell} from '../src/render/cafe-view.js';

test('일반 홀은 가로 기본 매장에만 펼치고 모든 칸의 클릭 위치를 보존한다',()=>{
 const state=createGame(),bounds=cafeBounds(state);
 assert.equal(wideCafeHall(state,bounds,390,550),false);
 assert.equal(wideCafeHall(state,{...bounds,rows:24},1100,870),false);
 assert.equal(wideCafeHall({...state,interior:{draft:{}}},bounds,1100,870),false);
 assert.equal(wideCafeHall({...state,mode:'hunt'},bounds,1100,870),false);
 for(const [w,h] of [[1060,874],[405,344],[1386,962]]){
  const panorama=wideCafeHall(state,bounds,w,h);
  assert.equal(panorama,true);
  const view=computeView(w,h,{...bounds,panorama});
  for(let x=0;x<bounds.cols;x++)for(let y=0;y<bounds.rows;y++){
   const pt=cellToPx(view,x+.5,y+.5);
   assert.ok(pt.x>=0&&pt.x<w&&pt.y>=0&&pt.y<h);
   assert.deepEqual(pxToCell(view,pt.x,pt.y),{x,y});
  }
 }
});

test('영업 중 매출과 완료 주문은 영업 기록을 사용하고 팁을 합치지 않는다',()=>{
 const s=createGame();
 assert.doesNotMatch(panelHtml(s,{}),/service-ledger/);
 assert.ok(startShift(s).ok);
 Object.assign(s.shift,{sales:1234,servedCount:6,baseTips:400});
 assert.match(panelHtml(s,{}),/1,234G · 주문 6건 완료/);
 assert.doesNotMatch(panelHtml(s,{expeditionVisit:'cafe'}),/service-ledger/);
});
