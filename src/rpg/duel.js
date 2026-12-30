import {techniqueNames,describeSkill} from './techniques.js';
import {statNames,passive} from './growth.js';
import {fields} from './fields.js';
import {ASSETS,imageFor,hdImageFor} from '../render/assets.js';
import {badgeId,costumedBoss} from './crew.js';
import {motionRow} from './motion.js';
import {drawClash} from './duel-canvas.js';
import {revealSecret,secretSummary} from './secret-stage.js';

if(typeof document!=='undefined'){
 const style=document.createElement('link');
 style.rel='stylesheet';style.href=new URL('./duel.css',import.meta.url);
 document.head.append(style);
}

const portrait=u=>'<img alt="" src="assets/illustrated/portraits/'+(u.id==='yun'?'yun':badgeId(u.form))+'.webp">';
// 원화가 좌우로 같은 솔브와 레이븐은 공연과 마찬가지로 의상으로 구분한다.
function secretPortrait(u){
 if(u.id==='solv')return portrait({...u,form:'solv@solv_garden'});
 const key=u.id==='yun'?'yun':u.form;
 const sheet=ASSETS.talking[key];
 if(!sheet||sheet.columns!==4)return portrait(u);
 return '<img class="speaking" alt="" src="'+sheet.path+'" data-voice="'+key+'">';
}
export function secretCutIn(flash,unit,art,quiet){
 const scene=revealSecret(flash,unit,art,secretPortrait,quiet);
 const face=flash.querySelector('.speaking');
 if(face)face.onerror=()=>{if(face.isConnected)face.outerHTML=portrait(unit)};
 return scene;
}
const lines={
 neo:['다음엔 내 뒤에 숨지 않아도 되겠군.','그래도 위험하면 불러라. 들린다.'],
 yeoni:['꿀악! 아까보다 지팡이가 가벼워졌어!','오늘의 나한테는 별 다섯 개야!'],
 luna:['언니, 봤지? 별빛이 내 화살을 쫓아왔어!','다들 무사해서 정말 다행이야.'],
 yun:['빈틈이 보이는군. 다음은 내게 맡기게.','자네들 덕에 한 수 배웠군.'],
 luna_sis:['반죽을 치댄 보람이 있네요.','루나야, 이제 무거운 쪽은 언니가 들게.'],
 moka:['한 바퀴 더 뛰고 올까?','이제 배달도 더 빨리 다녀오겠어!'],
 solv:['내 박자에 맞춰. 발이 가벼워질 거야.','여기서부터는 내가 앞에 설게.'],
 bambi:['숨을 길게 들이쉬고… 한 소절 더!','이 목소리, 맨 뒤까지 닿았을까?'],
 lune:['나한테도 조명이 하나 켜졌어.','다들 발밑을 봐. 내가 밝혀 뒀어.'],
 museong:['이젠 둘이 기대도 끄떡없겠군.','한 걸음 더 가 보지.'],
 raven:['한 박자 먼저 들렸다.','놈이 숨을 들이쉴 때가 기회다.'],
 seohanbi:['제게도 지킬 자리가 생겼군요.','이번에는 놓치지 않겠어요.']
};
// 되감기 뒤에도 현재 전장의 레벨 기록만 다시 읽는다.
export function growthPage(s,index){
 const e=s.levels[index],u=s.units[e.id];
 const gift=e.learned?'<b>'+techniqueNames[e.learned]+'</b> '+describeSkill(e.learned):
  e.level===3?'<b>특성</b> '+passive[u.id]:'';
 const rows=statNames.map((name,i)=>{
  const gain=e.after[i]-e.before[i];
  return '<div><dt>'+name+'</dt><dd>'+e.before[i]+' → <b>'+e.after[i]+'</b>'+(gain?'<em>+'+gain+'</em>':'')+'</dd></div>';
 }).join('');
 const tabs=s.levels.map((item,i)=>'<button data-op="growth:'+i+'" aria-pressed="'+(index===i)+'">'+
  s.units[item.id].name+' Lv.'+item.level+'</button>').join('');
 return '<div class="level-book"><div class="level-head">'+portrait(u)+'<div><small>레벨 업　'+(index+1)+' / '+s.levels.length+
  '</small><h2>'+u.name+'　Lv.'+(e.level-1)+' → '+e.level+'</h2><span>'+lines[u.id][e.level%2]+'</span></div></div>'+
  '<dl>'+rows+'</dl>'+(gift?'<p>'+gift+'</p>':'')+
  (s.levels.length>1?'<nav aria-label="성장 기록 선택">'+tabs+'</nav>':'')+'</div>';
}
export function growthCard(u,e){
 const learned=e.learned&&techniqueNames[e.learned];
 const line=lines[u.id][e.level%2];
 const rows=statNames.map((name,i)=>{
  const diff=e.after[i]-e.before[i];
  return '<div><dt>'+name+'</dt><dd>'+e.before[i]+(diff?'<em>↑ +'+diff+'</em>':'')+'</dd></div>';
 }).join('');
 return '<div class="ascend"><h2>레벨 업</h2><h3>'+u.name+'　Lv. '+(e.level-1)+' → '+e.level+'</h3><dl>'+rows+
  '</dl>'+(learned||e.level===3?'<p>습득 · '+(learned||passive[u.id])+'</p>':'')+'</div>'+portrait(u)+
  '<div class="ascend-line"><b>'+u.name+'</b>'+line+'</div>';
}
// 결과는 전투 기록에서 매번 다시 조립한다. 저장된 보상이나 출전 명단을 변경하지 않는다.
export function curtainCall(modal,s,group){
 if(s.result!=='win')return;
 const banner=modal.querySelector('.victory');
 banner.querySelector('h2').innerHTML='<strong>승리</strong>'+fields[s.mapId.slice(4)][1];
 if(group.some(id=>!['yeoni','neo','luna'].includes(id))){
  banner.classList.add('alternate');
  banner.insertAdjacentHTML('beforeend','<div class="trio">'+group.map(id=>portrait(s.units[id])).join('')+'</div>');
 }
}
import {vitality,setVitality} from './vitals.js';
function status(u){
 return '<div class="duel-life '+(u.enemy?'adversary':'ally')+'"><b>'+u.name+'</b><small>'+u.hp+'/'+u.maxHp+'</small>'+
  vitality(u,'clash-hp')+'</div>';
}
// 1회 타격을 시각화한다. 별도의 전투 판정, 반격, 난수 호출은 없다.
export function stageClash(flash,attacker,defender,e,options){
 const ally=attacker.enemy?defender:attacker,foe=attacker.enemy?attacker:defender;
 const swipe=attacker.id==='neo'&&!options.special&&(hdImageFor('actors/neo_cat_attack',2)||imageFor('actors/neo_cat_attack'));
 const actor=swipe||imageFor('expedition/'+ally.id);
 const enemyKey='enemies/'+foe.form;
 const monster=hdImageFor(enemyKey,2)||imageFor(enemyKey);
 // 원정 전용 시트가 없는 새 동료와 수문장은 전장과 같은 방향별 시트를 쓴다.
 const side=(unit,dir,attack)=>motionRow(unit,(attack?0:e.dodge||!e.amount?16:e.amount===unit.hp?8:4)+dir,256);
 const left=!actor&&side(ally,2,attacker===ally);
 const right=(costumedBoss(foe)||foe.raid&&foe.form==='blue_rabbit')&&side(foe,1,attacker===foe);
 if(!actor&&!left||!monster&&!right)return;
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
 if(!c)return;
 flash.dataset.scene='duel';
 flash.dataset.attacker=attacker.id;
 flash.innerHTML=status(ally)+status(foe);
 if(options.secret){
  flash.dataset.secret=options.secret.job;
  flash.classList.toggle('secret-still',!!options.quiet);
  flash.insertAdjacentHTML('beforeend','<div class="secret-report"><strong>'+options.secret.name+
   '</strong>'+secretSummary(options.secret,defender.hp)+'</div>');
 }
 flash.append(canvas);
 const hud=flash.querySelector(defender.enemy?'.adversary':'.ally');
 const gauge=hud.querySelector('i'),label=hud.querySelector('small');
 const state={attacker,defender,actor,monster,swipe,left,right,e,...options};
 let changed=false;
 function frame(t,impact){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const dpr=Math.min(2,Math.max(devicePixelRatio,w>=960?1.5:1),Math.sqrt(5000000/(w*h)));
  const width=Math.round(w*dpr),height=Math.round(h*dpr);
  if(canvas.width!==width||canvas.height!==height||state.plateBottom==null){
   canvas.width=width;canvas.height=height;
   state.plateBottom=hud.offsetTop+hud.offsetHeight+5;
  }
  c.imageSmoothingQuality='high';c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
  drawClash(c,w,h,state,t,impact);
  if(impact&&!changed){
   changed=true;flash.dataset.contact='true';
   const hp=defender.hp-(e.amount||0);
   label.textContent=hp+'/'+defender.maxHp;
   setVitality(gauge,hp,defender.maxHp);
  }
 }
 return {frame,close(){
  canvas.width=canvas.height=0;
  flash.replaceChildren();
  flash.classList.remove('secret-still');delete flash.dataset.scene;delete flash.dataset.contact;delete flash.dataset.attacker;delete flash.dataset.secret;
 }};
}
