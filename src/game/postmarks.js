import {longStory} from './term.js';

// 석 달 동안의 차이만 센다. 옛 기록, 연습전, 후일담은 도장에 소급하지 않는다.
const themes=[
 ['첫 창가','harvest',2,12],['등불을 따라','hunt',1,16],['저녁 초대장','host',3,20],['제빵실의 노래','song',1,22],
 ['작은 파수꾼','guard',1,22],['강 건너 안부','quest',1,24],['바구니 두 개','harvest',10,25],['눈길의 동행','hunt',2,26],
 ['강둑의 우편함','harvest',12,27],['도깨비 우체부','hunt',2,28],['열두 번째 의자','host',8,29],['난롯가 합창단','song',1,30],
 ['멈춰 선 나룻배','quest',1,31],['물에 번진 이름','guard',2,32],['달빛 시장','harvest',16,33],['빈집의 등불','hunt',3,34],
 ['돌아오는 표','host',12,35],['강 위의 무대','song',2,36],['밤을 지키는 사람','guard',3,37],['보내는 이','quest',2,38]
];
const labels={harvest:'농장 수확',hunt:'사냥에서 보스 처치',host:'지명 접대 완료',song:'정식 공연 마치기',guard:'마을 방어 승리',quest:'새 주민 의뢰 정산'};
const quarters=['봄','여름','가을','겨울'];
export const stampCount=state=>Object.values(state.calendar?.postmarks||{}).filter(x=>x.route).length;
const metric=(s,key)=>{
 const ledger=s.ledger.rewards;
 switch(key){
 case 'harvest':return s.farm.harvests||0;
 case 'hunt':return s.stats.huntBosses||0;
 case 'host':return Object.values(s.ledger.settlements).reduce((n,b)=>n+(b.hostings||[]).filter(h=>h.hostFee>0).length,0);
 case 'song':return Object.keys(ledger).filter(k=>k.startsWith('performance:')).length;
 case 'guard':return Object.keys(ledger).filter(k=>k.startsWith('defense:')||k.startsWith('tactics:')&&ledger[k].won&&!ledger[k].practice).length;
 case 'quest':return Object.keys(ledger).filter(k=>k.startsWith('defense-request:')).length;
 }
};
export function dispatchLetter(s,month){
 if(!longStory(s)||s.calendar.ended||month%3)return;
 const i=month/3,theme=themes[i];
 if(!theme||s.calendar.letter?.i===i||s.calendar.postmarks?.[i])return;
 s.calendar.letter={i,served:s.stats.served,side:metric(s,theme[1])};
}
export function currentLetter(s){
 const letter=s.calendar?.letter;
 if(!longStory(s)||!letter||s.calendar.ended)return null;
 const {i}=letter,[name,key,goal,pace]=themes[i],days=s.calendar.turnsPerMonth*3;
 const side=metric(s,key)-letter.side,served=s.stats.served-letter.served,target=days*pace;
 return {i,name,label:labels[key],goal,side,served,target,when:(1+Math.floor(i/4))+'년차 '+quarters[i%4],
  left:(i+1)*days-s.day+1,route:side>=goal?key:served>=target?'cafe':null};
}
export function postLetter(s){
 if(!longStory(s)||!s.calendar.letter||(s.day-1)%(s.calendar.turnsPerMonth*3)!==0)return;
 const page=currentLetter(s);
 if(!page||page.left!==0)return;
 (s.calendar.postmarks??={})[page.i]??={name:page.name,when:page.when,route:page.route};
 delete s.calendar.letter;
}
export const stampLabel=route=>route==='cafe'?'카페 서빙':Object.hasOwn(labels,route)?labels[route]:'보내지 못한 편지';
