import {defenseOpen} from '../game/interference.js';
import {yeoniProgress} from '../data/yeoni-level.js';
import {districts} from '../game/route-gifts.js';
import {fieldOrder,episode} from './episodes.js';
import {chapterOf} from './road.js';
export const routes=[
 {start:1,level:4,shifts:4},{start:13,level:6,shifts:10},
 {start:25,level:8,shifts:16},{start:39,level:10,shifts:22}
];
export const zoneOf=id=>chapterOf(episode(id).number);
// 카페를 새로 시작해도 기기에 남은 원정은 지우지 않는다. 방해 사건 뒤 다시 이어 간다.
// 별도 카페가 없는 옛 원정은 계속 열 수 있다.
export const awaitingStory=s=>!!s&&!defenseOpen(s);
function storyStep(s){
 if(!s?.hostbar?.open)return '5월에 호스트 카페 열기';
 if(!s.repaidTotal)return '인수 빚 일부 갚기';
 return '영업 준비에서 청토끼의 방해 사건 보기';
}
export function trained(s,zone){
 const {level,shifts}=routes[zone];
 return yeoniProgress(s||{}).level>=level&&s?.stats?.shiftsCompleted>=shifts;
}
export function routeAccess(s,wins={},zone=0){
 const {start,level,shifts}=routes[zone],actual=yeoniProgress(s||{}).level,count=s?.stats?.shiftsCompleted||0;
 const saved=fieldOrder.some((k,i)=>i>=start-1&&wins[k]);
 const unmet=[];
 if(!defenseOpen(s))unmet.push(storyStep(s));
 if(actual<level)unmet.push('연이 Lv.'+level+' (현재 '+actual+')');
 if(count<shifts)unmet.push('영업 '+shifts+'회 (현재 '+count+'회)');
 if(zone&&!wins[fieldOrder[start-2]])unmet.push((start-1)+'전 승리');
 return {open:saved&&!awaitingStory(s)||!unmet.length,name:districts[zone],hint:unmet.join(' · '),level,shifts};
}
export function fieldLock(s,wins,id){
 const rule=routeAccess(s,wins,zoneOf(id));
 if(!rule.open)return rule.hint;
 if(wins[id])return '';
 const missing=fieldOrder.slice(0,episode(id).number-1).find(k=>!wins[k]);
 return missing?episode(missing).number+'전부터 차례로 승리해 주세요.':'';
}
