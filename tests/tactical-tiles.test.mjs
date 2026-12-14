import test from 'node:test';
import assert from 'node:assert/strict';
import {expedition} from '../src/rpg/battle.js';
import {campaignIds} from '../src/rpg/fields.js';
import {allies,reachable,xy,coord} from '../src/rpg/board.js';
import {attackRange,boundary} from '../src/rpg/tactical-tiles.js';

test('원거리 동료의 고지 보너스는 미리보기의 도착 칸에서만 적용한다',()=>{
 const pv={p:'B2',state:{board:{B2:'.',B3:'.',B4:'.',B5:'.',B6:'.'},boardChanges:{},units:{test:{range:2,x:1,y:1}}}};
 assert.deepEqual(Object.keys(attackRange(pv,'test')),['B3','B4']);
 pv.state.board.B2='h';
 assert.deepEqual(Object.keys(attackRange(pv,'test')),['B3','B4','B5']);
 pv.state.units.test.range=1;
 assert.deepEqual(Object.keys(attackRange(pv,'test')),['B3']);
});

test('모서리에서 행과 열을 넘어서는 변과 울타리 쪽은 닫는다',()=>{
 const stops={A1:true,B1:true,A2:true};
 assert.deepEqual(boundary(stops,'A1'),[true,false,false,true]);
 assert.deepEqual(boundary(stops,'A2'),[false,true,true,true]);
 assert.deepEqual(boundary(stops,'B1'),[true,true,true,false]);
});

test('52전의 이동 가능 범위가 맞닿은 칸만 연결하고 멈출 수 없는 칸 앞에서 닫힌다',()=>{
 for(const id of campaignIds){
  const state=expedition(id);
  for(const u of allies(state)){
   const {stops}=reachable(state,u);
   for(const p of Object.keys(stops)){
    const {x,y}=xy(p);
    const edge=boundary(stops,p);
    for(const [i,q] of [coord(x,y-1),coord(x+1,y),coord(x,y+1),coord(x-1,y)].entries()){
     if(!stops[q])assert.ok(edge[i]);
     else{
      assert.equal(edge[i],false);
      assert.equal(boundary(stops,q)[(i+2)%4],false);
     }
    }
   }
  }
 }
});
