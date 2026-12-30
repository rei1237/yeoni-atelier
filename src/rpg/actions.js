import {techniqueNames,skillsFor,skillLevel,areaSkill,splash,radius} from './techniques.js';
import {canScout,scout,canRelay,relayCarrier} from './operation.js';
import {tactics} from './raiders.js';
import {jobOf} from './crew.js';
import {randInt} from '../core/rng.js';
import {units,allies,pos,dist,damage,reach,vacant,direction} from './board.js';
import {support} from './bonds.js';
import {secretActions,releaseSecret} from './secret-art.js';
import {counter} from './counter.js';
import {limitHit,phaseInfo,eclipseGuard,guardDamage,fieldHit} from './oath-phases.js';
export const ultimate=(unit,action)=>unit.id==='luna'?({attack:'월광심판',pull:'은월의 인도'}[action]||unit.finisher):unit.finisher;
import {activity,combatLevel} from './growth.js';
export const names={...techniqueNames,...tactics,scout:'정찰',attack:'공격',break:'갑옷 깨기',bridge:'덩굴길',bind:'묶기',cut:'끊기',heal:'회복',pull:'당기기',pass:'전달',swap:'자리 교대',secret:'필살기',wait:'대기',return:'귀환'};
const clamp=(min,max,n)=>Math.min(max,Math.max(min,n));
const near=(u,v)=>dist(pos(u),pos(v))===1;
function closest(s,u,filter=()=>true){
 return allies(s).filter(v=>u!==v&&filter(v)).sort((a,b)=>dist(pos(u),pos(a))-dist(pos(u),pos(b))||
  a.hp/a.maxHp-b.hp/b.maxHp||a.id.localeCompare(b.id))[0];
}
export function odds(s,u,v,base,heal=false){
 const bond=allies(s).some(w=>near(u,w));
 const resist=heal?0:base?Math.floor((v.speed+v.luck)/2):0;
 const skillRate=base?clamp(3,35,5+u.skill+Math.floor(u.luck/2)-resist+(bond?3:0)):0;
 const bonus=clamp(3,25,3+Math.floor(u.luck/2)+Math.min(9,u.miss*3)+(bond?2:0));
 // 회심과 필살은 한 번만 판정하며 휴식 중에는 둘 다 쉬어 간다.
 const F=u.rest>=s.round?0:Math.min(75,skillRate+bonus+(u.crit||0)+(s.field&&support(s,u)>=3?3:0));
 const cap=base&&!heal&&phaseInfo(s,v)?.total===3?limitHit(s,v,v.hp):null;
 const guarded=cap!==null&&v.id==='eclipse'&&eclipseGuard(s);
 const amount=[base,2*base].map(n=>heal?Math.min(v.maxHp-v.hp,n):cap===null?n:Math.min(cap,guardDamage(n,guarded)));
 return {F,N:100-F,amount:base?amount:null,...(cap===null?{}:{cap,base}),...(guarded?{guarded:true}:{})};
}
export const grade=({F},r)=>Number(r<100*F);
const lines={
 yun:{attack:'그 방어, 부숴 주지.',break:'이음새가 보이는군. 여기다!'},
 yeoni:{attack:'피어나라, 붉은 연꽃이여!',bridge:'꽃길아, 강을 이어 줘!',bind:'붉은 연꽃이여, 저 발을 붙들어!'},
 neo:{attack:'이미 승부는 끝났다.',cut:'그림자까지 베어 주마.'},
 luna:{attack:'어둠을 밝혀 줘, 달빛이여!',heal:'달빛이여, 모두를 지켜 줘!',pull:'내 목소리를 따라와!'}
};
export function actions(s,u){
 const list=[],job=jobOf(u.id),level=combatLevel(u);
 function add(action,v=null,to=null,base=0){
  // 결계에 막혀 피해가 없어도 끊기로 예고를 지울 수 있다.
  const chance=action==='cut'&&!base?{N:100,F:0,amount:[0,0]}:
   ['wait','pass','swap'].includes(action)?null:odds(s,u,v,base,action==='heal');
  list.push({action,target:v?.id??null,to,chance});
 }
 add('wait');
 if(canScout(s,u))list.push({action:'scout',target:null,to:s.operation.hide,chance:null});
 const bridge=s.field?s.bridge:!s.clear?'D5':null;
 if(bridge&&job==='yeoni'&&!s.boardChanges.bridge&&dist(pos(u),bridge)<=radius(s,u,'bridge'))add('bridge',null,bridge);
 for(const v of units(s)){
  const d=dist(pos(u),pos(v));
  if(v.enemy){
   if(job==='yun'&&d===1&&u.cool<s.round&&!v.bound)add('break',v,null,Math.max(1,damage(s,u,v)-1));
   if(d<=reach(s,u)&&damage(s,u,v)){
    add('attack',v,null,damage(s,u,v));
    if(s.prep?.growth===1&&!(u.skillRest>=s.round))for(const k of skillsFor(u)){
     if(level>=skillLevel(k))add(k,v,null,damage(s,u,v)+(areaSkill(k)?0:2));
    }
   }
   if(job==='yeoni'&&d<=radius(s,u,'bind')&&!v.bound)add('bind',v);
   if(job==='neo'&&d===1&&u.cool<s.round&&((['bell','eclipse'].includes(v.id)&&s.intents.some(i=>i.id===v.id))||s.operation?.waves.some(w=>w.status==='waiting'&&w.source===v.id)))add('cut',v,null,damage(s,u,v));
  }else{
   if(d===1&&(s.objective.holder===u.id||canRelay(s,u,v)))add('pass',v);
   if(job==='luna'&&d<=radius(s,u,'heal')){
    if(v.hp<v.maxHp)add('heal',v,null,5+Math.floor((level-1)/2)+(level>=3&&!u.usedHeal?2:0));
    if(d===2)for(const to of vacant(s,pos(v)))if(dist(pos(u),to)===1)add('pull',v,to);
   }
   if(s.field&&d===1&&!v.acted)add('swap',v);
  }
 }
 if(s.prep?.secret===1)list.push(...secretActions(s,u));
 return list;
}
export function perform(s,u,a,events,arrive,roll){
 const {action,target,chance,to}=a,v=s.units[target],id=u.id,level=combatLevel(u);
 let rank=0,base=0,kill=false,link=false;
 if(chance&&action!=='secret'){
  const r=randInt(s.rng,0,9999);s.rng.count++;
  rank=grade(chance,roll?roll():r);
  if(rank===1){u.miss=0;u.rest=s.round+1}
  else if(chance.F)u.miss++;
 }
 const look=v?pos(v):to;
 if(look&&look!==pos(u))u.facing=direction(pos(u),look);
 const special=rank===1;
 const line=a.secret?.line||(special?(techniqueNames[action]|| (jobOf(id)===id?lines[id][action]:u.finisher+'!')):'');
 events.push({kind:'action',id,action,target,to,chance,rank,line,...(a.secret?{secret:a.secret}:{})});
 function heal(w,n){
  const amount=Math.min(w.maxHp-w.hp,n);
  w.hp+=amount;
  if(amount)events.push({kind:'heal',id,target:w.id,amount,p:pos(w)});
 }
 const learned=!!techniqueNames[action];
 switch(learned?'technique':action){
  case 'secret':kill=releaseSecret(s,u,a,events);base=12;break;
  case 'technique':
  case 'aim':case 'smash':case 'break':case 'attack':case 'cut':{
   const amount=Math.min(v.hp,chance.amount[rank]);
   v.hp-=amount;kill=!v.hp;base=12;
   events.push({kind:'hit',id,target,amount,p:pos(v)});
   if(learned){
    u.skillRest=s.round+1;
    const direct=chance.guarded?Math.min(chance.cap,chance.base*(rank+1)):chance.amount[rank];
    for(const w of splash(s,action,v)){
     const n=Math.min(w.hp,fieldHit(s,w,Math.max(1,Math.floor(direct/2))));
     if(!n)continue;
     w.hp-=n;kill||=!w.hp;
     events.push({kind:'hit',id,target:w.id,amount:n,p:pos(w),splash:true});
    }
   }else if(action==='break'){
    u.cool=s.round+1;v.bound=s.round;base=16;
    v.def=Math.max(0,v.def-(level>=3?2:1));
   }else if(action==='cut'){
    u.cool=s.round+1;s.intents=s.intents.filter(i=>i.id!==target);base=16;link=level>=3;
   }else link=!!v.bound&&jobOf(id)!=='yeoni';
   break;
  }
  case 'scout':scout(s,events);u.guard=true;break;
  case 'wait':u.guard=true;break;
  case 'swap':{
   // 행동은 제안한 동료만 소비한다. 두 사람의 거점·열쇠·귀환 판정은 이동과 같다.
   const a=pos(u),b=pos(v);
   arrive(s,u,[b],events,false);
   arrive(s,v,[a],events,false);
   if(s.prep?.relay===1){
    for(const w of [u,v])if(s.operation?.carrier===w.id)activity(s,w,0,false,events);
   }
   return;
  }
  case 'pass':
   activity(s,u,0,false,events);
   if(s.prep?.relay===1&&s.operation?.carrier===u.id)relayCarrier(s,u,v,events);
   else {s.objective.holder=v.id;s.objective.trail.push(v.name+' '+pos(v))}
   activity(s,v,0,false,events);return;
  case 'bridge':
   s.boardChanges.bridge=true;base=16;
   if(level>=3)for(const w of allies(s))if(near(u,w))w.aura=1;
   break;
  case 'bind':
   v.bound=s.round;
   if(s.intents.some(i=>i.id===target&&i.route.length))base=16;
   break;
  case 'heal':{
   u.usedHeal=true;heal(v,chance.amount[rank]);
   const key='heal/'+s.round+'/'+target;
   if(!s.ledger[key]){base=14;s.ledger[key]=true}
   const other=closest(s,u,w=>w!==v&&w.hp<w.maxHp);
   if(special&&other)heal(other,2);
   break;
  }
  case 'pull':{
   const risk=p=>s.intents.some(i=>i.phase?i.cells.includes(p):i.hits.some(h=>h.p===p));
   if(risk(pos(v))&&!risk(to))base=16;
   arrive(s,v,[to],events);
   if(special)heal(v,3);
   activity(s,v,0,false,events);break;
  }
 }
 if(special&&['bridge','bind'].includes(action)){
  const w=closest(s,u);
  if(w){w.shield=Math.max(w.shield,3+Math.floor((level-1)/3));events.push({kind:'shield',id,target:w.id,amount:w.shield,p:pos(w)})}
 }
 // 끊기는 예고와 반격을 함께 취소한다. 광역 기술은 직접 맞은 주 대상만 응수한다.
 if(s.prep?.counter===1&&v?.enemy&&action!=='cut'&&chance?.amount?.[rank]>0){
  const reply=counter(s,v,u);
  if(reply)events.push(reply);
 }
 activity(s,u,base,kill,events);
 if(link&&u.hp&&!s.linkUsed){
  const cells=vacant(s,pos(u));
  if(cells.length){
   s.phase='link';s.linkUsed=true;s.pendingLink={id,cells};events.push({kind:'link',id});
  }
 }
}
