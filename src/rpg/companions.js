import {skillsFor,skillLevel,describeSkill} from './techniques.js';
import {jobOf,badgeId} from './crew.js';
import {actors} from './board.js';
import {equipment,crafts} from './career.js';
import {pairs} from './bonds.js';
import {passive,combatLevel} from './growth.js';
import {names,ultimate} from './actions.js';
import {glyph} from './glyph.js';
import {cue} from '../audio/score.js';

const jobs={neo:'기동 · 예고 차단',yeoni:'마법 · 이동 봉쇄',luna:'회복 · 위치 조정',yun:'근접 · 방어 약화'};
const skills={
 neo:[['cut','crescent','인접한 종지기나 우두머리의 공격 예고를 끊어요.']],
 yeoni:[['bind','aura','세 칸 안의 적을 묶어요.'],['bridge','orbit','연화 나루에서 끊긴 다리를 이어요.']],
 luna:[['heal','heal','두 칸 안의 아군을 회복해요.'],['pull','bell','두 칸 떨어진 동료를 한 칸 당겨요.']],
 yun:[['break','paw','인접한 적의 방어를 낮추고 발을 묶어요.']]
};
const face=id=>id==='yun'?'yun':badgeId(actors[id]?.[1]||id);
const image=(path,cls='')=>'<img alt="" class="'+cls+'" src="assets/'+path+'.webp">';
const badge=id=>image('illustrated/badges/'+face(id));
export const gearIcons=key=>iconsFor(jobOf(key));
const iconsFor=id=>[id==='neo'||id==='yun'?'claw_glove':'crescent_wand',id==='yun'?'scale_vest':'fluff_cape','tech_charm'];
export function gearLines(g){
 const e=equipment(g);
 return ['공격 +'+e.atk+' · 기량 +'+e.skill,'방어 +'+e.def+' · HP +'+e.hp,'행운 +'+e.luck+' · 회심 +'+e.crit+'%p'];
}

