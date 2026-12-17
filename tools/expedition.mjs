import {expedition,command,step,record,replay,preview} from '../src/rpg/battle.js';
import {campaignIds as ids} from '../src/rpg/fields.js';
import {units,pos,allies,dist,reachable,cost,neighbors,tile,damage} from '../src/rpg/board.js';
import {actions} from '../src/rpg/actions.js';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
// 실제 이동과 행동만 보내는 회귀용 자동 플레이. 게임 화면에 정답을 노출하지 않는다.
export function trial(id,seed=613,normal=false,prep={},avoidRisk=true,profile=null){
 let s=expedition(id,prep,seed,profile);
 const roll=normal?()=>9999:undefined;
 const send=c=>{const r=step(s,c,roll);assert.ok(r.ok);s=r.state};
 while(!s.result&&s.round<=40)send(choose(s,avoidRisk));
 assert.deepEqual(replay(record(s),roll),s);return s;
}
// 연속 플레이에서도 실제 저장을 읽어 한 수만 결정한다.
export function choose(s,avoidRisk=true){
  const id=s.field;
  if(s.pendingLink)return {type:'link',revision:s.revision,to:null};
  const foes=units(s).filter(w=>w.enemy),d={},queue=foes.map(pos);
  const op=s.operation;
  const goal=!op?null:op.kind==='boss'?id==='river'&&!s.boardChanges.gate?s.key:id==='eclipse'&&!op.unsealed?op.site:null:op.kind==='defend'?op.site:op.carrier?op.exit:op.site;
  const guide=goal&&(op.carrier||allies(s).sort((a,b)=>dist(pos(a),goal)-dist(pos(b),goal))[0]?.id);
  const g={},route=goal?[goal]:[];
  if(goal)g[goal]=0;
  for(const p of route)for(const q of neighbors(p))if(isFinite(cost(s,q))&&g[q]===undefined){g[q]=g[p]+1;route.push(q)}
  if(!queue.length&&goal)queue.push(goal);
  for(const p of queue)d[p]=0;
  for(const p of queue)for(const q of neighbors(p))if(isFinite(cost(s,q))&&d[q]===undefined){d[q]=d[p]+1;queue.push(q)}
  let best;
  for(const u of allies(s).filter(u=>!u.acted)){
   for(const {p,path} of Object.values(reachable(s,u).stops)){
    if(!op&&p===s.key)continue;
    const sample={...s,history:[],commandLog:[]};
    const pv=preview(sample,u.id,p),copy=pv.state,v=copy.units[u.id];
    const risk=avoidRisk?copy.intents.flatMap(i=>i.hits).filter(h=>h.p===p).reduce((n,h)=>n+h.amount,0):0;
    for(const a of pv.actions){
     if(!['attack','wait','heal','cut'].includes(a.action)&&!(op&&['smash','aim'].includes(a.action)))continue;
     const target=copy.units[a.target],amount=a.chance?.amount?.[0]||0;
     const score=(a.action==='heal'?amount*2:amount*3+(target&&target.hp<=amount?18:0))+(a.action==='cut'?3:0)-d[p]*2-risk*1.7+(tile(s,p)==='m'&&u.hp<u.maxHp?2:0)-path.length*.01+(guide===u.id?(p===goal?45:0)-(g[p]??50)*4:0);
     if(!best||best.score<score)best={score,cmd:{type:'turn',revision:s.revision,id:u.id,path,action:a.action,target:a.target,to:a.to}};
    }
   }
  }
  return best?.cmd||{type:'end',revision:s.revision};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 for(const id of ids)for(const normal of [false,true]){
  const s=trial(id,613,normal,process.argv.includes('--raid')?{raid:1}:{});
  console.log(id,normal?'일반 고정':'시드',s.result,s.round,s.commandLog.length);
  if(s.result!=='win'||s.boardChanges.gate||s.boardChanges.bridge)process.exitCode=1;
 }
}
