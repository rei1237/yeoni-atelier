import {dateKey,parseDate} from './fortune.js';

// TEMP · 수첩의 대아르카나 순서. 개인 생일과 카드 번호 대신 게임 효과 하나만 보관한다.
const effects={
 heart:{label:'전원 최대 체력 +2',hp:2},
 focus:{label:'전원 필살 +3%p',crit:3},
 breeze:{label:'첫 턴 전원 이동 +1',move:1},
 harvest:{label:'전원 최대 체력 +3',hp:3,bright:true},
 light:{label:'전원 공격 +1',atk:1,bright:true},
 stars:{label:'전원 필살 +5%p',crit:5,bright:true},
};
const arcana=[
 'breeze','focus','focus','harvest','heart','heart','harvest','breeze','light','focus','stars',
 'focus','heart','breeze','heart','focus','heart','stars','focus','light','breeze','harvest'
];
export const charmFor=index=>Number.isInteger(index)?effects[arcana[index]]:undefined;
export const charmDay=(now=new Date())=>dateKey({y:now.getFullYear(),m:now.getMonth()+1,d:now.getDate()});
export const charmEffect=id=>Object.hasOwn(effects,id)?effects[id]:null;
export function charmToday(s,day){
 const mark=s?.fortuneCharm;
 return mark&&mark.day===day?charmEffect(mark.id):null;
}
export function keepCharm(s,cmd){
 if(!s.meta?.devData||!s.ledger.story['ev:fortune']||s.mode!=='prep'||s.activity||s.paused||s.interior?.draft)
  return {ok:false,reason:'영업 준비 중에 운세 수첩을 펼쳐 주세요.'};
 if(!parseDate(cmd.day)||!charmFor(cmd.index))return {ok:false,reason:'오늘의 카드를 다시 확인해 주세요.'};
 if(s.fortuneCharm?.day>=cmd.day)return {ok:false,reason:'오늘은 이미 부적을 골랐어요.'};
 s.fortuneCharm={day:cmd.day,id:arcana[cmd.index]};
 return {ok:true};
}
