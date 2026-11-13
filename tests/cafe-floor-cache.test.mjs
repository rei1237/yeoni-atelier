import test from 'node:test';
import assert from 'node:assert/strict';
import {drawCafeFloor} from '../src/render/cafe-floor.js';
import {computeView} from '../src/render/cafe-view.js';

test('공연 종료로 패널 한 줄이 닫혀도 바닥을 새로 합성하지 않는다',()=>{
 let tiles=0;
 const layer={setTransform(){},clearRect(){},fillRect(){tiles++;}};
 const canvas={width:683,height:926,ownerDocument:{createElement:()=>({getContext:()=>layer})}};
 const ctx={canvas,getTransform:()=>({a:1.75}),save(){},setTransform(){},drawImage(){},restore(){}};
 const camera={cols:20,rows:24};
 drawCafeFloor(ctx,computeView(390,529,camera));
 const count=tiles;
 canvas.height=1043;
 drawCafeFloor(ctx,computeView(390,596,camera));
 assert.ok(count>0);
 assert.equal(tiles,count);
});

test('증축 바닥은 같은 시점에서 재사용하고 이동·확대·화면 회전 시 보이는 범위만 다시 그린다',()=>{
 const fills=[],layer={setTransform(){},clearRect(){},fillRect(x,y){fills.push([x,y]);}};
 let copies=0,created=0,dpr=1;
 const canvas={width:100,height:100,ownerDocument:{createElement(){created++;return {getContext:()=>layer};}}};
 const ctx={canvas,getTransform:()=>({a:dpr}),save(){},setTransform(){},drawImage(){copies++;},restore(){}};
 const view={tile:20,ox:0,oy:0,w:100,h:100,cols:20,rows:40};
 drawCafeFloor(ctx,view);const count=fills.length;assert.ok(count>0&&count<100);
 drawCafeFloor(ctx,view);assert.equal(fills.length,count);
 canvas.height+=2;view.oy-=1;
 drawCafeFloor(ctx,view);assert.equal(fills.length,count,'주문 표시 높이가 2px 바뀌어도 바닥은 그대로 쓴다');
 view.ox=-21;drawCafeFloor(ctx,view);assert.ok(fills.length>count);
 const p=fills.length;view.tile=30;drawCafeFloor(ctx,view);assert.ok(fills.length>p);
 const q=fills.length;canvas.width=200;dpr=2;drawCafeFloor(ctx,view);assert.ok(fills.length>q);
 assert.equal(created,1);assert.equal(copies,6);
});
