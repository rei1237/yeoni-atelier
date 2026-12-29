// LAB-01 전용 TEMP. 행·열 좌표는 내부에서 0부터 센다.
import {support} from './bonds.js';
import {phaseInfo,limitHit} from './oath-phases.js';
export const actors = {
 yeoni:['연이','yeoni_pig','D8',18,6,2,3,2,7,6,8,[75,45,35,65,45,65],'홍련개화'],
 neo:['영냥이','neo_cat','C8',15,8,1,4,1,9,9,5,[60,65,25,70,65,35],'월영참'],
 luna:['루나','luna','E8',14,4,1,3,2,6,6,10,[60,30,25,60,50,80],'월광의 가호'],
 yun:['윤달','yun@yun_garden','D8',19,7,3,3,1,8,5,6,[80,55,50,60,30,45],'천공쇄격'],
 bell:['종지기','clock','D4',16,7,2,0,1,4,2,2],
 left:['왼쪽 잉크','shade_blob','C3',9,5,1,2,2,4,5,3],
 right:['오른쪽 잉크','shade_blob','E3',9,5,1,2,2,4,5,3]
};
export const HUNT=['..#.#..','.h...h.','...m...','.f...f.','.#.w.#.','..f.f..','..m.m..','.......','.......'];
export const ECLIPSE=['.......','.......','.h...h.','.......','..r.r..','w.....w','.m...m.','.......','.......'];
export const GARDEN=['#######','.h...h.','..r.r..','.......','.~...~.','..r.r..','mh...hm','.......','.......'];
export const LAB=['.......','.......','.h...h.','..r.r..','~b~x~b~','m.....m','.......','.......','.......'];
export const coord=(x,y)=>x>=0&&x<26&&y>=0&&y<99?'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[x]+(y+1):null;
export const xy=p=>({x:p.charCodeAt(0)-65,y:Number(p.slice(1))-1});
export const pos=u=>coord(u.x,u.y);
export const dist=(p,q)=>Math.abs(p.charCodeAt(0)-q.charCodeAt(0))+Math.abs(p.slice(1)-q.slice(1));
export const neighbors=p=>{
 const {x,y}=xy(p);
 return [coord(x,y-1),coord(x-1,y),coord(x+1,y),coord(x,y+1)].filter(Boolean);
};
export const units= s=>Object.values(s.units).filter(u=>u.hp>0);
export const allies=s=>units(s).filter(u=>!u.enemy);
export const at=(s,p)=>units(s).find(u=>pos(u)===p);
export const tide=r=>r<2||r>5?null:r%2?'F5':'B5';
export const tile=(s,p)=>p&&(p===s.boardChanges.oathBridge||s.boardChanges.bridge&&p===(s.field?s.bridge:'D5'))?'v':s.boardChanges.gate&&p===s.gate?'b':s.board[p];
export function cost(s,p){
 const t=tile(s,p);
 if(!t||t==='#'||t==='~'||t==='x'||t==='g')return Infinity;
 return t==='w'||s.field==='river'&&t==='b'&&p!==s.gate&&s.round%2===Number(p[0]==='C')||!s.clear&&tide(s.round)===p?3:'hrf'.includes(t)?2:1;
}
export function parseBoard(rows,spawn){
 if(rows.length!==9||rows.some(row=>!/^([.hr~bx#fmw]){7}$/.test(row)))throw Error('잘못된 지형');
 const board=Object.fromEntries(rows.join('').split('').map((t,i)=>[coord(i%7,Math.floor(i/7)),t]));
 const open=p=>board[p]&&!'~x#'.includes(board[p]);
 const cells=spawn.map(pos);
 if(new Set(cells).size!==cells.length||new Set(spawn.map(u=>u.actorId)).size!==cells.length||
    !cells.every(open)||!open('D8'))throw Error('배치 오류');
 const seen=new Set(['D8']);
 for(const p of seen)for(const q of neighbors(p))if(open(q))seen.add(q);
 if(!seen.has('D2'))throw Error('목표 도달 불가');
 return board;
}
export function spawnUnits(clear=false,boss=false,hunt=false){
 const {yun,...regular}=actors;
 const cast=hunt?{neo:actors.neo,yun,luna:actors.luna,bell:actors.bell,
  left:['왼쪽 잉크','shade_blob','B3',9,5,1,2,2,4,5,3],right:['오른쪽 잉크','shade_blob','F3',9,5,1,2,2,4,5,3],
  hand:['먹빛 손','shade_hand','D2',14,7,2,2,1,4,5,3]
 }:boss?{
  yeoni:actors.yeoni,neo:actors.neo,luna:actors.luna,
  eclipse:['흑월','heukwol_fragment','D4',38,8,2,0,8,7,5,5],
  west:['서쪽 검은 손','shade_hand','B4',10,6,1,2,1,4,5,3],
  east:['동쪽 검은 손','shade_hand','F4',10,6,1,2,1,4,5,3]
 }:clear?{...regular,
  bat:['그늘박쥐','shade_bat','B4',7,5,1,3,1,4,5,3],
  hand:['먹빛 손','shade_hand','F4',11,6,2,2,1,4,5,3]
 }:{...regular,right:['열쇠 도둑','blue_rabbit',...actors.right.slice(2)]};
 return Object.fromEntries(Object.entries(cast).map(([id,[name,form,p,maxHp,atk,def,move,range,skill,speed,luck,rates,finisher]])=>
 [id,{id,actorId:id,name,form,...xy(p),hp:maxHp,maxHp,atk,def,move,range,skill,speed,luck,
  facing:0,enemy:!rates,finisher:finisher||'',acted:false,guard:false,bound:0,shield:0,miss:0,rest:0,cool:0,aura:0}]));
}
// 같은 비용은 먼저 삽입된 경로를 보존한다. 아군을 지나갈 수 있지만 멈출 수는 없다.
export const travelCost=(s,p,u)=>s.prep?.traits===1&&u.raid==='bat'&&'rf'.includes(tile(s,p))?1:cost(s,p);
export function reachable(s,u){
 // 같은 이동 탐색 중에는 점유가 바뀌지 않는다. 칸마다 전원을 다시 순회하지 않는다.
 const occupied=new Map(units(s).map(v=>[pos(v),v]));
 const start=pos(u),queue=[{p:start,cost:0,path:[]}],pass={},stops={};
 while(queue.length){
  queue.sort((a,b)=>a.cost-b.cost);
  const item=queue.shift(),{p,path}=item;
  if(pass[p])continue;
  pass[p]=item;
  if(start===p||!occupied.has(p))stops[p]=item;
  for(const q of neighbors(p)){
   const other=occupied.get(q),n=item.cost+travelCost(s,q,u);
   if(n<=u.move&&!pass[q]&&(!other||other.enemy===u.enemy))queue.push({p:q,cost:n,path:[...path,q]});
  }
 }
 return {pass,stops};
}
export const vacant=(s,p)=>neighbors(p).filter(q=>isFinite(cost(s,q))&&!at(s,q));
export const reach=(s,u,p=pos(u))=>phaseInfo(s,u)?.range??u.range+Number(u.range>=2&&tile(s,p)==='h');
export function damage(s,u,v,from=pos(u),to=pos(v)){
 if(tile(s,to)==='f'&&dist(from,to)>=2)return 0;
 const close=dist(from,to)===1;
 let bonus=0;
 if(s.operation?.exposed&&u.enemy&&v.id===s.operation.carrier){
  const nearest=Math.min(...allies(s).filter(a=>a.id!==v.id).map(a=>dist(pos(a),to)));
  if(nearest>2)bonus+=s.operation.exposed;
  else if(nearest===1&&s.operation.cover)bonus-=s.operation.cover;
 }
 if(u.commander&&phaseInfo(s,u)?.number===2){
  if(u.commander==='rush'&&close)bonus+=2;
  if(u.commander==='porter'&&!v.guard)bonus+=2;
  if(u.commander==='bat'&&v.hp*2<=v.maxHp)bonus+=3;
 }
 if(v.commander==='guard'&&!close&&phaseInfo(s,v)?.number===2)bonus-=2;
 if(s.prep?.traits===1){
  if(close&&u.raid==='porter')bonus+=2;
  if(u.raid==='lurker'&&v.hp*2<=v.maxHp)bonus+=2;
  if(!close&&v.raid==='guard')bonus-=2;
  if(v.raid==='cheongtokki'&&!s.boardChanges.gate)bonus-=2;
 }
 const base=Math.max(1,u.atk+bonus+Number(support(s,u,from)>0)+Number(support(s,u,from)>=5)-Number(support(s,v,to)>=2)-Number(support(s,v,to)>=4)+Number(tile(s,to)==='w')-v.def-v.aura-(v.guard?2:0)-(dist(from,to)>=2&&tile(s,to)==='r'?2:0));
 // TEMP · 예고에 대응하면 이번 턴 동안 수문장의 결계가 풀린다.
 const phase=phaseInfo(s,v);
 if(phase&&!v.commander&&!limitHit(s,v,1))return 0;
 const ward=phase?phase.locked:s.prep?.oath===2&&!v.commander&&s.oath?.target===v.id&&s.oath.broken!==s.round;
 return ward?Math.ceil(base/2):base;
}
export const direction=(a,b)=>Math.abs(a.slice(1)-b.slice(1))>=Math.abs(a.charCodeAt(0)-b.charCodeAt(0))?(Number(a.slice(1))<Number(b.slice(1))?0:3):(a[0]<b[0]?2:1);
