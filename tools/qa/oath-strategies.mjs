// 3개 보스의 동일한 출전 기록을 각 전략으로 다시 플레이한다.
// node tools/qa/oath-strategies.mjs <52전 기록 폴더> [18|32|52] [--all]
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {choose} from '../expedition.mjs';
import {expedition,step,record,replay} from '../../src/rpg/battle.js';
import {allies} from '../../src/rpg/board.js';
import {dealOath,readChain} from '../../src/rpg/oath.js';

const dir=process.argv[2];
if(!dir)throw Error('52전 출전 기록 폴더를 지정하세요.');
const indices=[0,1,2,3,4];
const orders=indices.flatMap(a=>indices.flatMap(b=>indices.map(c=>[a,b,c]))).filter(p=>new Set(p).size===3);
const key=p=>p.map(n=>n+1).join('');
const symbol=c=>c.kind[0];
const signs=c=>c.cards.map(symbol).join('');
const score=c=>c.amount+c.shield*.7+c.light*.5+(c.countered?9:0)-(c.recoil?.amount||0)+
 (c.heals||[]).reduce((a,h)=>a+h.amount*.55,0)+(c.after?0:500);
const best=(options,rate)=>options.map(c=>[rate(c),c]).sort((a,b)=>b[0]-a[0])[0][1];
const sigils=['f','t','l'];
const sequences=sigils.flatMap(a=>sigils.flatMap(b=>sigils.map(c=>a+b+c)));
for(const n of [18,32,52]){
 if(Number(process.argv[3])&&Number(process.argv[3])!==n)continue;
 const {run,stats}=JSON.parse(readFileSync(join(dir,n+'.json')));
 function fight(oath,policy){
  let s=expedition(stats.id,{...run.prep,oath},run.seed,run.profile,run.initialRevision);
  const rounds=[],coverage=new Map();
  while(!s.result){
   let cmd;
   if(policy!=='off'&&dealOath(s)){
    const options=orders.map(picks=>({...readChain(s,picks),picks}));
    const fixed=orders.findIndex(p=>key(p)===policy);
    const adaptive=policy==='read';
    const c=fixed>=0?options[fixed]:best(options,h=>adaptive?score(h):
     // 고정 문양이 없으면 자리가 일치하는 장수가 가장 많은 패를 택한다.
     [...signs(h)].reduce((a,v,i)=>a+Number(v===policy[i]),0));
    if(adaptive)for(const row of options){
     const k=key(row.picks);
     const a=coverage.get(k)||{k,count:0,damage:0};
     a.count+=Number(oath===1?row.broken:row.countered);
     a.damage+=row.amount;coverage.set(k,a);
    }
    rounds.push({order:key(c.picks),suits:signs(c),pass:oath===1?c.broken:c.countered,art:c.art?.name,burst:c.burst,amount:c.amount});
    cmd={type:'oath',revision:s.revision,picks:c.picks};
   }else cmd=choose(s);
   const r=step(s,cmd);
   assert.ok(r.ok);s=r.state;
  }
  assert.deepEqual(replay(record(s)),s);
  const summary={n,oath,policy,result:s.result,turns:s.round,commands:s.commandLog.length,alive:allies(s).length,
   hp:allies(s).reduce((a,u)=>a+u.hp,0),counters:rounds.filter(c=>c.pass).length,damage:rounds.reduce((a,c)=>a+c.amount,0)};
  if(policy==='read'){
   summary.rounds=rounds;
   summary.perfect=[...coverage.values()].filter(c=>c.count===rounds.length).length;
   summary.fixedBest=best([...coverage.values()],c=>c.count*500+c.damage);
  }
  console.log(JSON.stringify(summary));return summary;
 }
 fight(1,'123');fight(1,'read');
 const read=fight(2,'read');
 const policies=process.argv.includes('--all')?[...orders.map(key),...sequences]:
  ['123','412',read.fixedBest.k,'ftl','ltf','tlf','fff'];
 for(const policy of new Set(['off',...policies]))fight(2,policy);
}
