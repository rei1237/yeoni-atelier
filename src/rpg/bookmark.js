// 카페와 전투에 쓰지 않는 읽기 위치. 기존 저장에 이 키가 없으면 도입을 강제하지 않는다.
export const expeditionKey='yeoni-atelier.dev-expedition.v4';
export const bookmarkKey=expeditionKey+'.letter.1';
export function readMark(store){
 try{
  const m=JSON.parse(store.getItem(bookmarkKey));
  if(['opening','arrival','cafe','night','journey','return','done'].includes(m?.part)
   && Number.isSafeInteger(m.index)&&m.index>=0)return m;
 }catch{}
 return null;
}
export function writeMark(store,m){
 try{store.setItem(bookmarkKey,JSON.stringify(m));return true}catch{return false}
}
export function nextScene(m,state,won){
 if(!m||!state.meta?.devData||!state.meta.createdAt||m.owner!==state.meta.createdAt||state.mode!=='prep')return;
 if(m.part==='night'||m.part==='cafe'&&state.stats.shiftsCompleted>0)return 'night';
 if(m.part==='return'||m.part==='journey'&&won)return 'return';
}
export function destination(m,hasCafe,resume){
 if(resume)return 'battle';
 if(hasCafe&&m?.part==='journey')return 'world';
 if(hasCafe)return 'cafe';
 if(m?.part==='opening')return 'opening';
 if(m?.part==='arrival')return 'cafe';
 return 'world';
}
