import {TEMP} from '../config/balance.temp.js';
import {menuScale,atmosphere,popularityEffect} from './cafe-growth.js';
import {fanMultiplier} from './fans.js';
// 수락할 때 견적을 고정한다. 카페 성장/손님 등급을 반영하며 팁과 분리한다.
export function hostFeeQuote(state,visit){
 const grade=TEMP.HOST_FEE_WEALTH[visit.wealthId]||1;
 const appeal=1+popularityEffect(state)+atmosphere(state)/100;
 const fee=TEMP.HOST_FEE_BASE*grade*appeal*fanMultiplier(state,visit.nominee);
 return Math.round(menuScale(state)*Math.min(TEMP.HOST_FEE_CAP,fee));
}
export const earnedHostFee=(visit,completedFull)=>completedFull?Math.max(0,visit.hostFeeQuote||0):0;
