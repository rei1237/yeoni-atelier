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
// 공격 예고나 임무명이 중앙을 쓰면 이동 표식만 위쪽 모서리로 옮긴다.
export function stepMarker(ui,p,occupied,danger,objective){
 if(ui.inspect||!ui.stops?.[p]||occupied||ui.attackStops?.has(p))return null;
 if(!danger&&!objective&&ui.beacon!==p)return 'center';
 return ui.pins?.cells[p]?'right':'left';
}
export function stepCorner(c,x,y,side,small){
 c.save();c.translate(x,y);
 if(side==='right')c.scale(-1,1);
 const end=small?-6:-12;
 c.beginPath();c.moveTo(-41,-37);c.lineTo(-37,-41);c.lineTo(end,-41);c.lineTo(-41,end);c.closePath();
 c.lineJoin='round';c.fillStyle='#29ecd5';c.fill();
 c.strokeStyle='#063445';c.lineWidth=7;c.stroke();
 c.strokeStyle='#d8fff7';c.lineWidth=2.7;c.stroke();c.restore();
}
export function stepTile(c,x,y,edges,small,center=true){
 c.save();c.translate(x,y);
 c.fillStyle='#075daa96';c.fillRect(-50,-50,100,100);
 c.strokeStyle='#b8f8ffb8';c.lineWidth=1.8;c.strokeRect(-49,-49,98,98);
 c.beginPath();
 for(const edge of edges){
  if(edge){c.moveTo(-50,-48);c.lineTo(50,-48)}
  c.rotate(Math.PI/2);
 }
 c.strokeStyle='#104779cd';c.lineWidth=6;c.stroke();
 c.strokeStyle='#abf4ff';c.lineWidth=3.4;c.stroke();
 if(!center){c.restore();return}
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

// 명령을 고르기 전에는 실제로 노리는 칸만, 지시 중에는 이동 후 재조준 가능한 칸까지 보여 준다.
export function forecastLayer(s,ui){
 const detailed=!!(ui.id||ui.inspect||ui.preview||ui.pins||ui.route||s.pendingLink);
 const zones=detailed?threatZones(s,ui.inspect):{
  danger:new Set(s.intents.flatMap(i=>i.hits.map(h=>h.p))),fallback:new Set()
 };
 const routes=s.intents.filter(i=>ui.inspect?ui.inspect===i.id:
  ui.pins?.ids.has(i.id)||ui.attackTarget===i.id||pos(s.units[i.id])===(ui.hover||ui.cursor));
 return {...zones,routes,detailed};
}

export function fallbackTile(c,x,y,edges){
 // 맞닿은 재조준 칸은 하나의 구역으로 그려 실제 조준점과 이동선을 가리지 않는다.
 c.save();c.translate(x,y);
 c.fillStyle='#ff92202e';c.fillRect(-50,-50,100,100);
 c.beginPath();
 for(const edge of edges){
  if(edge){c.moveTo(-49,-46);c.lineTo(49,-46)}
  c.rotate(Math.PI/2);
 }
 c.setLineDash([16,9]);c.lineCap='round';
 c.strokeStyle='#6f341dd9';c.lineWidth=6;c.stroke();
 c.strokeStyle='#ffc361';c.lineWidth=3.6;c.stroke();
 c.restore();
}

// 공격 위치는 효과 범위와 구별되도록 모서리에만 둔다. 선택한 자리만 교차검을 쓴다.
export function attackStopTile(c,x,y,selected,risk){
 c.save();c.translate(x,y);
 const ink=risk?.lethal?'#872043':risk?.loss?'#86440e':'#075150';
 const rim=risk?.lethal?'#ffbfc1':risk?.loss?'#ffda8a':'#b5ffe7';
 if(!selected){
  c.translate(29,29);c.rotate(Math.PI/4);
  c.fillStyle=ink;c.fillRect(-9,-9,18,18);
  c.strokeStyle='#182434';c.lineWidth=6;c.strokeRect(-8,-8,16,16);
  c.strokeStyle=rim;c.lineWidth=3.5;c.strokeRect(-8,-8,16,16);
  c.restore();return;
 }
 c.translate(33,17);c.scale(.66,.66);
 c.beginPath();c.arc(0,0,25,0,Math.PI*2);c.fillStyle=ink;c.fill();
 c.strokeStyle=rim;c.lineWidth=2;c.stroke();
 c.lineWidth=5;c.lineCap='round';c.lineJoin='round';c.strokeStyle='#fff4ce';
 for(const sign of [-1,1]){
  c.beginPath();c.moveTo(-14*sign,14);c.lineTo(13*sign,-13);
  c.moveTo(-14*sign,4);c.lineTo(-4*sign,14);c.stroke();
 }
 c.restore();
}

export function effectArea(c,cells){
 const area=Object.fromEntries(cells.map(p=>[p,true]));
 c.save();c.fillStyle='#27c5f65c';c.beginPath();
 for(const p of cells){
  const {x,y}=xy(p);
  c.save();c.translate(x*100+50,y*100+50);c.fillRect(-50,-50,100,100);
  for(const edge of boundary(area,p)){
   if(edge){c.moveTo(-49,-48);c.lineTo(49,-48)}
   c.rotate(Math.PI/2);
  }
  c.restore();
 }
 c.lineJoin='round';c.lineCap='round';
 c.lineWidth=8;c.strokeStyle='#0f5e75';c.stroke();
 c.lineWidth=4;c.strokeStyle='#afffff';c.stroke();c.restore();
}

// 이번 턴의 공격 예고. 인물이 선 칸은 조준점을 비워 둔다.
export function threatTile(c,x,y,occupied,flow,edges,detailed){
 c.save();c.translate(x,y);
 if(!detailed&&!occupied){
  c.beginPath();c.arc(0,0,24,0,Math.PI*2);
  c.fillStyle='#a72646d6';c.fill();c.lineWidth=2.5;c.strokeStyle='#ffc1a4';c.stroke();
  c.beginPath();c.arc(0,0,13,0,Math.PI*2);
  for(let i=0;i<4;i++){c.moveTo(0,-18);c.lineTo(0,-10);c.rotate(Math.PI/2)}
  c.strokeStyle='#fff2d5';c.lineWidth=3;c.stroke();c.restore();return;
 }
 // 파동은 외곽선 하나로 묶고 안쪽 격자는 작게 남긴다.
 c.fillStyle='#b6143ea8';c.fillRect(-50,-50,100,100);
 c.strokeStyle='#ffc6b888';c.lineWidth=1.6;c.strokeRect(-49,-49,98,98);
 c.lineJoin='round';c.lineCap='round';c.beginPath();
 for(const edge of edges){
  if(edge){c.moveTo(-48,-47);c.lineTo(48,-47)}
  c.rotate(Math.PI/2);
 }
 c.lineWidth=7;c.strokeStyle='#831a32';c.stroke();
 c.lineWidth=3.4;c.strokeStyle='#ffb9ac';c.stroke();
 if(!occupied){
  if(edges.includes(false))c.scale(.68,.68);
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
  c.moveTo(-47,-22);c.lineTo(-47,-40);c.lineTo(-40,-47);c.lineTo(-22,-47);c.rotate(Math.PI/2);
 }
 c.lineWidth=11;c.strokeStyle=foe?'#8f193d':'#805023';c.stroke();
 c.lineWidth=6;c.strokeStyle=foe?'#ffb4b4':'#ffdf72';c.stroke();
 c.lineWidth=2;c.strokeStyle='#fff9dc';c.stroke();c.restore();
}

export function grid(c,w,h){
 c.beginPath();
 for(let x=0;x<=w;x++){c.moveTo(x*100,0);c.lineTo(x*100,h*100)}
 for(let y=0;y<=h;y++){c.moveTo(0,y*100);c.lineTo(w*100,y*100)}
 c.lineWidth=3;c.strokeStyle='#10273975';c.stroke();
 c.lineWidth=1.45;c.strokeStyle='#fff5dcac';c.stroke();
 c.fillStyle='#fff8d3e8';
 c.beginPath();
 for(let x=100;x<w*100;x+=100)for(let y=100;y<h*100;y+=100){
  c.moveTo(x-4,y);c.lineTo(x,y-4);c.lineTo(x+4,y);c.lineTo(x,y+4);c.closePath();
 }
 c.fill();
}
