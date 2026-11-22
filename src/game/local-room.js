// 로컬 게임방 전용 시작 저장. 일반 저장과 기존 호스트 체험을 읽거나 바꾸지 않는다.
import {createHostDemo} from './host-demo.js';
import {dispatch} from './engine.js';
import {pendingStory} from './calendar.js';
export const LOCAL_GAMES=Object.freeze([
 {id:'cafe',name:'카페 영업',hint:'주문을 받고 음식을 만들어 손님께 내어 주세요.'},
 {id:'host',name:'호스트 접대',hint:'영업을 시작하고 손님의 지명을 받아 주세요. 접대는 60초예요.'},
 {id:'stage',name:'데스티노바 공연',hint:'카페의 공연 포스터를 열고 곡과 난이도를 골라 연주하세요.'},
 {id:'farm',name:'연이의 농장',hint:'씨앗을 심고 물을 주세요. 영업을 마치면 작물이 자라요.'},
 {id:'hunt',name:'달빛 사냥터',hint:'사냥꾼과 단계를 고른 뒤 출발하세요.'},
 {id:'defense',name:'청토끼 방어전',hint:'방어 의뢰판에서 경로를 살피고 방어대를 배치하세요.'},
]);
export const isLocalHost=host=>['localhost','127.0.0.1','[::1]','::1'].includes(host);
export const localRoomId=(host,search)=>isLocalHost(host)?LOCAL_GAMES.find(g=>g.id===new URLSearchParams(search).get('room'))?.id:null;
export const localRoomKey=id=>'yeoni-atelier.room-'+id+'.v1';
export function createLocalRoom(id){
 if(!LOCAL_GAMES.some(g=>g.id===id))throw Error('알 수 없는 게임방 체험');
 const s=createHostDemo();s.meta.localRoom=id;s.meta.devData=true;
 // 체험용 시작 자원과 진행만 준비한다. 이후에는 본편 명령과 시간을 그대로 쓴다.
 s.day=12;s.gold=30000;s.stats.shiftsCompleted=2;
 for(let n=0;n<50&&pendingStory(s);n++){
  const r=dispatch(s,{type:'story.seen',id:pendingStory(s)});if(!r.ok)throw Error(r.reason);
 }
 if(id==='defense'){
  const paid=dispatch(s,{type:'debt.repay',amount:100,requestId:'room-defense-first-payment'});
  if(!paid.ok)throw Error(paid.reason);
  const commands=[{type:'grounds.begin'}];
  for(const [id,x] of [['barrier',2],['lantern',6],['bell',9]])commands.push({type:'grounds.buy',id},{type:'grounds.move',id,x,y:4});
  commands.push({type:'grounds.apply'});
  for(const command of commands){const r=dispatch(s,command);if(!r.ok)throw Error(r.reason);}
 }
 if(id==='stage'){
  const built=dispatch(s,{type:'terrace.expand',level:1,confirmed:true});
  if(!built.ok)throw Error(built.reason);
 }
 return s;
}
