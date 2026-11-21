import {hostFeeQuote} from '../game/host-fees.js';
import {stageCheck,stageActive} from '../game/fans.js';
import {catCafeActive,catCafeUnlocked,CAT_CAFE_RANK} from '../game/cat-cafe-rules.js';
import {bondRank} from '../data/bonds.js';
import {personName} from '../game/state.js';
import {assetIcon} from './asset-html.js';
import {btn,esc} from './dom.js';
export function hostDeskHtml(s){
 if(!s.hostbar.open)return '';
 if(s.mode==='prep')return `<div class="host-desk host-prep"><b>${s.meta.hostDemo?'호스트 체험 카페':'호스트 카페'}</b><span>${s.meta.hostDemo?'멤버가 미리 합류한 체험 · 호스트 최대 3명':'지명 손님을 맞을 동료를 준비해요'}</span>${btn({action:'sheet.open',args:{sheet:'staffing'},label:'배치'})}${btn({action:'sheet.open',args:{sheet:'outfits'},label:'의상'})}${btn({action:'terrace.open',label:'외부 테라스'})}</div>`;
 if(s.mode!=='shift')return '';
 const stage=stageCheck(s).ok||stageActive(s)?btn({action:'terrace.open',cls:'host-stage'+(stageActive(s)?' active':''),label:`<span><b>${stageActive(s)?'야외 공연 보러 가기':'🎤 야외 무대로'}</b><small>${stageActive(s)?`×${s.stage.power} · ${Math.max(0,Math.ceil((s.stage.activeUntil-s.shift.elapsedMs)/1000))}초`:'영업 종료 후 · 행동력 1'}</small></span>`}):'';
 const visits=Object.values(s.visits).filter(v=>v.kind==='nomination'&&!v.settled&&Object.values(s.customers).some(c=>c.visitId===v.id&&['requesting','hosted'].includes(c.state)));
 visits.sort((a,b)=>Number(b.help?.some(h=>h.status==='open'))-Number(a.help?.some(h=>h.status==='open'))||Number(a.acceptAt!=null)-Number(b.acceptAt!=null));
 return visits.length||stage?`<nav class="host-desk host-visits" aria-label="지명과 도움 요청">${stage}${visits.map(v=>{const help=v.help?.some(h=>h.status==='open'),request=v.acceptAt==null;return btn({action:'sheet.open',args:{sheet:'table',no:v.tableNo},cls:help?'host-sos':request?'host-request':'',label:assetIcon('badges/'+(v.nominee==='neo'&&catCafeActive(s)?'neo_cat':v.nominee))+`<span><b>${v.tableNo}번 · ${esc(personName(s,v.nominee))}</b><small>${help?'SOS · 도움 주기':request?'지명 '+hostFeeQuote(s,v).toLocaleString()+'G':'접대 '+Math.max(0,Math.ceil((v.endAt-s.shift.elapsedMs)/1000))+'초 남음'}</small></span>`});}).join('')}</nav>`:'';
}

export function catCafeControl(s){
 if(!s.hostbar.open)return '';
 const active=catCafeActive(s),unlocked=catCafeUnlocked(s);
 return `<section class="cat-cafe-control"><b>${active?'영냥이 카페 도우미':'네오와 영냥이'}</b><p>${unlocked?'인연 Rank 8 · 스트레스가 높아도 영냥이 모습으로 서빙·정리와 지명을 도울 수 있어요.':'네오 인연 Rank '+bondRank(s,'neo')+' / '+CAT_CAFE_RANK+' · 대화로 랭크를 올리면 영냥이 카페 근무가 열려요.'}</p>${btn({action:'neo.cafeForm',disabled:!unlocked,label:active?'네오로 돌아오기':'영냥이로 돕기'})}<small>같은 동료 한 명이에요. 접대·운반 중이나 휴무에는 바꿀 수 없어요.</small></section>`;
}
