// TEMP: 연이의 직접 활동 성장. 기존 플레이 기록은 소급하지 않는다.
export const YEONI_GROWTH = Object.freeze({maxLevel:50, shiftCap:24, xp:{shift:1,cook:12,farm:4,talk:10,gift:6,counter:1}, revenuePerLevel:.01,revenueCap:.25,cookPerLevel:.01,cookCap:.2,checkoutPerLevel:.02,checkoutCap:.4,patiencePerLevel:.01,patienceCap:.2,reviewPerLevel:.02,reviewCap:.4});
export const yeoniThreshold=level=>12*(level-1)*level;
export function yeoniProgress(s){
 const xp=Math.max(0,Number(s.yeoniGrowth?.xp)||0);let level=1;
 while(level<YEONI_GROWTH.maxLevel&&xp>=yeoniThreshold(level+1))level++;
 return {xp,level,floor:yeoniThreshold(level),next:level<YEONI_GROWTH.maxLevel?yeoniThreshold(level+1):null,counts:s.yeoniGrowth?.counts||{}};
}
