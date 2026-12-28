import {btn,esc} from './dom.js';
import {recruitView,inviteStartIdx} from '../game/economy.js';
import {chapterLock} from '../game/recruitment.js';
import {calendarOf,turnsPerMonth} from '../game/calendar.js';
import {hiddenGuestQuest} from '../game/hidden-guest.js';
import {hunterProgress} from '../game/hunt-growth.js';
import {yunQuestView,YUN_COMMISSION} from '../game/yun-quest.js';
import {placeLock} from '../game/unlocks.js';
import {TEMP} from '../config/balance.temp.js';
import {pioneers,extraHeroes} from '../rpg/crew.js';

// 원정에 처음부터 함께하는 연이, 영냥이, 루나 자매와 이야기로 합류하는 동료를 구별한다.
const cast=new Set([...pioneers,...extraHeroes]);
const number=n=>n.toLocaleString('ko-KR');
export const canJoinExpedition=id=>cast.has(id);
export function invitationCount(s){
 return recruitView(s).filter(r=>!r.devOnly&&r.status==='available').length;
}
export function invitationButton(s,count=invitationCount(s)){
 const title=count?'초대장 '+count+'통':'동료 초대장';
 const detail=count?(s.mode==='prep'?'지금 만날 수 있어요':'영업을 마치고 만나요'):'다음 만남과 합류 조건';
 return btn({action:'sheet.open',args:{sheet:'invitations'},cls:'invitation-link'+(count?' mail-ready':''),
  label:'<span aria-hidden="true" class="letter-seal"></span><span><b>'+title+'</b><small>'+detail+'</small></span><span aria-hidden="true">〉</span>'});
}
const walk=(id,label)=>btn({action:'visit.walk',args:{id},label});
const special=new Set(['yun','museong','seohanbi']);
// 영입 가능 여부는 recruitView에서만 읽는다. 달력은 다음 기회와 재방문 안내에만 쓴다.
function calendarHint(s,condition){
 const first=inviteStartIdx(condition),turns=turnsPerMonth(s),now=calendarOf(s.day,turns).monthIdx;
 const interval=TEMP.CALENDAR.RECRUIT_RETRY_MONTHS;
 const next=first+Math.max(0,Math.ceil((now-first)/interval))*interval;
 const month=calendarOf(next*turns+1,turns).month;
 const date=condition.chapter!=null&&next>now?condition.year+'년차 '+condition.month+'월':next===now?'이번 달':(next-now)+'개월 뒤 · '+month+'월';
 return {next,date,repeated:now>first};
}
function details(s,row,quest){
 const {id,condition:c}=row;
 const canWalk=s.mode==='prep';
 const wait=chapterLock(s,c);
 if(c.afterEnding)return {note:(wait?wait+' · ':'')+(s.debt>0?'인수 빚 완납 · ':'')+'보유금 '+number(c.wealth)+'G 모으기 · 현재 '+number(s.gold)+'G'};
 if(wait&&special.has(id)&&(id==='yun'?yunQuestView(s).ready:id==='museong'?s.museongEncounter:quest.ready))
  return {note:'약속을 지켰어요. '+wait+' 초대장을 열 수 있어요.'};
 if(id==='yun'){
  const q=yunQuestView(s),active=q.status==='active',where=active?'hunt':'gear',lock=placeLock(s,where);
  const note=active?'영냥이로 단계 보스를 물리치고 돌아오세요.':lock?'무기 공방은 '+lock:q.eligible?'무기 공방에서 윤달의 부탁을 받아 주세요.':
   '공방에서 장비를 사거나 강화해요. 거래액 '+number(q.gold)+' / '+number(YUN_COMMISSION.gold)+'G 또는 월정석 '+q.moonstone+' / '+YUN_COMMISSION.moonstone+'개';
  return {note,button:canWalk&&!lock?walk(where,active?'사냥터로':'공방으로'):''};
 }
 if(id==='museong'||id==='seohanbi'){
  const level=hunterProgress(s.hunter.xp).level;
  const note=id==='seohanbi'?quest.steps[quest.next]?.text:
   level>=8?'사냥에서 90초 동안 버텨 보세요.':'영냥이를 사냥 성장 Lv.8까지 키우고 90초 동안 버텨 보세요. 지금은 Lv.'+level+'이에요.';
  return {note,button:canWalk&&!placeLock(s,'hunt')?walk('hunt','사냥터로'):''};
 }
 if(c.debtFree)return {note:(s.debt>0?'인수 빚을 모두 갚고 ':'')+'보유금 '+number(c.wealth)+'G 모으기 · 현재 '+number(s.gold)+'G'};
 const needs=[];
 if(c.hostOpen&&!s.hostbar.open)needs.push('5월 호스트 카페 개업 이야기');
 if(c.neoAffinity)needs.push('네오 인연 '+(s.affinity.neo>=c.neoAffinity?c.neoAffinity+' 달성':s.affinity.neo+' / '+c.neoAffinity));
 if(c.shiftsCompleted)needs.push('영업 '+s.stats.shiftsCompleted+' / '+c.shiftsCompleted+'회');
 if(c.repaidAtLeast)needs.push('상환 '+s.stats.repayCount+' / '+c.repaidAtLeast+'회');
 return {note:needs.join(' · ')||'마을에서 초대장이 도착해요.'};
}
export function invitationRows(s){
 const quest=hiddenGuestQuest(s);
 return recruitView(s).filter(r=>!r.devOnly&&(r.id!=='seohanbi'||quest.revealed||r.condition.chapter!=null&&!chapterLock(s,r.condition))).map(r=>{
  const joined=r.status==='recruited',ready=r.status==='available',sealed=r.id==='seohanbi';
  const when=(!special.has(r.id)||r.condition.chapter!=null)&&r.condition.month?calendarHint(s,r.condition):null;
  const name=joined||['yun','museong'].includes(r.id)?r.name:sealed?'붉은 봉인의 손님':r.meetEvent.title.replace(/^\d+월\s*·\s*/,'');
  const stamp=joined?'함께하는 중':ready?(when?.repeated?'다시 온 초대장':'도착한 초대장'):r.condition.afterEnding?'후일담':when?.date||'만남 조건';
  if(joined)return {...r,name,stamp,when,note:canJoinExpedition(r.id)?'원정 편성 가능':'카페 근무 가능'};
  if(ready)return {...r,name,stamp,when,
   button:s.mode==='prep'?btn({action:'recruit.event',args:{id:r.id},cls:'primary',title:name+' · 이야기 보기',label:sealed?'봉인 열기':'이야기 보기'}):''};
  return {...r,name,stamp,when,...details(s,r,quest)};
 });
}
export function invitationBook(s,joinedId,portrait){
 const rows=invitationRows(s),joined=rows.filter(r=>r.status==='recruited'),recent=joined.find(r=>r.id===joinedId);
 const ready=rows.filter(r=>r.status==='available');
 const locked=rows.filter(r=>r.status==='locked').sort((a,b)=>(a.when?.next??Infinity)-(b.when?.next??Infinity));
 const nextBond=locked.find(r=>r.condition.neoAffinity>s.affinity.neo);
 if(nextBond&&s.mode==='prep')nextBond.button=btn({action:'world.companion',args:{id:'neo'},label:'네오와 인연 쌓기'});
 const row=r=>'<li class="mail-item '+r.status+'"><div><small>'+esc(r.stamp)+'</small><b>'+esc(r.name)+'</b>'+(r.note?'<p>'+esc(r.note)+'</p>':'')+'</div>'+(r.button||'')+'</li>';
 const section=(title,items)=>items.length?'<h3>'+title+' · '+items.length+'</h3><ul>'+items.map(row).join('')+'</ul>':'';
 const interval=TEMP.CALENDAR.RECRUIT_RETRY_MONTHS;
 const retry=interval===1?'다음 달':interval+'개월 뒤';
 const reminder=[...ready,...locked].some(r=>r.when)?'<p class="mail-note">'+(s.calendar.edition==='five'?'첫 만남의 달부터 언제든 초대할 수 있어요. 미리 마친 부탁과 사냥 기록도 남아요.':'정기 초대장을 놓치면 '+retry+'에 다시 와요. 개업과 인연 조건을 채우면 편지를 열 수 있어요.')+'</p>':'';
 const welcome=recent?'<div class="mail-welcome">'+portrait(recent.id)+'<div><b>'+esc(recent.name)+' 합류</b><p>'+(canJoinExpedition(recent.id)?'다음 원정을 준비할 때 편성에 넣을 수 있어요.':'다음 영업부터 카페에서 함께 일해요.')+'</p></div></div>':'';
 const all=joined.filter(r=>canJoinExpedition(r.id));
 const names=all.map(r=>esc(r.name)).join(' · ');
 return '<article class="invitation-book" data-key="invitations">'+welcome+
  section(s.mode==='prep'?'이야기를 마치면 합류해요':'영업을 마치고 만나요',ready)+
  reminder+
  section('다음 만남',locked)+
  (names?'<h3>원정에 합류한 동료 · '+all.length+'</h3><p>'+names+'</p>':'')+
  btn({action:'sheet.open',args:{sheet:'companions'},cls:'mail-back',label:'동료와 인연 보기'})+'</article>';
}
