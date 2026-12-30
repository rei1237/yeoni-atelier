import {chainCutIn} from './oath-view.js';
import {techniqueNames} from './techniques.js';
import {stageClash,growthCard,secretCutIn} from './duel.js';
import {passive} from './growth.js';
import {ultimate} from './actions.js';
import {pos,xy} from './board.js';
import {stridePlan,swapPlan,facing as direction} from './stride.js';
import {center,cam} from './paint.js';
import {battleCue,cue} from '../audio/score.js';
import {impactText} from './enemy-report.js';
const timing={neo:305,yeoni:428,luna:384,yun:472,bat:300};
export async function animate(view,events,{paint,hint,flash,face,report,pref,skip,enemyTurn,announce}){
 if(pref.reduce)return;
 const play=(ms,frame=()=>({}))=>new Promise(resolve=>{
  const start=performance.now(),fromCamera={x:cam.x,y:cam.y};
  function draw(now){
   const t=Math.max(0,Math.min(1,(now-start)/(ms*(pref.fast?.32:1))));
   if(skip()||document.hidden)return resolve();
   const effect=frame(t);
   if(effect){
    const follow=!pref.quiet&&!pref.fast&&(effect.move||effect.arrival);
    paint(follow?{...effect,fromCamera,panMs:ms*t}:effect);
   }
   if(t===1)resolve();else requestAnimationFrame(draw);
  }
  draw(start);
 });
 let enemy=false,special=false,secret=null,moveName='attack';
 const bursts=new Set();
 for(const e of events){
  if(skip())break;
  const u=view.units[e.id],v=view.units[e.target];
  if(e.kind==='action'&&e.secret)cue('charge');
  else if(!['move','hit','miss'].includes(e.kind))battleCue(e);
  hint((enemy?'적 행동 중 · ':'')+report(e).replaceAll(/<[^>]*>/g,' '));
  if(e.kind==='oath'){
   special=e.burst;moveName='oath';
   const combo=chainCutIn(flash,e);cue('charge');
   try{await play(e.burst?1060:780,t=>combo.frame(t))}finally{combo.close()}
  }else if(e.kind==='arrival'){
   view.units[e.id]=structuredClone(e.unit);
   await play(670,t=>({arrival:true,p:e.p,text:e.id==='lurker'?'복병 등장':'증원 도착',guard:e.id,t}));
  }else if(e.kind==='incident'){
   if(e.oathBridge)view.boardChanges.oathBridge=e.oathBridge;
   if(view.operation&&'carrier' in e){
    view.operation.carrier=e.carrier;
    if(!e.carrier)view.operation.site=e.p;
   }
   flash.innerHTML='<b>전황</b><span>'+e.text+'</span>';await play(1250);flash.innerHTML='';
  }else if(e.kind==='rewind'){
   flash.innerHTML=face(u||{id:"neo",form:"neo_cat"})+'<b>달빛 되감기</b><span>자, 한 수 전으로. · 남은 횟수 '+e.left+'</span>';
   await play(850);flash.innerHTML='';
  }else if(e.kind==='move'){
   if(!e.path.length)continue;
   const route=[pos(u),...e.path],plan=stridePlan(u.form,route.map(center));
   // 분리된 재생 화면에서 이미 소모한 예고선이 도착지에서 거꾸로 이어지지 않게 한다.
   if(u.enemy)view.intents=view.intents.filter(i=>i.id!==u.id);
   const sound={gel:'inkStep',hand:'brushStep',pig:'hoof',rabbit:'paw',cat:'paw'};
   let contacts=0;
   await play(plan.ms,t=>{
    const stride=plan.at(t);
    if(stride.contacts>contacts){
     if(sound[stride.kind])cue(sound[stride.kind]);else battleCue(e);
     contacts=stride.contacts;
    }
    return {move:u.id,stride,point:stride.point};
   });
   u.facing=plan.at(1).dir;
   Object.assign(u,xy(e.path.at(-1)));
  }else if(e.kind==='action'){
   secret=e.secret||null;
   special=!!e.rank||!!secret;moveName=e.action;
   if(secret){
    const cut=secretCutIn(flash,u,secret,pref.quiet);
    try{await play(1760,cut.frame)}finally{cut.close()}
    // 화면 재생본에서만 HP를 맞춘다. 판정과 저장은 연출 전에 끝난다.
    u.hp-=secret.cost;
    if(secret.job==='neo'&&v.hp>secret.hits[0].amount)v.bound=view.round;
    if(!skip()&&!document.hidden)cue('ultimate');
    continue;
   }
   if(e.action==='swap'){
    const from=pos(u),to=pos(v),a=center(from),b=center(to);
    const plan=swapPlan(u,v,a,b);
    await play(plan.ms,plan.at);
    Object.assign(u,xy(to),{facing:direction(a,b)});
    Object.assign(v,xy(from),{facing:direction(b,a)});
    continue;
   }
   if(e.rank){
    flash.dataset.hero=u.id;
    flash.innerHTML=face(u)+'<b>'+ultimate(u,e.action)+'</b><span>'+e.line+'</span>';
    await play(1050);flash.innerHTML='';delete flash.dataset.hero;
   }
   if(e.action==='bridge')view.boardChanges.bridge=true;
   if(e.action==='bind')v.bound=view.round;
   if(e.action==='pass'){
    if(view.prep?.relay===1&&view.operation?.carrier===u.id)view.operation.carrier=v.id;
    else view.objective.holder=v.id;
   }
   if(e.action==='wait'){
    u.guard=true;
    await play(350,t=>({guard:u.id,p:pos(u),t,text:'방어 +2'}));
   }
   if(!techniqueNames[e.action]&&!['attack','aim','smash','cut','break','wait'].includes(e.action)){
    const a=center(pos(u)),b=center(v?pos(v):e.to);
    if(u.id!==v?.id)u.facing=direction(a,b);
    await play(special?690:410,t=>({special,cast:u.id,dir:u.facing,t,a,b,skill:e.action}));
   }
  }else if(e.kind==='hit'||e.kind==='miss'){
   const a=center(pos(u)),b=center(e.p);
   const area=!e.reaction&&['bell','eclipse'].includes(e.id);
   const strike=e.reaction||enemy&&u.enemy;
   const impactLabel=strike?impactText(e):null;
   const windup=strike?305:(timing[e.id]||365)*(special?1.43:1);
   u.facing=direction(a,b);
   const cast={special:!e.reaction&&special,cast:u.id,dir:u.facing,a,b,skill:e.reaction?'attack':moveName,enemyStrike:strike};
   if(area&&!bursts.has(e.id)){
    bursts.add(e.id);
    const pulse=events.filter(w=>!w.reaction&&w.id===e.id&&['hit','miss'].includes(w.kind)).map(w=>w.p);
    cue('windup');
    await play(540,t=>({cast:u.id,dir:0,t,a,b:a,skill:'attack',pulse}));
   }

   const defender=v||(e.dodge&&Object.values(view.units).find(w=>w.hp&&pos(w)===e.p));
   if(strike&&defender)hint([u.name+' → '+defender.name,impactLabel.text,impactLabel.blocked].filter(Boolean).join(' · '));
   if(strike&&!e.reaction)announce?.(u);
   // 보스의 광역기와 아군 기술만 장면을 전환한다. 일반 적은 전장에서 공격 방향을 보여 준다.
   const clash=!e.oath&&(!strike||area)&&!e.splash&&defender&&stageClash(flash,u,defender,e,{quiet:pref.quiet,special,secret,skill:moveName});
   if(clash){
    try{
     if(enemy&&!area)cue('windup');
     await play(area?225:windup*1.22,t=>clash.frame(t,false));
     if(skip())break;
     battleCue(e);
     if(e.amount)await play(special?80:43,()=>clash.frame(0,true));
     const down=defender.hp===e.amount;
     if(down&&defender.enemy)cue('vanish');
     await play(down&&defender.enemy?940:down?565:special?540:465,t=>clash.frame(t,true));
     if(v&&e.kind==='hit'){
      v.hp-=e.amount;
      if(e.absorbed)v.shield=Math.max(0,v.shield-e.absorbed);
     }
    }finally{clash.close()}
    if(!skip())paint({});
    continue;
   }
   if(!area&&!e.splash&&!e.oath){
    if(enemy||e.reaction)cue('windup');
    await play(windup*.6,t=>({...cast,t:t*.6}));
   }
   if(skip())break;
   if(v||!area||e.dodge)battleCue(e);
   const follow=t=>!area&&!e.splash&&!e.oath&&t<.5?{...cast,castT:.6+t*.8}:{};
   if(v&&e.kind==='hit'){
    const down=v.hp===e.amount,block=e.amount===0;
    const range=Math.max(1,Math.hypot(b[0]-a[0],b[1]-a[1]));
    const recoil=[(b[0]-a[0])/range,(b[1]-a[1])/range];
    const impact=t=>({...follow(t),special:cast.special,guard:block?v.id:null,hurt:block?null:v.id,down,recoil,t,p:e.p,text:block?'방어':'−'+e.amount,
     enemyStrike:strike,...impactLabel,
     shake:pref.quiet||block?0:(special?4:2.2)*Math.sin(36*t)*Math.max(0,1-4*t)});
    if(!area&&!block)await play(special?72:34,()=>impact(0));
    if(down&&v.enemy)cue('vanish');
    await play(down&&v.enemy?910:impactLabel?.blocked?690:down||strike?520:420,impact);
    v.hp-=e.amount;
    if(e.absorbed)v.shield=Math.max(0,v.shield-e.absorbed);
   }else if(!area||e.dodge)await play(strike?490:310,t=>({...follow(t),p:e.p,t,evade:e.dodge?defender?.id:null,
    text:e.dodge?'회피':'빗나감',enemyStrike:strike,...impactLabel}));
  }else if(e.kind==='heal'||e.kind==='shield'){
   const gain=(secret||events[0]?.kind==='oath')&&e.kind==='shield'?e.amount-v.shield:e.amount;
   if(e.kind==='heal')v.hp+=e.amount;
   else v.shield=e.id===e.target&&events.some(w=>w.kind==='meal')?v.shield+e.amount:e.amount;
   await play(events[0]?.kind==='oath'?180:460,t=>({guard:e.kind==='shield'?v.id:null,p:e.p,text:'+'+gain,t}));
  }else if(e.kind==='gate'){
   view.objective.ground=null;view.boardChanges.gate=true;
   await play(480,()=>({text:'수문 개방',p:view.gate}));
  }else if(e.kind==='take'){
   view.objective.ground=null;view.objective.holder=u.id;
   await play(360,()=>({p:e.p,text:'획득'}));
  }else if(e.kind==='enemy'){
   enemy=true;special=false;secret=null;moveName='attack';enemyTurn();flash.innerHTML='<b>적 차례</b>';await play(350);flash.innerHTML='';
  }else if(e.kind==='level'){
   if(u.hp)u.hp+=e.after[0]-e.before[0];
   u.maxHp=e.after[0];
   hint(u.name+' Lv.'+e.level+(e.learned?'　기술 습득 · '+techniqueNames[e.learned]:e.level<=3?'　'+(e.level===3?'습득':'Lv.3 예정')+' · '+passive[u.id]:''));
   flash.dataset.scene='ascend';
   flash.innerHTML=growthCard(u,e);
   try{await play(e.level===3?2680:2140,()=>null)}
   finally{flash.replaceChildren();delete flash.dataset.scene}
  }else if(e.kind==='result'&&e.result==='win'){
   await play(840,t=>({victory:true,t}));
  }else if(e.kind==='result'&&e.result==='wiped'){
   flash.innerHTML=face({id:'neo',form:'neo_cat'})+'<b>아직 늦지 않았다.</b><span>'+(view.rewinds<5?'한 수 전으로 돌아가자.':'다시 대열을 갖춰라.')+'</span>';
   await play(800);flash.innerHTML='';
  }else if(e.kind==='talk'){
   const other=view.units[e.other];
   flash.innerHTML='<div class="exchange">'+face(u)+'<p><b>'+u.name+'</b> '+e.a+'</p>'+face(other)+'<p><b>'+other.name+'</b> '+e.b+'</p></div>';
   await play(Math.min(4400,1900+(e.a.length+e.b.length)*43));flash.innerHTML='';
  }else if(e.kind==='link')await play(200);
 }
}
