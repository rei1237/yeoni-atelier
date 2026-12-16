// 풀의 적 객체는 처치 즉시 재사용된다. 화면용 마지막 자세만 월드별로 짧게 보관한다.
const trails=new WeakMap();
export const clearFalls=world=>trails.delete(world);
export const fallDuration=450;
export const fallsFor=world=>trails.get(world)||[];
export function rememberFall(world,e,at){
 let list=trails.get(world);
 if(!list)trails.set(world,list=[]);
 if(list.length===12)list.shift();
 list.push({type:e.type,x:e.x,y:e.y,facing:e.facing,at});
}

// 풀 재사용 시 이전 개체가 남긴 접촉 동작을 무시한다.
const contacts=new WeakMap();
export function rememberContact(e,at){contacts.set(e,{uid:e.uid,at})}
export function contactTime(e){
 const last=contacts.get(e);
 return last&&last.uid===e.uid?last.at:-Infinity;
}
