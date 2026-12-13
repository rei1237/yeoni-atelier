import {spawnUnits,parseBoard,ECLIPSE,GARDEN,LAB,pos,at,xy,reachable,allies,damage,tide,direction} from './board.js';
import {plan,refresh} from './intents.js';
import {initGrowth,settle,activity} from './growth.js';
import {actions,perform} from './actions.js';

export const rulesVersion=3,mapId='LAB-01';
export function start(seed=613,profile=null,revision=0,mode=false){
 const boss=mode==='eclipse',clear=!!mode;
 const units=spawnUnits(clear,boss);
 const s={rulesVersion,mapId:boss?'ECLIPSE':clear?'GARDEN':mapId,clear,boss,limit:boss?6:clear?7:5,seed,rng:{seed,count:0},profileId:'dev-lab',profile,units,
  board:parseBoard(boss?ECLIPSE:clear?GARDEN:LAB,Object.values(units)),boardChanges:{bridge:false},round:1,phase:'prepare',
  revision,initialRevision:revision,commandLog:[],objective:{ground:clear?null:'D2',holder:null,trail:['D2']},
  pendingLink:null,linkUsed:false,result:null,history:[]};
 initGrowth(s);
 s.phase='player';plan(s);return s;
}
export function command(s,id,p,action,target=null,to=null){
 const path=reachable(s,s.units[id]).stops[p]?.path;
 return {type:'turn',revision:s.revision,id,path,action,target,to};
}
function finish(s,result,events){
 s.phase='result';s.result=result;s.pendingLink=null;
 settle(s,events);events.push({kind:'result',result});
}
function enemyPhase(s,events){
 if(s.round===s.limit)return finish(s,'timeout',events);
 s.phase='enemy';refresh(s);
 events.push({kind:'enemy'});
 for(const i of s.intents){
  const u=s.units[i.id];
  if(i.route.length){
   events.push({kind:'move',id:u.id,path:i.route});u.facing=direction(i.route.at(-2)||pos(u),i.route.at(-1));Object.assign(u,xy(i.route.at(-1)));
  }
  for(const {p} of i.hits){
   u.facing=direction(pos(u),p);
   const v=at(s,p);
   if(!v||v.enemy){events.push({kind:'miss',id:u.id,p});continue}
   const raw=damage(s,u,v),amount=Math.min(v.hp,Math.max(0,raw-v.shield));
   v.shield=Math.max(0,v.shield-raw);v.hp-=amount;
   events.push({kind:'hit',id:u.id,target:v.id,amount,p});
   if(!v.hp&&s.objective.holder===v.id){
    s.objective.ground=p;s.objective.holder=null;s.objective.trail.push(p+' 낙하');
    events.push({kind:'drop',id:v.id,p});
   }
   if(!allies(s).length)return finish(s,'wiped',events);
  }
 }
 s.phase='terrain';s.round++;s.linkUsed=false;
 for(const u of Object.values(s.units)){
  u.bound=0;u.acted=false;u.guard=false;u.shield=0;u.aura=0;
 }
 s.phase='player';plan(s);events.push({kind:'round',round:s.round,tide:s.clear?null:tide(s.round)});
}
export function arrive(s,u,path,events){
 if(path.length){
  events.push({kind:'move',id:u.id,path});u.facing=direction(path.at(-2)||pos(u),path.at(-1));Object.assign(u,xy(path.at(-1)));
  if(s.objective.holder===u.id)s.objective.trail.push(...path);
 }
 const p=pos(u),o=s.objective;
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
   const a=actions(s,u).find(a=>a.action===c.action&&a.target===(c.target??null)&&a.to===(c.to??null));
   if(!a)return false;
   perform(s,u,a,events,arrive,roll);
   const holder=s.units[s.objective.holder];
   if(holder&&pos(holder)==='D8')finish(s,'win',events);
  }
 }else return false;
 if(!s.result&&s.clear&&!Object.values(s.units).some(u=>u.enemy&&u.hp))finish(s,'win',events);
 if(s.phase==='player'&&!allies(s).some(v=>!v.acted))enemyPhase(s,events);
 if(!s.result)refresh(s);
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
export function step(state,cmd,roll){
 const fail={ok:false,state,events:[]};
 if(!cmd||cmd.revision!==state.revision)return fail;
 if(cmd.type==='retry'&&state.phase==='result')
  return {ok:true,state:start(Number.isSafeInteger(cmd.seed)?cmd.seed:state.seed,state.profile,state.revision+1,state.boss?'eclipse':state.clear),events:[]};
 if(!['player','link'].includes(state.phase))return fail;
 const s=structuredClone(state),events=[];
 if(!apply(s,cmd,events,roll))return fail;
 s.commandLog.push(structuredClone(cmd));s.revision++;
 s.history.push({round:state.round,events});
 return {ok:true,state:s,events};
}
export function record(s){
 const {seed,initialRevision,commandLog}=s;
 return {seed,rulesVersion,mapId:s.mapId,initialRevision,profile:s.initialProfile,commandLog};
}
export function replay(data,roll){
 if(data?.rulesVersion!==rulesVersion||![mapId,'GARDEN','ECLIPSE'].includes(data.mapId)||!Number.isSafeInteger(data.seed)||
    !Number.isSafeInteger(data.initialRevision)||!Array.isArray(data.commandLog)||data.commandLog.length>35)throw Error('전투 저장 오류');
 let s=start(data.seed,data.profile,data.initialRevision,data.mapId==='ECLIPSE'?'eclipse':data.mapId==='GARDEN');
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
 perform(s,u,a,[],arrive,()=>9999);
 refresh(s);
 if(s.clear&&!Object.values(s.units).some(v=>v.enemy&&v.hp)||s.objective.holder&&pos(s.units[s.objective.holder])==='D8')s.intents=[];
 return s;
}
