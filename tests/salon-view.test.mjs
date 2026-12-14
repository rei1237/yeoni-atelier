import test from 'node:test';
import assert from 'node:assert/strict';
import {computeView,cellToPx,pxToCell} from '../src/render/cafe-view.js';
import {cafeBadge} from '../src/ui/cafe-talk.js';

test('일반 카페는 정사각 칸을 유지하고 통합판만 가로 간격을 넓힌다',()=>{
 const normal=computeView(1366,600),room=computeView(1366,600,{panorama:true});
 assert.equal(normal.pitch,undefined);
 assert.equal(cellToPx(normal,1,0).x,normal.ox+normal.tile);
 assert.ok(room.pitch>room.tile);
});
test('꾸미기의 확대·이동·부지 확장 후에도 가구 중심과 터치가 같은 칸을 가리킨다',()=>{
 for(const [w,h] of [[320,340],[390,600],[844,260],[1366,570],[1920,800]]){
  for(const [cols,rows] of [[12,16],[20,16],[20,24]]){
   for(const zoom of [1,1.6]){
    const v=computeView(w,h,{panorama:true,cols,rows,zoom,x:100,y:-91});
    for(let x=0;x<cols;x++)for(let y=0;y<rows;y++){
     const pt=cellToPx(v,x+.5,y+.5);
     assert.deepEqual(pxToCell(v,pt.x,pt.y),{x,y});
    }
   }
  }
 }
});
test('일반과 방문 카페의 계산대 대화·알림은 모두 인간형 연이다',()=>{
 assert.equal(cafeBadge('yeoni','home',{}),'yeoni');
 assert.equal(cafeBadge('yeoni',null,{}),'yeoni');
 assert.equal(cafeBadge('yeoni','home',{outfits:{equipped:{yeoni:{outfit:'dress'}}}}),'yeoni');
 assert.equal(cafeBadge('neo_cat','home',{}),'neo_cat');
});
