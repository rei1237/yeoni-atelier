// 풀의 적 객체는 처치 즉시 재사용된다. 화면용 마지막 자세만 월드별로 짧게 보관한다.
const trails=new WeakMap();
export const fallDuration=450;
export const fallsFor=world=>trails.get(world)||[];
export function rememberFall(world,e,at){
 let list=trails.get(world);
 if(!list)trails.set(world,list=[]);
 if(list.length===12)list.shift();
 list.push({type:e.type,x:e.x,y:e.y,facing:e.facing,at});
}
