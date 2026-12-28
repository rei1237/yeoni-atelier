import {riverBudget,riverOpen,riverProjects} from '../game/riverside.js';
import {assetIcon} from './asset-html.js';
import {btn,esc} from './dom.js';

const gold=n=>n.toLocaleString('ko-KR')+'G';
export function riverLink(s){
 if(!riverOpen(s))return '';
 const count=riverProjects(s).filter(p=>p.canBuy).length;
 return btn({action:'sheet.open',args:{sheet:'riverside'},cls:'river-link',
  label:assetIcon('objects/moon_lamp')+'강마을 복원'+(count?' · 공사 가능 '+count+'곳':'')});
}
export function riverSheet(s){
 if(!riverOpen(s))return '<p>2년차 봄 이야기를 읽으면 마을과 함께 공사를 시작할 수 있어요.</p>';
 const {available,reserve}=riverBudget(s);
 const projects=riverProjects(s);
 const complete=projects.every(p=>p.rank===p.max);
 const rows=projects.map(p=>{
  const progress=Array.from({length:p.max},(_,i)=>'<i'+(i<p.rank?' class="lit"':'')+'></i>').join('');
  return `<section class="river-project" data-key="${p.id}">
   <header><span>${assetIcon(p.icon)}</span><div><h3>${p.name}</h3><div class="river-rank">${progress}<b>${p.rank} / ${p.max}</b></div></div></header>
   ${p.scene?'<p>'+esc(p.scene)+'</p>':''}
   ${p.effect?'<p><b>현재</b> '+esc(p.effect)+'</p>':''}
   ${p.next?'<p><b>다음</b> '+esc(p.next)+'</p>':''}
   ${p.cost?btn({action:'river.restore',args:{id:p.id,level:p.level},disabled:!p.canBuy,cls:p.canBuy?'primary':'',label:gold(p.cost)+' · '+(p.canBuy?'복원하기':p.reason)}):'<strong>복원 완료</strong>'}
  </section>`;
 }).join('');
 return `<article class="river-plans">
  <p>${complete?'저편 마을에서 불빛으로 답해 왔어. 우리 가게 불도 조금 더 켜 두자.':'해마다 봄이면 마을에서 다음 도면을 보내 와요. 먼저 고칠 곳을 골라 보세요.'}</p>
  <div class="river-funds"><span>공사에 쓸 수 있는 골드</span><b>${gold(available)}</b></div>
  <div class="river-rows">${rows}</div>
  <details><summary>남겨 둘 비용 · ${gold(reserve)}</summary>
   <p>보유 골드 ${gold(s.gold)}에서 이번 분기 상환액, 이달 이자, 아직 주지 않은 급여, 운영 대출 원금과 재료비를 빼고 계산해요. 공사비는 직접 확정할 때만 나가요.</p>
  </details>${btn({action:'sheet.open',args:{sheet:'debt'},label:'상환 장부 보기'})}
 </article>`;
}

export function riverConfirmation(s,id,level,onConfirm){
 const plan=riverProjects(s).find(p=>p.id===id&&p.level===level&&p.canBuy);
 if(!plan)return null;
 return {title:plan.name+' '+level+'단계 공사를 시작할까요?',yesLabel:'공사 확정',
  text:plan.next+' · 공사비 '+gold(plan.cost)+' · 남는 골드 '+gold(s.gold-plan.cost),onYes:onConfirm};
}
