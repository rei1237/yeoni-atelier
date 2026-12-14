import {cafeCapacity,assignedHosts} from '../game/capacity.js';
import {usableHosts,personName} from '../game/state.js';
import {btn,esc} from './dom.js';
import {assetIcon} from './asset-html.js';

// 원정에서 방문하는 근무표도 카페 엔진의 실제 배치 가능 명단만 표시한다.
export function visitStaffing(state){
 const c=cafeCapacity(state), team=assignedHosts(state);
 const editing=state.interior.draft||state.outdoor?.draft;
 const lock=state.mode!=='prep'?'다음 영업 준비 때 배치를 바꿀 수 있어요.':editing?'꾸미기를 마친 뒤 배치를 바꿔 주세요.':'';
 const full=team.length>=c.hostSlots;
 const face=id=>id==='yeoni'?'<i aria-hidden="true" class="keeper"></i>':assetIcon('portraits/'+id,assetIcon('badges/'+id));
 const hosts=usableHosts(state).map(id=>{
  const on=team.includes(id), why=lock||(!on&&full?'다른 동료를 대기로 바꿔 자리를 비워 주세요.':'');
  const label=on?'대기로 전환':'함께 일하기';
  return `<li>${face(id)}<span><b>${esc(personName(state,id))}</b><small>${on?'배치됨':'대기 중'}${state.dayOff?.[id]?' · 휴무 예정':''}</small></span>
    ${btn({action:'staffing.select',args:{id},disabled:!!why,cls:on?'':'primary',title:why||personName(state,id)+' '+label,label})}</li>`;
 }).join('');
 const posts=[['yeoni','계산'],['luna','홀'],['luna_sis','주방']];
 return `<article class="visit-sheet rota" data-key="staffing">
  <h2>직원 배치${btn({action:'sheet.close',label:'✕',title:'닫기',cls:'close ghost'})}</h2>
  <div class="rota-core">${posts.map(([id,job])=>`<div><i class="shift-portrait ${id}" aria-hidden="true"></i><b>${esc(personName(state,id))} <small>· ${state.dayOff?.[id]?'휴무 예정':job}</small></b></div>`).join('')}</div>
  <h3>함께할 동료 <small>배치 ${team.length} / ${c.hostSlots}</small></h3>
  <ul class="staffing-list">${hosts||'<li>영입한 동료의 활동이 열리면 함께할 수 있어요.</li>'}</ul>
  <p class="small" role="status">${lock||(full?'다른 동료를 부르려면 먼저 한 명을 대기로 바꿔 주세요.':'다음 영업부터 함께해요. 대기 중에도 인연은 그대로예요.')}</p>
  <details><summary>가게 수용량 · 사용 가능한 좌석 ${c.seats}개</summary>
   <p>바닥 ${c.tiles}칸 · 직원 ${team.length+3} / ${c.staffSlots}명<br>좌석 ${c.seats} / ${c.tableLimit} · 포장 ${c.takeawayLimit}명<br>설비당 ${c.stationSlots}건 · 픽업 ${c.traySlots}칸</p></details>
  ${btn({action:'sheet.open',args:{sheet:'companions'},label:'동료와 인연 · 휴무 정하기'})}
 </article>`;
}
export function staffingSheet(state){const c=cafeCapacity(state),selected=assignedHosts(state);return `<h2>직원 배치${btn({action:'sheet.close',label:'닫기',cls:'close ghost'})}</h2><p>열린 바닥 ${c.tiles}칸 · 직원 ${selected.length+3}/${c.staffSlots}명</p><p class="small">연이·루나·루나 언니는 기본 출근해요. 영입한 호스트는 카페마다 최대 3명까지 배치해요.</p><p>좌석 ${c.seats} / 최대 ${c.tableLimit} · 포장 ${c.takeawayLimit}명<br>설비당 ${c.stationSlots}건 · 픽업 ${c.traySlots}칸</p><div class="staffing-list">${usableHosts(state).map(id=>`<div class="row"><span class="grow">${esc(personName(state,id))}</span>${btn({action:'staffing.select',args:{id},disabled:state.mode!=='prep',cls:selected.includes(id)?'on':'',label:selected.includes(id)?'배치됨 · 대기로':'대기 · 배치하기'})}</div>`).join('')}</div><p class="small">배치 변경은 다음 영업에 적용돼요. 영업 중 전환할 수 없으며, 대기 동료의 영입·인연은 그대로 보존돼요.</p>`;}
