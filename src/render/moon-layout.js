// 방향별 고유 원화의 [첫 셀, 장수]. 준비·반동·복귀에서 공유하는 자세는 재생 때 찾는다.
export const bearings=['down','left','right','up'];
const basic={walk:[0,3],attack:[3,2],hit:[5,3],idle:[8,1],fall:[9,3]};
const strike={walk:[0,3],attack:[3,6],hit:[9,3],idle:[12,1],fall:[13,3]};
const bat={walk:[0,6],attack:[6,2],hit:[8,3],idle:[11,1],fall:[12,3]};
const cat={walk:[0,6],attack:[6,6],hit:[12,3],idle:[15,6],fall:[21,3],special:[24,6]};
const heavy=new Set(['rabbit_scout','rabbit_brute','blue_rabbit','boss_brute','boss_hand']);
export const clipsFor=id=>id==='neo_cat'?cat:id==='shade_bat'?bat:heavy.has(id)?strike:basic;
export const stride=id=>id==='neo_cat'?30:id==='shade_bat'?15:heavy.has(id)?16:12;
export const columns=id=>heavy.has(id)?8:12;
export const cellSize=(id,small=false)=>small?(id==='neo_cat'?144:id.startsWith('boss_')?128:96):id==='neo_cat'?240:id.startsWith('boss_')?192:144;

// 각 컷의 시작 시점. 영냥이는 90ms, 적은 예고가 끝난 직후 타점에 닿는다.
const slash=[0,.08,.16,.25,.53,.8],pound=[0,.13,.31,.5,.65,.88];
const blink=[0,.21,.41,.64,.89,.935],hurt=[0,.28,.67];
function frame(starts,p){
 let i=starts.length-1;
 while(i>0&&p<starts[i])i--;
 return i;
}
export function moonIndex(id,direction,action,phase){
 const base=stride(id)*Math.max(0,bearings.indexOf(direction));
 const clip=action==='special'&&id!=='neo_cat'?'attack':action;
 const layout=clipsFor(id),[offset,count]=layout[clip]||layout.idle;
 const p=Math.min(1,Math.max(0,phase));
 if(clip==='attack'){
  if(count===6)return base+offset+frame(layout===cat?slash:pound,p);
  if(p<.14||p>=.93)return base+layout.idle[0];
  return base+offset+Number(p>=(id==='moon_bomber'?.35:.5)&&p<.78);
 }
 if(clip==='hit')return base+offset+frame(hurt,p);
 if(clip==='idle'&&layout===cat)return base+offset+frame(blink,p);
 if(clip==='walk'&&count===3&&p>=.75)return base+layout.idle[0];
 if(clip==='fall'){
  if(p<.32)return base+layout.hit[0]+Number(p>=.14);
  return base+offset+(p<.53?0:p<.74?1:2);
 }
 const steps=clip==='walk'&&count===3?4:count;
 return base+offset+Math.min(count-1,Math.floor(p*steps));
}
