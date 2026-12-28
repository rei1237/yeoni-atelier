import {YEONI_GROWTH} from '../data/yeoni-level.js';
import {longStory,quarterly} from './term.js';
import {TEMP} from '../config/balance.temp.js';
import {popularity} from './reputation.js';
import {FURNITURE} from '../data/layout.js';
export function cafeProgress(state){const total=(state.stats.served||0)*6+Object.keys(state.ledger.tips||{}).length*10;const n=Math.floor(Math.sqrt(total/160));return {level:n+1,xp:total-160*n*n,next:160*(2*n+1),total};}
export function atmosphere(state){const seen=new Set();let inside=0,garden=0;for(const f of state.interior.furniture){if(f.x==null||f.y==null||seen.has(f.uid))continue;seen.add(f.uid);inside+=FURNITURE[f.defId]?.ambience||0;}for(const f of state.outdoor?.items||[])if(f.x!=null&&f.y!=null)garden+=FURNITURE[f.id]?.ambience||4;const exterior={original:0,blossom:6,salon:12}[state.exterior?.theme]||0;return Math.min(100,inside+garden+exterior);}
export const cafeStyle=state=>{const a=atmosphere(state);return a>=60?'달빛 그랜드 카페':a>=20?'아늑한 살롱':'소박한 동네 카페';};
export const popularityEffect=state=>{const p=popularity(state);return Math.min(100,p)/100+Math.max(0,p-100)/899*.5;};
export const arrivalMultiplier=state=>(.65+popularityEffect(state)*100/70)+Math.min(1.4,(cafeProgress(state).level-1)*.07)+Math.min(.5,atmosphere(state)/160);
export const WEALTH_UNLOCKS=Object.freeze({generous:{level:4,ambience:10},tycoon:{level:8,ambience:35}});
export function wealthEligible(state,id){const rule=WEALTH_UNLOCKS[id];return !rule||(cafeProgress(state).level>=rule.level&&atmosphere(state)>=rule.ambience);}
export function wealthWeights(state){const level=cafeProgress(state).level,ambience=atmosphere(state),l=Math.min(30,level-1),a=Math.min(60,ambience);const eligible=id=>level>=WEALTH_UNLOCKS[id].level&&ambience>=WEALTH_UNLOCKS[id].ambience;return {frugal:Math.max(10,48-l),ordinary:42,generous:eligible('generous')?9+l*.8:0,tycoon:eligible('tycoon')?1+l*.55+a*.08:0};}
export function customerWealth(state,roll){const weights=wealthWeights(state);let n=roll*Object.values(weights).reduce((a,b)=>a+b,0);for(const [id,w]of Object.entries(weights)){n-=w;if(n<0)return id;}return 'ordinary';}
export const takeawayChance=state=>Math.min(.32,.12+(cafeProgress(state).level-1)*.008);
export function menuWeight(state,visit,m,level){
 if(m.nominationOnly && (visit?.kind!=='nomination'||visit.acceptAt==null))return 0;
 if(m.nominationOnly)return ['generous','tycoon'].includes(visit.wealthId)?(visit.wealthId==='tycoon'?18:5):0;
 if(visit?.kind==='takeaway' && m.cookMs>22000)return 0;
 const grade={frugal:0,ordinary:1,generous:2,tycoon:3}[visit?.wealthId]??1;
 const simple=['americano','fortune_latte','starlight_tea','flower_cookie'].includes(m.id);
 if((level??cafeProgress(state).level)<=2)return simple?16:1;
 return simple?Math.max(1,10-grade*3):Math.max(1,grade*(m.price/80));
}

export const priceScale=state=>longStory(state)?menuScale(state):Math.pow(quarterly(state)?TEMP.WEEKLY_MENU.growth:TEMP.CAFE_PRICE_GROWTH,Math.min(25,cafeProgress(state).level)-1);
// 60초를 채워 지명료를 받은 접대도 단골 실적에 포함한다. 연이 경험치는 음식 전달만 센다.
export function serviceCredit(delivered,hostings=[]){
 const completed=hostings.filter(h=>h.hostFee>0).length;
 return Math.min(YEONI_GROWTH.shiftCap,delivered+completed*TEMP.WEEKLY_MENU.hostService);
}
// 이전 주간 저장은 남아 있는 결산 기록을 이용한다. 마감 원장은 다시 쓰지 않는다.
export function regularService(state){
 return state.stats.regularService??Object.values(state.ledger.settlements||{}).reduce(
  (sum,s)=>sum+serviceCredit(s.growth?.delivered??s.servedCount??0,s.hostings),0);
}
export function menuScale(state){
 if(!quarterly(state))return priceScale(state);
 const level=Math.min(25,cafeProgress(state).level);
 const {growth,softLevel,lateStep,loyaltyScale,loyaltyPower}=longStory(state)?TEMP.FIVE_YEAR_MENU:TEMP.WEEKLY_MENU;
 const tier=growth**(Math.min(level,softLevel)-1)*(1+Math.max(0,level-softLevel)*lateStep);
 const progress=Math.min(1,regularService(state)/((state.calendar.totalTurns||TEMP.CALENDAR.TOTAL_TURNS)*YEONI_GROWTH.shiftCap));
 return tier+loyaltyScale*progress**loyaltyPower;
}
export function menuPrice(state,menu){
 const scale=menuScale(state);
 // 고가 메뉴의 기본가를 넘는 차액은 완만하게 키워 희귀 차 한 잔에 매출·팁이 쏠리지 않게 한다.
 const curve=longStory(state)?TEMP.FIVE_YEAR_MENU:TEMP.WEEKLY_MENU;
 const premium=quarterly(state)?Math.max(0,menu.price-curve.basePrice):0;
 return Math.min(Number.MAX_SAFE_INTEGER,Math.round((menu.price-premium)*scale+premium*Math.sqrt(scale)));
}

// 단계명은 표시용 파생값이며 기존 평판·분위기 효과를 바꾸지 않는다.
const SCORE_STAGES={reputation:{cuts:[0,40,70],names:['새로 문 연 카페','동네 단골집','소문난 카페'],cap:999},atmosphere:{cuts:[0,20,60],names:['소박한 공간','아늑한 쉼터','감성 명소'],cap:100}};
export function scoreStage(kind,raw){
 const d=SCORE_STAGES[kind];if(!d)throw Error('없는 카페 지표');
 const value=Math.min(d.cap,Math.max(0,Number.isFinite(raw)?raw:0));
 const index=d.cuts.reduce((found,cut,i)=>value>=cut?i:found,0),next=d.cuts[index+1]??null;
 return {value,level:index+1,name:d.names[index],nextName:d.names[index+1]??null,next,remaining:next==null?0:next-value,progress:next==null?1:(value-d.cuts[index])/(next-d.cuts[index])};
}
