// 각 방향은 네 줄, 영냥이는 시전 한 줄을 덧붙인다. 기준점은 발바닥이다.
export const bearings=['down','left','right','up'];
export const clips={walk:[0,12],attack:[12,12],hit:[24,8],idle:[32,4],fall:[36,12],special:[48,12]};
export const stride=id=>id==='neo_cat'?60:48;
export const cellSize=(id,small=false)=>small?(id==='neo_cat'?144:id.startsWith('boss_')?128:96):id==='neo_cat'?240:id.startsWith('boss_')?192:144;
export function moonIndex(id,direction,action,phase){
 const [offset,count]=clips[action==='special'&&id!=='neo_cat'?'attack':action]||clips.idle;
 return stride(id)*Math.max(0,bearings.indexOf(direction))+offset+Math.min(count-1,Math.floor(Math.max(0,phase)*count));
}
