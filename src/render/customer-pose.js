import {customerLook} from '../data/customer-looks.js';
import {MENUS} from '../data/menus.js';
import {guestOnChair} from '../game/cafe-traffic.js';

// 128px 셀 안에서 신발이 끝나는 행. 착석 시트 기준점은 93, 이동·전환은 122다.
// 옷색이 다른 손님도 같은 원화의 발선과 정수리 여백을 쓴다.
const seats=[
 {size:1.78,sole:121,crown:12}, // 원피스
 {size:1.91,sole:118,crown:24}, // 학생
 {size:1.92,sole:117,crown:23}, // 직장인
 {size:1.92,sole:116,crown:24}, // 어르신
 {size:1.98,sole:116,crown:26}, // 후드티
 {size:1.92,sole:116,crown:24}, // 정장
];
export function cafeActorFrame(view,p,{seated=false,narrowSeat=false,seatBlend,look}={}){
 const tile=view.tile,scale=tile*Math.min(1.58,Math.sqrt((view.pitch||tile)/tile))*1.1;
 const blend=seatBlend??(seated?1:0),seat=seats[look>=8?look-4:look%4]||seats[0];
 const size=scale*(1.8+((narrowSeat?1.46:seat.size)-1.8)*blend);
 // 앉고 일어날 때도 같은 바닥을 딛는다. 좌석 그림을 확대해도 발이 아래로 밀리지 않는다.
 const bottom=p.y+tile*(.32+.06*blend);
 const foot=bottom-(seated?(seat.sole-93)*size/128:0);
 const h=size*(seated?(seat.sole-seat.crown)/128:.88);
 return {size,foot,body:{x:p.x,y:bottom-h,w:size*(look==null ? .49 : .59),h}};
}
// 실제 좌석에 도착한 손님만 앉힌다. 이동·결제 중에는 걷기 시트를 유지한다.
export function occupiedChair(state,c){
 const table=state.tables?.find(t=>t.no===c.tableNo);
 return guestOnChair(table,c)?table:null;
}
export function customerPose(state,c,reducedMotion=false){
 const now=state.shift?.elapsedMs||0,look=customerLook(c);
 const table=occupiedChair(state,c);
 const seated=!!table&&!['leaving','checkout','walking'].includes(c.state);
 let action=c.action==='walk'?'walk':c.action==='react'?'react':'idle';
 if(seated&&(c.state==='eating'||c.action==='eat')){
  const served=Object.values(state.orders||{}).filter(o=>o.visitId===c.visitId&&o.status==='served'),item=served[Math.floor((state.shift?.elapsedMs||0)/2400)%Math.max(1,served.length)];
  action=MENUS[item?.menuId]?.station==='drink'?'drink':'eat';
 }
 // 결제 대기열이 가득 차면 예약한 의자에서 기다린다.
 if(c.checkoutWaiting&&table)return {key:`customer_seated@look${look}`,seated:true,state:'idle',facing:table.facing||c.facing};
 const standing=c.standing&&now<c.standing.until;
 const sitting=seated&&['thinking','requesting'].includes(c.state)&&c.action!=='eat'&&Number.isFinite(c.sitAt)&&now-c.sitAt<640;
 if(!reducedMotion&&(standing||sitting)){
  const progress=Math.max(0,Math.min(1,(now-(standing?c.standing.at:c.sitAt))/640));
  const blend=standing?1-progress:progress;
  return {key:`customer_transition@look${look}`,state:'transition',facing:standing?c.standing.facing:table.facing,seated:false,seatBlend:blend,animationFrame:standing?3-Math.min(3,Math.floor(progress*4)):Math.min(3,Math.floor(progress*4))};
 }
 if(c.state==='checkout'&&!standing&&!c.path?.length&&c.payAt!=null&&['left','right'].includes(c.facing))return {key:`customer_transition@look${look}`,state:'pay',facing:'right',flipX:c.facing==='left',seated:false,animationFrame:reducedMotion?0:Math.max(0,Math.min(3,Math.floor((now-c.payAt+1040)/260)))};
 return {key:`${seated?'customer_seated':'customer'}@look${customerLook(c)}`,seated,state:action,facing:seated?(table.facing||c.facing):c.facing};
}
