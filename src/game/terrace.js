// 정원 옆 전용 테라스. 실내·기존 정원 가구 좌표를 바꾸지 않는 독립 확장이다.
import {TEMP} from '../config/balance.temp.js';
import {DEST1NOVA_MEMBERS} from '../data/dest1nova-profiles.js';
import {activeBranch} from './branches.js';
import {longStory} from './term.js';
export const terraceLevel=s=>Math.max(0,Math.min(TEMP.TERRACE.COSTS.length,Math.floor(s.outdoor?.terraceLevel||0)));
export const allMembersJoined=s=>DEST1NOVA_MEMBERS.every(m=>s.roster[m.id]&&s.roster[m.id].usableFrom<=s.day);
export const terraceSeats=s=>terraceLevel(s)*TEMP.TERRACE.SEATS_PER_LEVEL;
export function terraceOffer(s){const level=terraceLevel(s);return level<TEMP.TERRACE.COSTS.length?{level:level+1,cost:TEMP.TERRACE.COSTS[level],seats:(level+1)*TEMP.TERRACE.SEATS_PER_LEVEL}:null;}
export function performanceVenueLock(s){
 if(longStory(s)){
  const ready=id=>s.roster[id]?.usableFrom<=s.day;
  if(!ready('neo')||!DEST1NOVA_MEMBERS.some(m=>m.id!=='neo'&&ready(m.id)))return '네오와 데스티노바 동료 한 명이 모이면 듀엣으로 시작해요';
 }else if(!allMembersJoined(s))return '데스티노바 다섯 멤버가 모두 합류한 뒤 공연할 수 있어요';
 if(!terraceLevel(s))return '영업 준비 때 외부 공연 테라스를 먼저 지어 주세요';
 return '';
}
export function expandTerrace(s,cmd){
 if(s.mode!=='prep')return {ok:false,reason:'테라스는 영업 준비 중에 확장할 수 있어요'};
 const current=terraceLevel(s);
 if(Number.isInteger(cmd.level)&&cmd.level>=1&&cmd.level<=current)return {ok:true,duplicate:true};
 const offer=terraceOffer(s);
 if(!offer||cmd.level!==offer.level||!cmd.confirmed)return {ok:false,reason:'확장 단계와 비용을 확인해 주세요'};
 if(s.gold<offer.cost)return {ok:false,reason:'테라스 확장 골드가 부족해요'};
 s.gold-=offer.cost;
 s.outdoor??={level:0,items:[],floor:'grass',floors:['grass'],draft:null};
 s.outdoor.terraceLevel=offer.level;
 s.ledger.rewards[`terrace:${activeBranch(s)}:${offer.level}`]={gold:offer.cost};
 return {ok:true,...offer};
}
