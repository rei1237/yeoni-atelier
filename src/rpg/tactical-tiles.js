import {coord,xy,dist,reach,pos} from './board.js';

// 사방 이웃을 기준으로 범위 테두리를 연결한다. 실제 비용과 통과 판정은 reachable 결과 그대로다.
export function boundary(stops,p){
 const {x,y}=xy(p);
 return [[0,-1],[1,0],[0,1],[-1,0]].map(([dx,dy])=>!stops[coord(x+dx,y+dy)]);
}

// 공격 거리와 실제 공격 후보는 다르다. 사거리만 테두리로 표시하고 대상은 actions에서 읽는다.
export function attackRange(pv,id){
 const range=reach(pv.state,pv.state.units[id]);
 const cells={};
 for(const p of Object.keys(pv.state.board)){
  if(p!==pv.p&&dist(pv.p,p)<=range)cells[p]=true;
 }
 return cells;
}
export function rangeTile(c,x,y,edges,fill='#ffc7584d',edgeColor='#ffd585'){
 c.save();c.translate(x,y);
 c.fillStyle=fill;c.fillRect(-49,-49,98,98);
 c.lineWidth=4;c.strokeStyle=edgeColor;c.setLineDash([10,5]);c.beginPath();
 for(const edge of edges){
  if(edge){c.moveTo(-49,-47);c.lineTo(49,-47)}
  c.rotate(Math.PI/2);
 }
 c.stroke();c.restore();
}
export function stepTile(c,x,y,edges,small){
 c.save();c.translate(x,y);
 c.fillStyle='#007d9c87';c.fillRect(-50,-50,100,100);
 c.strokeStyle='#a6fff5ab';c.lineWidth=1.8;c.strokeRect(-49,-49,98,98);
 c.beginPath();
 for(const edge of edges){
  if(edge){c.moveTo(-50,-48);c.lineTo(50,-48)}
  c.rotate(Math.PI/2);
 }
 c.strokeStyle='#146c7999';c.lineWidth=6;c.stroke();
 c.strokeStyle='#a4fff1';c.lineWidth=3.4;c.stroke();
 c.fillStyle='#ecfffa';c.beginPath();
 if(small)c.arc(0,0,5,0,7);
 else for(const sign of [-1,1]){
  const u=sign*6,v=sign*5;
  c.moveTo(u+4,v);c.ellipse(u,v,4.1,7,sign*.21,0,7);
  c.moveTo(u+3,v+10);c.arc(u,v+10,3.1,0,7);
 }
 c.fill();c.restore();
}

// 사거리 안의 예고 칸은 비어 있어도 유지한다. 추가 탐색보다 실제 조준이 우선한다.
export function threatZones(s,inspect){
 const danger=new Set(),fallback=new Set();
 for(const i of s.intents){
  if(inspect&&i.id!==inspect)continue;
  for(const hit of i.hits)danger.add(hit.p);
  if(s.prep?.retarget!==1)continue;
  const u=s.units[i.id],end=i.route.at(-1)||pos(u);
  const range=reach(s,u,end);
  for(const p of i.cells)if(dist(end,p)<=range)danger.add(p);
  if(i.id==='bell'||i.id==='eclipse')continue;
  for(const p of i.fallbackCells||[])fallback.add(p);
 }
 for(const p of danger)fallback.delete(p);
 return {danger,fallback};
}

export function fallbackTile(c,x,y){
 c.save();c.beginPath();c.roundRect(x-46,y-46,92,92,12);
 c.fillStyle='#ff9f312c';c.fill();
 c.setLineDash([13,9]);c.lineCap='round';
 c.strokeStyle='#813014';c.lineWidth=8;c.stroke();
 c.strokeStyle='#ffae47';c.lineWidth=4.5;c.stroke();
 c.restore();
}

