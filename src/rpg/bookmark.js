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

import {SAVE_KEYS} from '../core/save.js';
export function currentLetter(store){
 try{return windowLetter(store,JSON.parse(store.getItem(SAVE_KEYS.dev))?.meta)}catch{return null}
}
// 원정 직행과 다른 카페의 책갈피에는 손님과의 약속을 소급하지 않는다.
export function windowLetter(store,meta){
 const m=readMark(store);
 return !m?.direct&&meta?.devData&&meta.createdAt&&m?.owner===meta.createdAt&&['journey','return','done'].includes(m.part)?m:null;
}
export function seatedPayment(state){
 // 마감 정산도 paidAtCounter를 내보낸다. 영업 중 착석 손님의 실제 계산만 사용한다.
 return state.mode==='shift'&&Object.values(state.visits).some(v=>v.paid&&v.tableNo>0&&v.bill>0);
}
export function windowText(part,index,m){
 if(part==='night'&&!m?.paid)return ({
  7:'휴업이라니? 이제 겨우 자리를 잡았는데!',
  9:'내일 아침, 창가에서 차 한 잔 마셔도 될까요?',
  10:'이름도 없네. 문틈에 이 편지만 두고 갔나 봐.',
  12:'답장도 못 했는데… 저 사람들이 손님까지 쫓아내면 어떡해?'
 })[index];
 if(part==='return'&&index===4&&!m?.paid)return '내일 아침 창가를 비워 둘게요. 문을 열고 들어오시면 제가 먼저 인사할게요.';
}
export const bread='<svg class="bread-slip" aria-hidden="true" viewBox="0 0 52 40"><path d="M2 2H50V35L43 38L34 35L25 38L14 35L2 38Z" fill="#fff2ce" stroke="#b6753e"/><path d="M10 27C2 14 30 4 39 12Q49 22 35 26Q18 32 10 27Z" fill="#edb056" stroke="#a25425" stroke-width="2"/><path d="M14 16l6 7m1-11 6 8m2-10 6 7" fill="none" stroke="#fff1c3" stroke-width="3"/></svg>';
