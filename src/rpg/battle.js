import {prepareOperation,checkIncidents,nextWaves,onSite,onFall,outcome} from './operation.js';
import {buildField,campaignIds as ids} from './fields.js';
import {train} from './career.js';
import {meals} from '../data/field-meals.js';
import {ranks} from './bonds.js';
import {provision} from './provisions.js';
import {exchange} from './dialogue.js';
import {HUNT,tile,spawnUnits,parseBoard,ECLIPSE,GARDEN,LAB,pos,at,xy,reachable,allies,tide,direction} from './board.js';
import {plan,refresh,targets,strike,volley} from './intents.js';
import {initGrowth,settle,activity,strengthen,trainMobile} from './growth.js';
import {tactics,attackStyle} from './raiders.js';
import {openOath,playOath} from './oath.js';
import {actions,perform} from './actions.js';

export const rulesVersion=3,mapId='LAB-01';
export function start(seed=613,profile=null,revision=0,mode=false,prep={}){
 if(typeof mode==='string'&&mode.startsWith('EXP/'))return expedition(mode.slice(4),prep,seed,profile,revision);
 const hunt=mode==='hunt',boss=mode==='eclipse',clear=!!mode;
 const units=spawnUnits(clear,boss,hunt);
 const recipes=Object.keys(meals).filter(id=>Array.isArray(prep.recipes)&&prep.recipes.includes(id));
 const s={rulesVersion,rewinds:0,hunt,recipes,bonds:ranks(prep.bonds),packed:null,ate:false,mapId:hunt?'HUNT':boss?'ECLIPSE':clear?'GARDEN':mapId,clear,boss,limit:boss?6:clear?7:5,seed,rng:{seed,count:0},profileId:'dev-lab',profile,units,
  board:parseBoard(hunt?HUNT:boss?ECLIPSE:clear?GARDEN:LAB,Object.values(units)),boardChanges:{bridge:false},round:1,phase:'prepare',
  revision,initialRevision:revision,commandLog:[],objective:{ground:clear?null:'D2',holder:null,trail:['D2']},
  pendingLink:null,linkUsed:false,result:null,history:[]};
 initGrowth(s);
 s.phase='player';plan(s);return s;
}
export function expedition(field,prep={},seed=613,profile=null,revision=0){
 if(!ids.includes(field))throw Error('알 수 없는 전장');
 const data=buildField(field,prep);
 const s={...data,field,rulesVersion:4,rewinds:0,prep:structuredClone(prep),hunt:field==='hunt'||field==='mine',
  clear:true,boss:field==='eclipse',seed,rng:{seed,count:0},mapId:'EXP/'+field,profileId:'dev-lab',profile,
  recipes:Object.keys(meals).filter(id=>prep.recipes?.includes(id)),bonds:ranks(prep.bonds),packed:null,ate:false,
  boardChanges:{bridge:false,gate:false},round:1,phase:'player',revision,initialRevision:revision,commandLog:[],
  objective:{ground:data.key,holder:null,trail:[]},pendingLink:null,linkUsed:false,result:null,history:[]};
 initGrowth(s);train(s);
 // 전직은 출전 때 고정해 사냥 진도가 바뀌어도 이전 전투와 되감기를 보존한다.
 trainMobile(s);
 if(prep.operation===1){
  prepareOperation(s);
  for(const u of Object.values(s.units))strengthen(s,u);
  openOath(s);
 }
 plan(s);return s;
}
export function command(s,id,p,action,target=null,to=null){
 const path=reachable(s,s.units[id]).stops[p]?.path;
 return {type:'turn',revision:s.revision,id,path,action,target,to};
}
function finish(s,result,events){
 s.phase='result';s.result=result;s.pendingLink=null;
 settle(s,events);events.push({kind:'result',result});
}
function fall(s,v,events){
 onFall(s,v,events);
 if(s.objective.holder===v.id){
  const p=pos(v);
  s.objective.ground=p;s.objective.holder=null;s.objective.trail.push(p+' 낙하');
  events.push({kind:'drop',id:v.id,p});
 }
}
function enemyPhase(s,events){
 if(s.round===s.limit)return finish(s,'timeout',events);
 s.phase='enemy';refresh(s);
 events.push({kind:'enemy'});
 // 다음 적의 피해 예고가 도중의 레벨업으로 달라지지 않도록 적 차례가 끝날 때 함께 정산한다.
 const replies=[];
 function close(result){
  for(const e of replies)activity(s,s.units[e.id],4,e.defeated,events);
  if(result)finish(s,result,events);
 }
 for(const i of s.intents){
  const u=s.units[i.id];
  if(i.route.length){
   events.push({kind:'move',id:u.id,path:i.route});u.facing=direction(i.route.at(-2)||pos(u),i.route.at(-1));Object.assign(u,xy(i.route.at(-1)));
  }
  const current=s.prep?.retarget===1||s.prep?.pursuit===1||s.prep?.counter===1;
  const victims=current?targets(s,u,i):i.hits.map(h=>at(s,h.p));
  const hits=s.prep?.counter===1?volley(s,u,victims):null;
  for(const [j,v] of victims.entries()){
   if(!hits&&(!v?.hp||v.enemy))continue;
   const p=pos(v);
   u.facing=direction(pos(u),p);
   const {amount,loss,absorbed,guarded}=hits?hits[j]:strike(s,u,v);
   if(!amount){events.push({kind:'miss',id:u.id,p,dodge:true,...(current?{target:v.id}:{})});continue}
   events.push({kind:'hit',id:u.id,target:v.id,amount:loss,p,...(current?{absorbed,guarded,retargeted:i.retargeted}:{})});
   if(!v.hp)fall(s,v,events);
   if(!hits&&!allies(s).length)return close('wiped');
  }
  if(hits){
   for(const h of hits)if(h.counter){
    events.push(h.counter);replies.push(h.counter);
   }
   if(!allies(s).length)return close('wiped');
   if(!u.hp){
    checkIncidents(s,events);
    if(outcome(s,events)==='win')return close('win');
   }
  }
 }
 const result=s.operation&&outcome(s,events,true);
 close(result);
 if(result)return;
 s.phase='terrain';s.round++;s.linkUsed=false;
 for(const u of Object.values(s.units)){
  if(u.extraMove){u.move-=u.extraMove;u.extraMove=0}
  if(!u.enemy&&u.hp&&u.hp<u.maxHp&&tile(s,pos(u))==='m'){
   const amount=Math.min(3,u.maxHp-u.hp);u.hp+=amount;
   events.push({kind:'heal',id:u.id,target:u.id,p:pos(u),amount,terrain:true});
  }
  u.bound=0;u.acted=false;u.guard=false;u.shield=0;u.aura=0;
 }
 nextWaves(s,events);
 s.phase='player';plan(s);events.push({kind:'round',round:s.round,tide:s.clear?null:tide(s.round)});
}
export function arrive(s,u,path,events,showMove=true){
 if(path.length){
  if(showMove)events.push({kind:'move',id:u.id,path});
  u.facing=direction(path.at(-2)||pos(u),path.at(-1));Object.assign(u,xy(path.at(-1)));
  if(s.objective.holder===u.id)s.objective.trail.push(...path);
 }
 onSite(s,u,events);
 const p=pos(u),o=s.objective;
 if(s.field&&o.ground===p){
  o.ground=null;s.boardChanges.gate=true;events.push({kind:'gate',id:u.id,p});
  return false;
 }
 if(o.ground===p){
  o.ground=null;o.holder=u.id;o.trail.push(u.name+' 획득');
  events.push({kind:'take',id:u.id,p});
 }
 return o.holder===u.id&&p==='D8';
}
function apply(s,c,events,roll){
 if(c.type==='quit'){finish(s,'quit',events);return true}
 if(s.phase==='link'){
  if(c.type!=='link'||(c.to!==null&&!s.pendingLink.cells.includes(c.to)))return false;
  const u=s.units[s.pendingLink.id];s.pendingLink=null;s.phase='player';
  if(c.to){
   const win=arrive(s,u,[c.to],events);
   activity(s,u,0,false,events);
   if(win)finish(s,'win',events);
  }
 }else if(c.type==='oath'){
  if(!playOath(s,c.picks,events,c.target))return false;
 }else if(c.type==='pack'||c.type==='eat'){
  if(!provision(s,c,events))return false;
 }else if(c.type==='end'){
  for(const u of allies(s))if(!u.acted)u.guard=u.acted=true;
 }else if(c.type==='turn'){
  const u=s.units[c.id];
  if(!u?.hp||u.enemy||u.acted||!Array.isArray(c.path))return false;
  const path=reachable(s,u).stops[c.path.at(-1)??pos(u)]?.path;
  if(!path||path.length!==c.path.length||!path.every((p,i)=>p===c.path[i]))return false;
  const win=arrive(s,u,path,events);
  u.acted=true;
  if(win){
   activity(s,u,0,false,events);finish(s,'win',events);
  }else{
   refresh(s);
   const styled=Object.hasOwn(tactics,c.action);
   const base=actions(s,u).find(a=>a.action===(styled?'attack':c.action)&&a.target===(c.target??null)&&a.to===(c.to??null));
   const a=styled?attackStyle(base,s.units[c.target],c.action):base;
   if(!a)return false;
   perform(s,u,a,events,arrive,roll);
   if(!u.hp){
    fall(s,u,events);
    if(!allies(s).length)finish(s,'wiped',events);
   }
   const holder=s.units[s.objective.holder];
   if(holder&&pos(holder)==='D8')finish(s,'win',events);
  }
 }else return false;
 if(!s.result&&s.clear){
  checkIncidents(s,events);
  const result=outcome(s,events);if(result)finish(s,result,events);
 }
 if(s.phase==='player'&&!allies(s).some(v=>!v.acted))enemyPhase(s,events);
 if(!s.result)refresh(s);else s.intents=[];
 return true;
}
// UI 미리보기과 실제 도착은 같은 경로와 획득 검사를 쓴다. RNG를 진행하지 않는다.
export function preview(s,id,p){
 const u=s.units[id];
 if(s.phase!=='player'||!u?.hp||u.enemy||u.acted)return null;
 const route=reachable(s,u).stops[p];
 if(!route)return null;
 const copy=structuredClone(s),v=copy.units[id];
 const win=arrive(copy,v,route.path,[]);refresh(copy);
 return {...route,state:copy,win,actions:win?[{action:'return',target:null,to:null}]:actions(copy,v)};
}
function activeCommands(s){
 const stack=[];
 for(const cmd of s.commandLog){
  if(cmd.type==='rewind')stack.pop();else stack.push(cmd);
 }
 return stack;
}
export function canRewind(s){
 return s.rewinds<5&&!['win','quit'].includes(s.result)&&['turn','end','link','eat','oath'].includes(activeCommands(s).at(-1)?.type);
}
// 소모 횟수와 revision은 보존하고 유효한 결정만 같은 시드로 다시 적용한다.
function rewind(state,cmd,roll){
 const stack=activeCommands(state);
 stack.pop();
 let s=start(state.seed,state.initialProfile,state.initialRevision,state.field?state.mapId:state.hunt?'hunt':state.boss?'eclipse':state.clear,state.prep||state);
 for(const c of stack)s=step(s,{...c,revision:s.revision},roll).state;
 s.rewinds=state.rewinds+1;s.revision=state.revision+1;
 s.commandLog=[...structuredClone(state.commandLog),structuredClone(cmd)];
 const events=[{kind:'rewind',id:'neo',left:5-s.rewinds}];
 s.history.push({round:s.round,events});
 return {ok:true,state:s,events};
}
export function step(state,cmd,roll){
 const fail={ok:false,state,events:[]};
 if(!cmd||cmd.revision!==state.revision)return fail;
 if(cmd.type==='rewind')return canRewind(state)?rewind(state,cmd,roll):fail;
 if(cmd.type==='retry'&&state.phase==='result')
  return {ok:true,state:start(Number.isSafeInteger(cmd.seed)?cmd.seed:state.seed,state.profile,state.revision+1,state.field?state.mapId:state.hunt?'hunt':state.boss?'eclipse':state.clear,cmd.prep||state.prep||state),events:[]};
 if(!['player','link'].includes(state.phase))return fail;
 const s=structuredClone(state),events=[];
 if(!apply(s,cmd,events,roll))return fail;
 exchange(s,events);
 s.commandLog.push(structuredClone(cmd));s.revision++;
 s.history.push({round:state.round,events});
 return {ok:true,state:s,events};
}
export function record(s){
 const {seed,initialRevision,commandLog}=s;
 if(s.field)return {seed,rulesVersion:4,mapId:s.mapId,initialRevision,profile:s.initialProfile,commandLog,prep:s.prep};
 return {...(s.recipes.length||Object.keys(s.bonds).length?{prep:{recipes:s.recipes,bonds:s.bonds}}:{}),seed,rulesVersion,mapId:s.mapId,initialRevision,profile:s.initialProfile,commandLog};
}
export function replay(data,roll){
 const large=data?.rulesVersion===4&&ids.some(id=>data.mapId==='EXP/'+id);
 if(!large&&(data?.rulesVersion!==rulesVersion||![mapId,'GARDEN','HUNT','ECLIPSE'].includes(data.mapId))||!Number.isSafeInteger(data.seed)||
    !Number.isSafeInteger(data.initialRevision)||!Array.isArray(data.commandLog)||!large&&data.commandLog.length>40)throw Error('전투 저장 오류');
 let s=start(data.seed,data.profile,data.initialRevision,large?data.mapId:data.mapId==='HUNT'?'hunt':data.mapId==='ECLIPSE'?'eclipse':data.mapId==='GARDEN',data.prep);
 for(const c of data.commandLog){
  const r=step(s,c,roll);
  if(!r.ok||c.type==='retry')throw Error('전투 명령 오류');
  s=r.state;
 }
 return s;
}
// 일반 결과에서 실제로 남는 위험을 복제본에서만 미리 본다.
export function project(preview,id,a){
 const s=structuredClone(preview.state),u=s.units[id];
 const events=[];
 u.acted=true;
 perform(s,u,a,events,arrive,()=>9999);
 if(s.prep?.counter===1){
  s.counter=events.find(e=>e.reaction)||null;
  if(!u.hp)fall(s,u,events);
  if(!allies(s).length){s.intents=[];return s}
 }
 if(s.operation)checkIncidents(s,events);
 refresh(s);
 if(s.clear&&outcome(s,[])==='win'||s.objective.holder&&pos(s.units[s.objective.holder])==='D8')s.intents=[];
 return s;
}
