import {TEMP} from '../config/balance.temp.js';
import {calendarOf,turnsPerMonth} from './calendar.js';
import {hunterProgress} from './hunt-growth.js';
import {hiddenGuestQuest} from './hidden-guest.js';
import {placeLock} from './unlocks.js';
import {YUN_COMMISSION,yunQuestView} from './yun-quest.js';
import {inviteStartIdx} from '../data/companion-seasons.js';

export {inviteStartIdx};
function nextVisit(state,cond){
 const turns=turnsPerMonth(state),now=calendarOf(state.day,turns).monthIdx;
 const first=inviteStartIdx(cond),interval=TEMP.CALENDAR.RECRUIT_RETRY_MONTHS;
 const next=first+Math.max(0,Math.ceil((now-first)/interval))*interval;
 return next===now?'':(1+Math.floor(next/12))+'년차 '+calendarOf(next*turns+1,turns).month+'월';
}

// 영입 판정과 원정 수첩이 같은 사유를 표시한다. 만남이 늦어져도 이미 지난 달로 안내하지 않는다.
function questLock(s,id){
 if(id==='yun'){
  const q=yunQuestView(s);
  if(q.ready)return '';
  if(q.status==='active')return '영냥이로 사냥터 단계 보스를 쓰러뜨리고 돌아오세요.';
  const lock=placeLock(s,'gear');
  if(lock)return '무기 공방 · '+lock;
  if(q.eligible)return '무기 공방에서 윤달의 부탁을 받아 주세요.';
  return '공방 거래 '+q.gold+' / '+YUN_COMMISSION.gold+'G 또는 월정석 '+q.moonstone+' / '+YUN_COMMISSION.moonstone+'개';
 }
 if(id==='museong'){
  if(s.museongEncounter)return '';
  const level=hunterProgress(s.hunter?.xp).level;
  return level>=8?'사냥터에서 90초 동안 버텨 보세요.':'사냥 성장 Lv.'+level+' / 8 · 달성 후 90초 생존';
 }
 if(id==='seohanbi'){
  const quest=hiddenGuestQuest(s);
  return quest.ready?'':quest.steps[quest.next].text;
 }
 return null;
}

// 선행 의뢰를 먼저 마쳐도 기록은 남는다. 놓친 달을 억지로 다시 보게 하지 않는다.
export function chapterLock(s,c){
 if(s.calendar?.ended&&s.ledger.story['ending:'+s.calendar.endingId])return '';
 if(c.afterEnding)return '결말을 본 뒤';
 if(c.chapter==null)return '';
 const now=calendarOf(s.day,turnsPerMonth(s)).monthIdx;
 if(now<c.chapter)return c.year+'년차 '+c.month+'월부터';
 return now===c.chapter&&!s.ledger.story['m'+now]?'이번 달 이야기를 마친 뒤':'';
}
export function recruitLock(s,{id,condition:c}){
 const needs=[];
 const wait=chapterLock(s,c);
 if(wait)needs.push(wait);
 const quest=questLock(s,id);
 if(quest!==null)return [...needs,quest].filter(Boolean).join(' · ');
 if(c.hostOpen&&!s.hostbar?.open)needs.push('5월 호스트 카페 개업 이야기');
 if(c.month&&c.chapter==null){
  const date=nextVisit(s,c);
  if(date)needs.push(date);
 }
 if(c.neoAffinity>(s.affinity?.neo||0))needs.push('네오 인연 '+(s.affinity?.neo||0)+' / '+c.neoAffinity);
 if(c.debtFree&&s.debt>0)needs.push('인수 빚 완납');
 if(!(s.gold>=(c.wealth||0)))needs.push('보유금 '+Number(c.wealth||0).toLocaleString('ko-KR')+'G');
 if(!(s.stats.shiftsCompleted>=c.shiftsCompleted))needs.push('정규 영업 '+c.shiftsCompleted+'회');
 if(!(s.stats.repayCount>=c.repaidAtLeast))needs.push('상환 '+c.repaidAtLeast+'회');
 return needs.join(' · ');
}
