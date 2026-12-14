import {incomingLane,DEFENSE,LANE_NAMES,defenseTowers,inDefenseRange} from '../game/cafe-defense.js';
import {btn} from './dom.js';
import {assetIcon} from './asset-html.js';

function board(towers,enemies){
  const cells=[];
  for(let row=0;row<DEFENSE.rows;row++)for(let lane=0;lane<LANE_NAMES.length;lane++){
    const placed=towers.filter(t=>t.lane===lane && t.row===row);
    const covered=towers.some(t=>inDefenseRange(t,lane,row));
    const foes=enemies.filter(e=>e.lane===lane && e.row===row);
    const danger=foes.length>0 && row>=DEFENSE.rows-2;
    const title=[LANE_NAMES[lane]+' 길 '+(row+1)+'칸',covered?'방어 범위':'지원 필요',...placed.map(t=>t.name),...foes.map(e=>'용역 체력 '+e.hp)].join(' · ');
    cells.push(`<div role="img" aria-label="${title}" title="${title}" class="defense-tile ${covered?'covered':''} ${danger?'breach':''}">${placed.map(t=>`<span class="defense-tower">${assetIcon('objects/'+t.art,t.name[0])}</span>`).join('')}${foes.map(e=>`<span class="defense-enemy"><span class="defense-rabbit"></span><small>${e.hp}</small></span>`).join('')}${danger?'<b class="defense-warning">!</b>':''}</div>`);
  }
  return `<div class="defense-map"><div class="defense-head">${LANE_NAMES.map(name=>`<b>${name}</b>`).join('')}</div><p>대문 ↓ 용역 진입</p><div class="defense-grid">${cells.join('')}</div><p>카페 입구</p></div>`;
}
export function towerPreview(state,id,items){
  const tower=defenseTowers(state,items).find(t=>t.id===id);
  if(!tower)return '';
  return `<div class="defense-preview"><b>${LANE_NAMES[tower.lane]} 길 · 대문에서 ${tower.row+1}번째 칸</b><small>공격 ${tower.power} · 사거리 ${tower.range}칸 · 빗금이 이 기물의 방어 범위예요.</small>${board([tower],[])}</div>`;
}
const openBattle=label=>btn({action:'sheet.open',args:{sheet:'defense'},label,cls:'defense-open'});
export function defenseHud(state){
  const d=state.shift?.defense;
  if(state.mode!=='shift'||!d)return '';
  if(d.done)return openBattle(d.won?'방어 성공 · 결과 보기':'방어 종료 · 결과 보기');
  return openBattle(`청토끼 용역 막기 · 입구 ${d.integrity}/${DEFENSE.integrity}`);
}
export function defenseSheet(state){
  const d=state.shift?.defense;
  const practice=state.shift?.gardenWatch?.practice;
  const heading=`<h2>${practice?'정원 경비 연습':'카페 방어전'}${btn({action:'sheet.close',cls:'close ghost',label:'닫기'})}</h2>`;
  if(state.mode!=='shift'||!d)return heading+'<p>지금은 카페 앞이 조용해요.</p>';
  if(d.version!==2)return heading+'<p>지난 방식의 방어전이 끝났어요. 다음 습격에 다시 만나요.</p>';
  if(d.done)return heading+`<div class="defense-summary"><b>${d.won?'입구를 지켰어요':'용역이 입구를 돌파했어요'}</b><p>저지 ${d.defeated}명 · 통과 ${DEFENSE.integrity-d.integrity}명</p><p>${d.won?(practice?'연이　입구를 지켰어! 다음엔 네오도 연습에 끼워 줄까?':`연이　영업 방해엔 별 하나야! 오늘 수고비는 ${d.reward||0}G야.`):'영냥이　가게는 열려 있다. 다음엔 빈 길부터 맡아라.'}</p></div>`;
  const cue=d.spawned<DEFENSE.count?'다음 진입 · '+LANE_NAMES[incomingLane(state.shift.day,d.spawned)]+' 길':'남은 용역 '+d.enemies.length+'명';
  const voice=d.spawned>=7?'<b>루나</b> 저기요, 줄 서실 거면 주문부터요!':d.spawned>=4?'<b>네오</b> 종을 울려. 쟁반 말고, 경계 종.':null;
  const cooldown=Math.max(0,Math.ceil(((d.tapAt||0)-state.shift.elapsedMs)/1000));
  const support=LANE_NAMES.map((name,lane)=>btn({action:'defense.repel',args:{lane},disabled:state.paused||cooldown>0||!d.enemies.some(e=>e.lane===lane),label:name+' 지원'})).join('');
  return heading+`<section class="defense-alert"><div><b>입구 ${d.integrity}/${DEFENSE.integrity}</b><span>출현 ${d.spawned}/${DEFENSE.count} · 저지 ${d.defeated}명</span></div><div class="defense-story">${assetIcon('badges/cheongtokki')}<p>${voice||`<b>청토끼</b> ${practice?'저기요, 연습인데 입구를 그렇게 진심으로 막으면 제가 어떻게 들어가요?':state.calendar?.freePlay?'어머~ 그때처럼, 오늘도 입구를 지킬 수 있을까요?':'어머~ 벌써 그만큼 갚았어요? 얘들아, 저 가게 문 앞에 잠깐 서 있어 줄래요~'}`}</p></div><strong class="guard-cue">${cue}</strong>${board(defenseTowers(state),d.enemies)}<p>빗금은 자동 공격 범위예요. <b>!</b> 표시가 뜨면 입구가 가까워요.</p><div class="defense-lanes">${support}</div><small>${cooldown?`다음 지원까지 ${cooldown}초`:`지원하면 그 길의 앞선 용역에게 피해 ${DEFENSE.supportPower}을 줘요.`}</small></section>`;
}
