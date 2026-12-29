import {numberFont} from '../render/canvas-font.js';
import {threatZones} from './techniques.js';
import {boundary} from './tactical-tiles.js';
import {tile} from './board.js';

// 전투 화면에서만 고른 적을 기억한다. 실제 공격과 재조준은 기존 예고가 맡는다.
export function createRangePins(){
 const ids=new Set(),boards=new WeakMap();
 let revision=0;
 function cache(board){
  if(!boards.has(board))boards.set(board,{zones:new Map()});
  return boards.get(board);
 }
 function zones(board,u){
  const memo=cache(board).zones;
  if(!memo.has(u.id))memo.set(u.id,threatZones(board,u));
  return memo.get(u.id);
 }
 function clear(){
  if(ids.size){ids.clear();revision++}
 }
 function sync(board,retry=false){
  if(retry||board.result){clear();return}
  for(const id of ids){
   const u=board.units[id];
   if(!u?.enemy||!(u.hp>0)){ids.delete(id);revision++}
  }
 }
 function toggle(board,id){
  const u=board.units[id];
  if(board.result||!u?.enemy||!(u.hp>0))return;
  if(!ids.delete(id))ids.add(id);
  revision++;
 }
 function overlay(board){
  if(!ids.size||board.result)return null;
  const memo=cache(board);
  if(memo.revision===revision)return memo.overlay;
  const cells={};
  for(const id of ids){
   const u=board.units[id];
   if(!u?.enemy||!(u.hp>0))continue;
   // 제자리와 예고 경로 끝에서 닿는 칸을 적마다 한 번만 센다.
   const {now,later}=zones(board,u);
   for(const p of Object.keys({...now,...later})){
    if(tile(board,p)==='#')continue;
    (cells[p]??={count:0}).count++;
   }
  }
  for(const p in cells)cells[p].edges=boundary(cells,p);
  memo.revision=revision;
  return memo.overlay={ids:new Set(ids),cells};
 }
 return {toggle,clear,sync,zones,overlay,has:id=>ids.has(id),get count(){return ids.size}};
}

// 보라색 실선과 모서리의 겹침 수만 남겨 조준점·발자국·중앙의 검은 가리지 않는다.
export function pinnedTile(c,x,y,{count,edges},warning){
 c.save();c.translate(x,y);
 if(!warning){
  c.fillStyle=count>1?'#8341b078':'#713ba844';c.fillRect(-49,-49,98,98);
  c.beginPath();
  for(const edge of edges){
   if(edge){c.moveTo(-49,-45);c.lineTo(49,-45)}
   c.rotate(Math.PI/2);
  }
  c.strokeStyle='#502174';c.lineWidth=7;c.stroke();
  c.strokeStyle='#efcbff';c.lineWidth=3.5;c.stroke();
 }
 c.beginPath();
 if(count>1)c.roundRect(-45,-45,30,29,8);
 else{c.moveTo(-35,-43);c.lineTo(-26,-34);c.lineTo(-35,-25);c.lineTo(-44,-34);c.closePath()}
 c.fillStyle='#57277e';c.fill();c.strokeStyle='#f6d9ff';c.lineWidth=2.5;c.stroke();
 if(count>1){
  c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';
  c.font=numberFont(24);c.fillText(count,-30,-29,27);
 }
 c.restore();
}
