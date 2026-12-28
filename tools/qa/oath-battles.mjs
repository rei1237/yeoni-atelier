// 별도 전투에서 각 진영 권장 레벨로 실제 이동, 수문·봉인, 카드 마무리, 저장 재생을 검증한다.
import {choose} from '../expedition.mjs';
import {expedition,step,record,replay} from '../../src/rpg/battle.js';
import {allies} from '../../src/rpg/board.js';
import {gain,fieldLevel} from '../../src/rpg/growth.js';
import {dealOath,readChain} from '../../src/rpg/oath.js';
import {practiceBattle} from '../../src/rpg/practice.js';
import assert from 'node:assert/strict';

function link(s){
 let best;
 for(let i=0;i<5;i++)for(let j=0;j<5;j++)for(let k=0;k<5;k++){
  const picks=[i,j,k],c=readChain(s,picks);
  if(!c)continue;
  const score=(c.after?0:500)+c.amount+c.shield*1.17+c.light*.5;
  if(!best||score>best.score)best={picks,score};
 }
 return {type:'oath',revision:s.revision,picks:best.picks};
}
for(const id of ['practice','river','hunt','eclipse']){
 let s=practiceBattle(true);
 if(id!=='practice'){
  const {practice,...prep}=s.prep;
  const sample=expedition(id,prep);
  for(const u of allies(sample))gain(sample,u,(fieldLevel(sample.operation.n)-1)*100,[]);
  const profile=Object.fromEntries(allies(sample).map(u=>[u.id,Object.fromEntries(
   ['level','xp','growthIndex','growthSeed','statGains','growthCounters','learnedPassives','rewardIds','actorId','form'].map(k=>[k,u[k]]))]));
  s=expedition(id,prep,613,profile);
 }
 let rounds=0;
 while(!s.result&&s.round<=12){
  const c=dealOath(s)?link(s):choose(s);
  const r=step(s,c);
  if(c.type==='oath')rounds++;
  assert.ok(r.ok);
  s=r.state;
 }
 console.log(id,s.result,s.round,'턴',rounds,'연계',s.history.at(-1).events.map(e=>e.kind).join('·'),allies(s).map(u=>u.hp));
 assert.deepEqual(replay(record(s)),s);
 if(s.result!=='win')process.exitCode=1;
}
