import {trial} from '../expedition.mjs';
import {fieldOrder} from '../../src/rpg/episodes.js';
import {writeFileSync} from 'node:fs';
const results=[],out=process.argv[2]||'tmp/year17/curve.json';
const base={operation:1,raid:1,growth:1,traits:1,storyCrew:true,pace:process.argv.includes('--old')?undefined:1};
let profile=null;
for(const [index,id] of fieldOrder.entries()){
 const checks=[['regular',0,0],['large',0,1]];
 if(index%4===0||['hunt','river','eclipse','road51','hill'].includes(id))checks.push(['hard',1,1],['elite',2,1],['bench',0,1],['risk',0,1],['riskHard',1,1],['riskElite',2,1]);
 let next;
 for(const [kind,difficulty,front] of checks){
  const prep={...base,front,difficulty};
  if(kind==='bench')Object.assign(prep,{team:['neo','yeoni','luna_sis'],recruits:['luna_sis']});
  const s=trial(id,613,false,prep,!kind.startsWith('risk'),profile);
  const party=Object.values(s.units).filter(u=>!u.enemy),foes=Object.values(s.units).filter(u=>u.enemy);
  const hp=party.reduce((n,u)=>n+u.hp,0)/party.reduce((n,u)=>n+u.maxHp,0);
  if(kind==='large'&&s.result==='win')next=s.profile;
  const damage=s.history.flatMap(r=>r.events).filter(e=>e.kind==='hit'&&s.units[e.id]?.enemy).reduce((n,e)=>n+e.amount,0);
  const row={damage,n:index+1,id,kind,result:s.result,round:s.round,fallen:party.filter(u=>!u.hp).length,hp:Math.round(100*hp),levels:party.map(u=>u.level),enemy:foes[0].level};
  results.push(row);console.log(Object.values(row).join(' '));
 }
 profile=next||profile;
 writeFileSync(out,JSON.stringify(results));
}
