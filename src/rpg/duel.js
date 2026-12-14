import {statNames,passive} from './growth.js';
import {fields} from './fields.js';
import {imageFor,hdImageFor} from '../render/assets.js';
import {drawClash} from './duel-canvas.js';

if(typeof document!=='undefined'){
 const style=document.createElement('link');
 style.rel='stylesheet';style.href=new URL('./duel.css',import.meta.url);
 document.head.append(style);
}

const portrait=u=>'<img alt="" src="assets/illustrated/portraits/'+(u.id==='yun'?'yun':u.form)+'.webp">';
const lines={
 neo:['이제 네 찻잔까지 지킬 수 있겠군.','다음 잔은 내가 사겠다. 물 말고, 차로.'],
 yeoni:['꿀악! 아까보다 지팡이가 가벼워졌어!','오늘의 나한테는 별 다섯 개야!'],
 luna:['언니, 봤어? 나 이번엔 안 울었어!','다들 무사해서 정말 다행이야.'],
 yun:['빈틈이 보이는군. 다음은 내게 맡기게.','자네들 덕에 한 수 배웠군.']
};
export function growthCard(u,e){
 const line=lines[u.id][e.level%2];
 const rows=statNames.map((name,i)=>{
  const diff=e.after[i]-e.before[i];
  return '<div><dt>'+name+'</dt><dd>'+e.before[i]+(diff?'<em>↑ +'+diff+'</em>':'')+'</dd></div>';
 }).join('');
 return '<div class="ascend"><h2>레벨 업</h2><h3>'+u.name+'　Lv. '+(e.level-1)+' → '+e.level+'</h3><dl>'+rows+
  '</dl>'+(e.level===3?'<p>습득 · '+passive[u.id]+'</p>':'')+'</div>'+portrait(u)+
  '<div class="ascend-line"><b>'+u.name+'</b>'+line+'</div>';
}
// 결과는 전투 기록에서 매번 다시 조립한다. 저장된 보상이나 출전 명단을 변경하지 않는다.
export function curtainCall(modal,s,group){
 if(s.result!=='win')return;
 const banner=modal.querySelector('.victory');
 banner.querySelector('h2').innerHTML='<strong>승리</strong>'+fields[s.mapId.slice(4)][1];
 if(group.includes('yun')){
  banner.classList.add('alternate');
  banner.insertAdjacentHTML('beforeend','<div class="trio">'+group.map(id=>portrait(s.units[id])).join('')+'</div>');
 }
}
function status(u){
 return '<div class="duel-life '+(u.enemy?'adversary':'ally')+'"><b>'+u.name+'</b><small>'+u.hp+'/'+u.maxHp+'</small>'+
  '<div><i style="width:'+(100*u.hp/u.maxHp)+'%"></i></div></div>';
}
// 1회 타격을 시각화한다. 별도의 전투 판정, 반격, 난수 호출은 없다.
export function stageClash(flash,attacker,defender,e,options){
 const ally=attacker.enemy?defender:attacker,foe=attacker.enemy?attacker:defender;
 const swipe=attacker.id==='neo'&&!options.special&&(hdImageFor('actors/neo_cat_attack',2)||imageFor('actors/neo_cat_attack'));
 const actor=swipe||imageFor('expedition/'+ally.id);
 const enemyKey='enemies/'+foe.form;
 const monster=hdImageFor(enemyKey,2)||imageFor(enemyKey);
 if(!actor||!monster)return;
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
 if(!c)return;
 flash.dataset.scene='duel';
 flash.dataset.attacker=attacker.id;
 flash.innerHTML=status(ally)+status(foe);
 flash.append(canvas);
 const hud=flash.querySelector(defender.enemy?'.adversary':'.ally');
 const gauge=hud.querySelector('i'),label=hud.querySelector('small');
 const state={attacker,defender,actor,monster,swipe,e,...options};
 let changed=false;
 function frame(t,impact){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const dpr=Math.min(2,devicePixelRatio,Math.sqrt(1800000/(w*h)));
  const width=Math.round(w*dpr),height=Math.round(h*dpr);
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
  c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
  drawClash(c,w,h,state,t,impact);
  if(impact&&!changed){
   changed=true;flash.dataset.contact='true';
   const hp=defender.hp-(e.amount||0);
   label.textContent=hp+'/'+defender.maxHp;
   gauge.style.width=100*hp/defender.maxHp+'%';
  }
 }
 return {frame,close(){
  canvas.width=canvas.height=0;
  flash.replaceChildren();
  delete flash.dataset.scene;delete flash.dataset.contact;delete flash.dataset.attacker;
 }};
}
