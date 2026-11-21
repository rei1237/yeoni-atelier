import {TEMP} from '../config/balance.temp.js';
import {menuPrice,atmosphere,popularityEffect} from './cafe-growth.js';
import {fanMultiplier,huntingGoldReference} from './fans.js';
import {popularity} from './reputation.js';
// 수락할 때 견적을 고정한다. 카페 성장/손님 등급을 반영하며 팁과 분리한다.
export function hostFeeQuote(state,visit){const base=Math.max(menuPrice(state,{price:TEMP.HOST_FEE_BASE}),huntingGoldReference(state)*2);return Math.min(Number.MAX_SAFE_INTEGER,Math.round(base*(TEMP.HOST_FEE_WEALTH[visit.wealthId]||1)*(1+popularityEffect(state)+atmosphere(state)/100)*fanMultiplier(state,visit.nominee)));}
export const earnedHostFee=(visit,completedFull)=>completedFull?Math.max(0,visit.hostFeeQuote||0):0;
