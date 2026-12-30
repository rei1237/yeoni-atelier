import {expedition} from './battle.js';

export const isPractice=q=>(q.get('stage')==='garden'&&q.get('practice')==='1')||
 (q.get('stage')==='river'&&q.get('practice')==='moon');

// 정식 원정의 부대·의뢰·보급·수련 기록과 무관하게 같은 조건에서 시작한다.
export function practiceBattle(moon=false,oath=2,deck=null){
 return expedition(moon?'river':'garden',{
  ...(deck&&moon&&oath===2?{deck}:{}),
  ...(moon?{oath,...(oath===2?{court:1}:{})}:{}),
  practice:1,team:['neo','yeoni','luna'],front:1,raid:1,operation:1,growth:1,
  traits:1,pace:1,campaign:1,pincer:1,pressure:1,retarget:1,pursuit:1,collection:1,secret:1,counter:1,moonRank:0
 });
}
