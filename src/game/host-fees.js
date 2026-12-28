import {TEMP} from '../config/balance.temp.js';
import {menuScale,atmosphere,popularityEffect} from './cafe-growth.js';
import {fanMultiplier} from './fans.js';
import {longStory} from './term.js';
// 수락할 때 견적을 고정한다. 카페 성장/손님 등급을 반영하며 팁과 분리한다.
export function hostFeeQuote(state,visit){
 const grade=TEMP.HOST_FEE_WEALTH[visit.wealthId]||1;
 const appeal=1+popularityEffect(state)+atmosphere(state)/100;
 const fee=TEMP.HOST_FEE_BASE*grade*appeal*fanMultiplier(state,visit.nominee);
 // 5년판의 좌석료는 초반에 메뉴와 함께 오르고, 이후엔 팬과 손님 등급이 더 중요하다.
 const scale=menuScale(state),point=TEMP.FIVE_YEAR_MENU.hostSoftScale;
 const room=longStory(state)&&scale>point?point+2*(Math.sqrt(1+scale-point)-1):scale;
 return Math.round(room*Math.min(TEMP.HOST_FEE_CAP,fee));
}
export const earnedHostFee=(visit,completedFull)=>completedFull?Math.max(0,visit.hostFeeQuote||0):0;
