import {coord,xy,dist,reach} from './board.js';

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

export function threatTile(c,x,y){
 c.save();c.translate(x,y);
 c.fillStyle='#bf254c80';c.fillRect(-49,-49,98,98);
 c.strokeStyle='#ffada7';c.lineWidth=2;c.strokeRect(-49,-49,98,98);
 c.beginPath();c.rect(-48,-48,96,96);c.clip();
 c.beginPath();
 for(let j=-80;j<100;j+=20){c.moveTo(j-50,50);c.lineTo(j+50,-50)}
 c.strokeStyle='#ffe2bf69';c.lineWidth=3;c.stroke();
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