// 이동 발자국과 구별되는 두 자루의 검. 위험 표식과 겹쳐도 바깥 테두리는 남긴다.
export function attackStopTile(c,x,y,occupied){
 c.save();c.translate(x,y);
 c.beginPath();c.roundRect(-37,-37,74,74,16);
 c.fillStyle='#31c6a24a';c.fill();c.lineWidth=8;c.strokeStyle='#085c54';c.stroke();
 c.lineWidth=4;c.strokeStyle='#97ffe1';c.stroke();
 if(occupied){c.translate(30,21);c.scale(.72,.72)}
 c.beginPath();c.arc(0,0,25,0,Math.PI*2);c.fillStyle='#075150';c.fill();
 c.strokeStyle='#b5ffe7';c.lineWidth=2;c.stroke();
 c.lineWidth=5;c.lineCap='round';c.lineJoin='round';c.strokeStyle='#fff4ce';
 for(const sign of [-1,1]){
  c.beginPath();c.moveTo(-14*sign,14);c.lineTo(13*sign,-13);
  c.moveTo(-14*sign,4);c.lineTo(-4*sign,14);c.stroke();
 }
 c.restore();
}

// 이번 턴의 공격 예고. 인물이 선 칸은 조준점을 비워 둔다.
export function threatTile(c,x,y,occupied,flow){
 c.save();c.translate(x,y);
 c.beginPath();c.roundRect(-48,-48,96,96,10);
 const wash=c.createRadialGradient(0,0,5,0,0,65);
 wash.addColorStop(0,'#8e1f3b80');wash.addColorStop(1,'#b21840d6');
 c.fillStyle=wash;c.fill();c.strokeStyle='#ffabb0';c.lineWidth=2.3;c.stroke();
 c.lineCap='round';
 for(let n=0;n<4;n++){
  c.beginPath();c.moveTo(-43,-28);c.lineTo(-43,-35);c.quadraticCurveTo(-43,-43,-35,-43);c.lineTo(-28,-43);
  c.strokeStyle='#ffe6ad';c.lineWidth=3.4;c.stroke();c.rotate(Math.PI/2);
 }
 if(!occupied){
  const radius=21+1.4*Math.sin(flow*.05);
  c.beginPath();
  for(let n=0;n<4;n++){
   c.moveTo(0,-29);c.lineTo(0,-15);c.moveTo(radius*Math.cos(.24),radius*Math.sin(.24));
   c.arc(0,0,radius,.24,Math.PI/2-.24);c.rotate(Math.PI/2);
  }
  c.strokeStyle='#721930';c.lineWidth=7;c.stroke();
  c.strokeStyle='#fff0d0';c.lineWidth=3.3;c.stroke();
  c.rotate(Math.PI/4);c.fillStyle='#ffdd88';c.fillRect(-4,-4,8,8);
 }
 c.restore();
}

export function brackets(c,x,y,foe=false){
 c.save();c.translate(x,y);c.lineJoin='round';c.lineCap='round';c.beginPath();
 for(let i=0;i<4;i++){
  c.moveTo(-46,-22);c.lineTo(-46,-46);c.lineTo(-22,-46);c.rotate(Math.PI/2);
 }
 c.lineWidth=11;c.strokeStyle=foe?'#8f193d':'#805023';c.stroke();
 c.lineWidth=6;c.strokeStyle=foe?'#ffb4b4':'#ffdf72';c.stroke();
 c.lineWidth=2;c.strokeStyle='#fff9dc';c.stroke();c.restore();
}

export function grid(c,w,h){
 c.beginPath();
 for(let x=0;x<=w;x++){c.moveTo(x*100,0);c.lineTo(x*100,h*100)}
 for(let y=0;y<=h;y++){c.moveTo(0,y*100);c.lineTo(w*100,y*100)}
 c.lineWidth=3;c.strokeStyle='#16343852';c.stroke();
 c.lineWidth=1.55;c.strokeStyle='#fffbdfba';c.stroke();
 c.fillStyle='#fffee2ca';
 for(let x=1;x<w;x++)for(let y=1;y<h;y++)c.fillRect(x*100-2,y*100-2,4,4);
}