// 명단 선택은 실제 출전 위치를 바꾸지 않는다. 전투 중에는 시작 시점의 장비와 인연을 표시한다.
export function companionInfo(s,id){
 const u=s.units[id],job=jobOf(id);
 if(!u||u.enemy||!Object.hasOwn(jobs,job))return null;
 const gear=s.prep.gear?.[id]||[0,0,0];
 const icons=gearIcons(id),lines=gearLines(gear);
 const links=pairs.map(pair=>{
  const list=pair.split('.');
  if(!list.includes(id))return null;
  return {id:list.find(k=>k!==id),level:s.bonds[pair]||0};
 }).filter(Boolean).sort((a,b)=>b.level-a.level);
 return {u,role:jobs[job],links,gear:crafts[id].map((name,i)=>({name,level:gear[i],line:lines[i],icon:icons[i]})),
  moves:skills[job].map(([type,icon,line])=>({name:names[type],icon,line})).concat(s.prep.growth===1?skillsFor(u).map(k=>({
   name:names[k]+' · '+(u.level>=skillLevel(k)?'습득':combatLevel(u)>=skillLevel(k)?'합동 훈련':'Lv.'+skillLevel(k)),icon:'aura',line:describeSkill(k)
  })):[]),
  finisher:[...new Set([u.finisher,ultimate(u,'attack'),...skills[job].map(([type])=>ultimate(u,type))])]};
}
import {vitality} from './vitals.js';
import {secretArt} from './secret-art.js';
function overview(s,id,battle){
 const {u,role,links,gear,moves,finisher}=companionInfo(s,id);
 const art=secretArt(s,u);
 const stats=[['공격',u.atk],['방어',u.def],['기량',u.skill],['속도',u.speed],['행운',u.luck],['이동',u.move],['사거리',u.range]];
 const line=(icon,title,copy)=>'<div class="loadout-line">'+icon+'<div><b>'+title+'</b><small>'+copy+'</small></div></div>';
 const skillIcon=k=>image('illustrated/skills/'+k);
 const resting=battle&&u.rest>=s.round;
 const status=[u.acted?'행동 완료':'행동 가능',u.bound?'묶임':'',u.guard?'방어':'',u.shield?'보호막 '+u.shield:'',u.aura?'가호':''].filter(Boolean).join(' · ');
 const imagePath=id==='yun'?'yun@yun_garden':face(id);
 return '<div class="portrait-stage" data-cast="'+id+'">'+
  '<div class="portrait-sign"><small>'+role+'</small><h2>'+u.name+'</h2></div>'+
  '<i aria-hidden="true"></i>'+image('illustrated/portraits/'+imagePath,'full-portrait')+
  '<div class="signature">'+glyph(art?'secret':'moon')+'<span><small>'+(art?'필살기 · '+(art.used?'사용 완료':'HP −'+art.cost):'회심'+(resting?' · 휴식 중':''))+'</small>'+(art?art.name:finisher.join(' · '))+'</span></div></div>'+
  '<div class="captains-book" data-page="stats"><div class="book-body"><div class="combat-book"><h3>'+glyph('flag')+'전투 능력</h3>'+
  '<div class="stat-tally"><b>Lv. '+u.level+'</b><span>EXP '+u.xp+'</span></div>'+
  (combatLevel(u)>u.level?'<div class="stat-tally">합동 훈련 <b>전장 Lv. '+combatLevel(u)+'</b></div>':'')+
  '<div class="stat-tally">HP <b>'+u.hp+' / '+u.maxHp+'</b></div>'+vitality(u,'hp-rule')+
  '<dl>'+stats.map(([n,v])=>'<div><dt>'+n+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'+
  (battle?'<p>'+(u.hp?status:'전투 이탈')+'</p>':'')+
  '<div class="mini-kit" aria-hidden="true">'+gear.map(g=>image('sprites/icons/'+g.icon)).join('')+'</div></div>'+
  '<div class="gear-book"><h3>'+glyph('forge')+'장비</h3>'+
  gear.map(g=>line(image('sprites/icons/'+g.icon),g.name+' <em>+'+g.level+'</em>',g.line)).join('')+'</div>'+
  '<div class="skill-book"><h3>'+glyph('skills')+'기술</h3>'+
  (art?line(skillIcon('crescent'),art.name+' · HP −'+art.cost,art.desc+' · 전투마다 한 번')+line(skillIcon('bolt'),'회심',finisher.join(' · ')):'')+
  moves.map(m=>line(skillIcon(m.icon),m.name,m.line)).join('')+
  line(skillIcon('luck'),u.level>=3?'특성 습득':combatLevel(u)>=3?'특성 · 합동 훈련':'Lv. 3 특성',passive[id])+'</div>'+
  '<div class="bond-book"><h3>'+glyph('heart')+'인연</h3><div class="ties">'+(!links.length?'<p>야영지 인연 대화가 없는 동료예요.</p>':'')+links.map(v=>
   '<div>'+badge(v.id)+'<span>'+actors[v.id][0]+'</span><em>Lv. '+v.level+'</em></div>').join('')+'</div></div></div>'+
  '<div class="book-tabs" role="group" aria-label="상세 항목">'+[['stats','능력'],['gear','장비'],['skill','기술'],['bond','인연']].map(([code,name])=>'<button data-page-id="'+code+'" aria-pressed="'+(code==='stats')+'">'+name+'</button>').join('')+'</div></div>';
}

export function openCompanions(dialog,{state,ids,selected,battle=false,reduce=false}){
 let current=selected,section='stats';
 const controller=new AbortController(),{signal}=controller;
 const before=document.activeElement;
 dialog.classList.add('companion-dialog');
 dialog.setAttribute('aria-label','동료 상세');
 dialog.innerHTML='<div class="companion-hall'+(reduce?' quiet':'')+'">'+
  '<div class="hall-top">'+glyph('moon')+'<h2>동료 수첩</h2><small>'+(battle?'전투 중인 부대':'다음 출전 기준')+'</small>'+
  '<button data-leave>'+glyph('cancel')+'닫기</button></div>'+
  '<div class="portrait-rail" aria-label="동료 선택" role="group">'+
  ids.map(id=>'<button data-member="'+id+'">'+badge(id)+'<span>'+state.units[id].name+'<small>Lv. '+state.units[id].level+'</small></span></button>').join('')+
  '<p>방향키로 동료 선택<br>Esc로 닫기</p></div><div class="unit-page" aria-live="polite"></div></div>';
 const rows=Array.from(dialog.querySelectorAll('[data-member]')),page=dialog.querySelector('.unit-page');
 function turnPage(key){
  section=key;
  page.querySelector('.captains-book').dataset.page=key;
  page.querySelector('.book-body').scrollTop=0;
  page.querySelectorAll('[data-page-id]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.pageId===key)));
 }
 function select(id,focus=false){
  current=id;
  for(const b of rows){
   const chosen=b.dataset.member===id;
   b.setAttribute('aria-pressed',String(chosen));b.tabIndex=chosen?0:-1;
   if(chosen&&focus){b.focus({preventScroll:true});b.scrollIntoView({block:'nearest',inline:'nearest'})}
  }
  page.dataset.id=id;page.innerHTML=overview(state,id,battle);page.scrollTop=0;turnPage(section);
 }
 dialog.addEventListener('click',e=>{
  if(e.target.closest('[data-leave]'))dialog.close();
  const key=e.target.closest('[data-page-id]')?.dataset.pageId;
  if(key)turnPage(key);
  const id=e.target.closest('[data-member]')?.dataset.member;
  if(id&&id!==current)select(id,true);
 },{signal});
 dialog.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  const delta={ArrowUp:-1,ArrowDown:1,ArrowLeft:-1,ArrowRight:1,w:-1,s:1,a:-1,d:1}[e.key];
  if(delta){
   e.preventDefault();cue('ally');
   select(ids[(ids.indexOf(current)+delta+ids.length)%ids.length],true);
  }else if(e.key==='PageDown'||e.key==='PageUp'){
   const book=page.querySelector('.book-body');
   e.preventDefault();book.scrollBy(0,book.clientHeight*.75*(e.key==='PageDown'?1:-1));
  }
 },{signal});
 dialog.addEventListener('close',()=>{
  controller.abort();
  dialog.classList.remove('companion-dialog');dialog.removeAttribute('aria-label');
  dialog.replaceChildren();if(before?.isConnected)before.focus({preventScroll:true});
 },{once:true});
 select(current);
 if(!dialog.open)dialog.showModal();
 rows[ids.indexOf(current)].focus({preventScroll:true});
 rows[ids.indexOf(current)].scrollIntoView({block:'nearest',inline:'nearest'});
}
