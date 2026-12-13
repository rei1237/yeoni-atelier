import {randInt} from '../core/rng.js';
import {units,allies,pos,dist,damage,reach,vacant,direction} from './board.js';
import {activity} from './growth.js';
export const names={attack:'공격',break:'갑옷 깨기',bridge:'덩굴길',bind:'묶기',cut:'끊기',heal:'회복',pull:'당기기',pass:'전달',wait:'대기',return:'귀환'};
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
 const F=u.rest>=s.round?0:skillRate+bonus;
 const amount=[base,2*base].map(n=>heal?Math.min(v.maxHp-v.hp,n):n);
 return {F,N:100-F,amount:base?amount:null};
}
export const grade=({F},r)=>Number(r<100*F);
const lines={
 yun:{attack:'한 치도 어긋나지 않게.',break:'이음새가 보이는군. 여기다!'},
 yeoni:{attack:'꿀악! 이번엔 내 차례야!',bridge:'자, 꽃길로 건너가자!',bind:'거기, 딱 한 발만 멈춰 봐!'},
 neo:{attack:'빈틈이 보인다.',cut:'여기서 멈춰라.'},
 luna:{attack:'나도 한몫할게!',heal:'널 위해 한 입 남겨 뒀어!',pull:'내 손 잡아, 이쪽이야!'}
};
export function actions(s,u){
 const list=[];
 function add(action,v=null,to=null,base=0){
  const chance=['wait','pass'].includes(action)?null:odds(s,u,v,base,action==='heal');
  list.push({action,target:v?.id??null,to,chance});
 }
 add('wait');
 if(!s.clear&&u.id==='yeoni'&&!s.boardChanges.bridge&&dist(pos(u),'D5')<=3)add('bridge',null,'D5');
 for(const v of units(s)){
  const d=dist(pos(u),pos(v));
  if(v.enemy){
   if(u.id==='yun'&&d===1&&u.cool<s.round&&!v.bound)add('break',v,null,Math.max(1,damage(s,u,v)-1));
   if(d<=reach(s,u)&&damage(s,u,v))add('attack',v,null,damage(s,u,v));
   if(u.id==='yeoni'&&d<=3&&!v.bound)add('bind',v);
   if(u.id==='neo'&&d===1&&['bell','eclipse'].includes(v.id)&&u.cool<s.round&&s.intents.some(i=>i.id===v.id))add('cut',v,null,damage(s,u,v));
  }else{
   if(d===1&&s.objective.holder===u.id)add('pass',v);
   if(u.id==='luna'&&d<=2){
    if(v.hp<v.maxHp)add('heal',v,null,5+Math.floor((u.level-1)/2)+(u.level>=3&&!u.usedHeal?2:0));
    if(d===2)for(const to of vacant(s,pos(v)))if(dist(pos(u),to)===1)add('pull',v,to);
   }
  }
 }
 return list;
}
export function perform(s,u,a,events,arrive,roll){
 const {action,target,chance,to}=a,v=s.units[target],id=u.id;
 let rank=0,base=0,kill=false,link=false;
 if(chance){
  const r=randInt(s.rng,0,9999);s.rng.count++;
  rank=grade(chance,roll?roll():r);
  if(rank===1){u.miss=0;u.rest=s.round+1}
  else if(chance.F)u.miss++;
 }
 const look=v?pos(v):to;
 if(look&&look!==pos(u))u.facing=direction(pos(u),look);
 const special=rank===1;
 events.push({kind:'action',id,action,target,to,chance,rank,line:special?lines[id][action]:''});
 function heal(w,n){
  const amount=Math.min(w.maxHp-w.hp,n);
  w.hp+=amount;
  if(amount)events.push({kind:'heal',id,target:w.id,amount,p:pos(w)});
 }
 switch(action){
  case 'break':case 'attack':case 'cut':{
   const amount=Math.min(v.hp,chance.amount[rank]);
   v.hp-=amount;kill=!v.hp;base=12;
   events.push({kind:'hit',id,target,amount,p:pos(v)});
   if(action==='break'){
    u.cool=s.round+1;v.bound=s.round;base=16;
    v.def=Math.max(0,v.def-(u.level>=3?2:1));
   }else if(action==='cut'){
    u.cool=s.round+1;s.intents=s.intents.filter(i=>i.id!==target);base=16;link=u.level>=3;
   }else link=!!v.bound&&id!=='yeoni';
   break;
  }
  case 'wait':u.guard=true;break;
  case 'pass':
   activity(s,u,0,false,events);
   s.objective.holder=v.id;s.objective.trail.push(v.name+' '+pos(v));
   activity(s,v,0,false,events);return;
  case 'bridge':
   s.boardChanges.bridge=true;base=16;
   if(u.level>=3)for(const w of allies(s))if(near(u,w))w.aura=1;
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
   const risk=p=>s.intents.some(i=>i.hits.some(h=>h.p===p));
   if(risk(pos(v))&&!risk(to))base=16;
   arrive(s,v,[to],events);
   if(special)heal(v,3);
   activity(s,v,0,false,events);break;
  }
 }
 if(special&&['bridge','bind'].includes(action)){
  const w=closest(s,u);
  if(w){w.shield=Math.max(w.shield,3+Math.floor((u.level-1)/3));events.push({kind:'shield',id,target:w.id,amount:w.shield,p:pos(w)})}
 }
 activity(s,u,base,kill,events);
 if(link&&!s.linkUsed){
  const cells=vacant(s,pos(u));
  if(cells.length){
   s.phase='link';s.linkUsed=true;s.pendingLink={id,cells};events.push({kind:'link',id});
  }
 }
}
