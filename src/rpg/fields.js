// 04 원정용 전장. 지형·배치는 진입할 때 만들고 저장에는 이름과 출전 정보만 남긴다.
import {deployRaid} from './raiders.js';
import {episode,fieldOrder} from './episodes.js';
import {district,chapterOf,roadTile,roadFormation} from './road.js';
import {canDeploy,extendPool,fieldBoss} from './crew.js';
import {spawnUnits,coord,xy,pos,neighbors} from './board.js';
export const heroes=['yeoni','neo','luna','yun'];
export const fields={
 garden:['꽃등 마을','꽃등 마을 방어전',12,16,'farm_ground','상인회가 카페에 도움을 청했다. 골목을 막은 청토끼 용역들을 몰아내자.'],
 river:['연화 나루','나루의 불청객',14,18,'river_night','나루터를 점령한 그림자들 사이로 파란 귀가 보였다. 강 양쪽의 적을 모두 물리치자.'],
 hunt:['달빛 사냥터','비석의 빈자리',16,20,'farm','사냥터의 비석에서 내일 날짜만 사라졌다. 윤달과 함께 숲을 되찾자.'],
 eclipse:['흑월의 제단','흑월의 밤',18,22,'river_night','세상의 내일을 지워 가는 흑월. 파동을 뚫고 흑월과 용역을 모두 쓰러뜨리자.'],
 hill:['바람 언덕','꽃바람 속의 매복',12,16,'farm','꽃잎 사이에 날개가 숨어 있다. 양쪽 능선에서 몰려오는 청토끼 용역과 박쥐를 막자.'],
 marsh:['물안개 습지','안개 속 발소리',14,18,'river_night','수레를 뒤쫓던 그림자들이 갈대밭으로 흩어졌다. 습지의 적을 소탕하자.'],
 mine:['폐광','꺼진 등불',16,20,'crafting','광산의 불빛을 삼키는 녀석들이 나타났다. 윤달과 함께 갱도를 확보하자.'],
 keep:['황혼의 성채','무너진 성벽',18,22,'river_night','청토끼 용역이 파수꾼의 교대를 막고 있다. 성채 안의 적을 모두 몰아내자.']
};
export const ids=Object.keys(fields);
export const difficulties=['일반','어려움','고난도'];
export const campaignIds=fieldOrder;
export const areaOf=k=>ids.includes(k)?ids.indexOf(k)%4:chapterOf(episode(k).number);
for(const id of campaignIds){
 if(ids.includes(id))continue;
 const {title,summary}=episode(id),[,,w,h,bg]=fields[district(id)];
 fields[id]=[title,title,w,h,bg,summary];
}
export function terrain(id,wide=false){
 const [,,w,h]=fields[id],width=w+(wide?6:0),height=h+(wide?4:0),cx=width/2-1,cy=height/2-1,area=areaOf(id);
 const board={},n=id.startsWith('road')?episode(id).number:0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  let t='.';
  const nx=x-cx,ny=y-cy,z=(x*13+y*17+x*y*7+(n||ids.indexOf(id))*11)%41;
  if(z===0||z===9)t='h';
  if(z===8||z===10||z===11)t='r';
  if(z===6||z===29)t='f';
  if(area===2&&(x===2||x===width-3)&&ny%4!==0)t='#';
  if((area===0||id==='keep')&&Math.abs(ny)===2&&Math.abs(nx)>=3&&Math.abs(nx)<=4)t='#';
  if((id==='marsh'&&z%6===1)||(area>=2&&z===23))t='w';
  if(Math.abs(nx)===3&&Math.abs(ny)===3)t='m';
  if(id==='river'&&ny===0)t=x===2||x===width-3?'b':nx===0?'x':nx===2?'g':'~';
  if(wide&&Math.abs(nx)===6&&ny!==0){
   if(Math.abs(ny)===3)t='h';
   if(Math.abs(ny)===1)t='r';
   if(ny===5)t='m';
  }
  board[coord(x,y)]=n?roadTile(n,nx,ny,t):t;
 }
 const at=(dx,dy)=>coord(cx+dx,cy+dy);
 const setup=[at(0,4),at(-1,4),at(1,4),at(0,5),at(-2,4),at(2,4)];
 for(const p of setup)board[p]='.';
 return {board,width,height,setup,bridge:id==='river'?at(0,0):null,gate:id==='river'?at(2,0):null,key:id==='river'?at(3,2):null};
}
export function buildField(id,prep){
 const f=terrain(id,prep.front===1&&prep.operation===1),{width,height,board,setup}=f;
 const area=areaOf(id),at=(dx,dy)=>coord(width/2-1+dx,height/2-1+dy);
 const difficulty=[0,1,2].includes(prep.difficulty)?prep.difficulty:0;
 // 징검다리 의뢰의 샛다리. 본교에서 전투가 길어지면 바깥쪽으로 돌아가 인계할 수 있다.
 if(prep.passage===1&&prep.front===1&&prep.operation===1&&id.startsWith('road')){
  const n=episode(id).number,side=n%2?1:-1;
  if(n>=13&&board[at(0,0)]==='~'){
   board[at(-6*side,0)]='b';
   for(const dy of [-1,1])board[at(-6*side,dy)]='.';
  }
 }
 const crew=prep.team||(['hunt','mine'].includes(id)&&canDeploy(prep,'yun')?['neo','yun','luna']:['neo','yeoni','luna']);
 const starts=prep.starts||[setup[1],setup[0],setup[2]];
 if(!Array.isArray(crew)||crew.length!==3||new Set(crew).size!==3||crew.some(k=>!canDeploy(prep,k))||
  !Array.isArray(starts)||starts.length!==3||new Set(starts).size!==3||starts.some(p=>!setup.includes(p)))throw Error('출전 배치를 확인하세요.');
 const base=spawnUnits(true),extra=spawnUnits(false),night=spawnUnits(true,true);
 const pool={...base,yun:spawnUnits(true,false,true).yun,rabbit:{...extra.right,name:'푸른 척후병'},eclipse:night.eclipse};
 extendPool(pool,id,prep);
 const units={};
 function add(k,kind,p,role){
  const u={...pool[kind],...xy(p),id:k,actorId:k,role};
  if(u.enemy){
   const elite=difficulty===2;
   if(kind==='left')u.name='물방울 먹깨비';
   if(kind==='right')u.name='보랏빛 먹깨비';
   if(prep.raid===1)deployRaid(u,prep.traits===1);
   u.maxHp=u.hp+=difficulty*(kind==='eclipse'?6:2);
   u.atk+=difficulty;u.def+=Number(elite);
   if(u.move)u.move=Math.max(3,u.move);
  }else{u.move+=1;u.facing=3}
  if(!board[p]||Object.values(units).some(w=>pos(w)===p))throw Error('배치 충돌 '+p);
  board[p]='.';units[k]=u;
 }
 crew.forEach((k,i)=>add(k,k,starts[i],'ally'));
 const nightBoss=id==='eclipse';
 if(id.startsWith('road')){
  const n=episode(id).number,[post,l,r,wing,rear]=roadFormation(n,at);
  if(n>4&&n%4!==0)add('bell','bell',post,'sentry');
  add('left',n%3===1?'bat':'left',l,'rush');
  add('right',n%5===0?'bat':'right',r,'rush');
  add('bat','bat',wing,'flank');
  add('hand','hand',rear,'guard');
 }else{
 if(nightBoss)add('eclipse','eclipse',at(0,-2),'boss');
 else if(id!=='hill'&&id!=='marsh')add('bell','bell',at(0,-1),'sentry');
 // 모의전은 연이가 제자리에서 만자천홍으로 세 적을 노릴 수 있도록 모은다.
 const practice=id==='garden'&&prep.practice===1&&!prep.requestOwner;
 add('left',id==='hill'?'bat':'left',at(practice?0:-2,1),'rush');
 add('right',id==='river'?'rabbit':id==='hill'?'bat':'right',at(practice?2:3,1),'rush');
 add('bat','bat',at(-4,-2),'flank');
 add('hand','hand',at(2,-3),'guard');
 }
 if(fieldBoss(id)&&units.bell)units.bell.role='boss';
 if(area||id==='hill')add('scout',area===3?'hand':'bat',at(4,-5),'guard');
 if(area>=2)add('west','hand',at(-3,-5),'guard');
 if(difficulty&&prep.operation!==1)add('ambush','bat',at(-4,3),'flank');
 if(difficulty===2)add('east','hand',at(5,3),'flank');
 const seen=new Set([starts[0]]);
 for(const p of seen)for(const q of neighbors(p))if(board[q]&&!'~#xg'.includes(board[q]))seen.add(q);
 if(Object.values(units).some(u=>!seen.has(pos(u))))throw Error('기믹 없이 접근할 수 없는 구역');
 return {...f,id,difficulty,units};
}
