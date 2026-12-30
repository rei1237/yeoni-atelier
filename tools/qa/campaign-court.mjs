// Chrome이 남긴 현재 전장만 읽는다. 선택은 공개된 손패·경로·행동 미리보기로 제한한다.
import {dealOath,readChain} from '../../src/rpg/oath.js';
import {blockade} from '../../src/rpg/operation.js';
import {allies,units,pos,neighbors,cost,reachable,reach,tile} from '../../src/rpg/board.js';
import {techniqueNames,splash} from '../../src/rpg/techniques.js';
import {preview,project} from '../../src/rpg/battle.js';

function oathOrder(s,deal){
 const o=s.operation,closed=blockade(s)==='closed';
 let best;
 for(const target of deal.targets){
  const main=o.kind==='boss'&&target===s.oath.target;
  const repeat=o.answers?.[target];
  for(let i=0;i<5;i++)for(let j=0;j<5;j++)for(let k=0;k<5;k++){
   if(i===j||j===k||i===k)continue;
   const picks=[i,j,k],c=readChain(s,picks,target);
   const healing=c.heals?.reduce((v,h)=>v+h.amount,0)||0;
   const support=(c.march?6:0)+(c.silence?5:0)+healing+c.shield*1.5+c.light*.5;
   // 수문장의 경계 돌파, 같은 지휘관 두 번 또는 두 지휘관 각 한 번의 봉쇄 해제.
   const seal=closed?(o.pairedSeal?(repeat?0:50):repeat?75:40):0;
   const response=c.countered?9+seal+(main?48:0):0;
   const score=c.amount+support+response-(c.recoil?.amount||0)*2+(c.after?0:main?999:closed?200:20);
   if(!best||score>best.score)best={score,picks,target};
  }
 }
 return {type:'oath',revision:s.revision,picks:best.picks,...(s.oath.targets?{target:best.target}:{})};
}

function distances(s,queue){
 const d=Object.fromEntries(queue.map(p=>[p,0]));
 for(const p of queue)for(const q of neighbors(p))if(d[q]==null&&Number.isFinite(cost(s,q))){
  d[q]=d[p]+1;queue.push(q);
 }
 return d;
}

export function courtOrder(s,avoidRisk=true){
 const revision=s.revision,o=s.operation;
 if(s.pendingLink)return {type:'link',revision,to:null};
 const deal=dealOath(s);
 if(deal)return oathOrder(s,deal);
 const boss=o.kind==='boss',defense=o.kind==='defend';
 const goal=boss?(s.field==='river'&&!s.boardChanges.gate?s.key:s.field==='eclipse'&&!o.unsealed?o.site:null):
  o.carrier?o.exit:o.site;
 const route=distances(s,goal?[goal]:[]);
 const guide=goal&&(o.carrier||allies(s).sort((a,b)=>(route[pos(a)]??99)-(route[pos(b)]??99))[0]?.id);
 const foes=units(s).filter(v=>v.enemy),main=boss&&s.units[s.oath.target];
 const front=distances(s,main?.hp?[pos(main)]:foes.map(pos));
 let best;
 for(const u of allies(s).filter(u=>!u.acted)){
  const leader=u.id===guide;
  const rank=({p,path})=>{
   const near=front[p]??30;
   const gain=(route[pos(u)]??40)-(route[p]??40);
   const progress=leader?(p===goal?defense?25:200:0)+gain*(defense?3:avoidRisk?15:21):
    !boss&&!defense?gain*4:0;
   return progress-near*(boss?5:2)+(near<=reach(s,u,p)?10:0)+(tile(s,p)==='m'&&u.hp<u.maxHp?3:0)-path.length*.05;
  };
  const cells=Object.values(reachable(s,u).stops).map(a=>({...a,value:rank(a)})).sort((a,b)=>b.value-a.value);
  const shortlist=cells.slice(0,avoidRisk?9:14);
  // 위협받는 자리 외에 수풀과 제자리 방어도 고려한다.
  for(const c of cells)if((!c.path.length||tile(s,c.p)==='f')&&!shortlist.includes(c))shortlist.push(c);
  for(const {p,path,value} of shortlist){
   const pv=preview({...s,commandLog:[],history:[]},u.id,p);

   for(const a of pv.actions){
    if(!techniqueNames[a.action]&&!['attack','wait','heal','cut','secret','pass'].includes(a.action))continue;
    const v=s.units[a.target],amount=a.chance?.amount?.[0]||0;
    const kill=v?.enemy&&amount>=v.hp;
    let benefit=a.action==='heal'?2*amount:3*amount+(kill?18:0)+(a.action==='cut'?4:0);
    if(techniqueNames[a.action])benefit+=splash(pv.state,a.action,v).length*amount-3;
    if(a.action==='pass')benefit=route[pos(v)]<route[p]?65:-100;
    if(a.secret){
     const {hits,heals,shields,cost}=a.secret;
     benefit+=hits.slice(1).reduce((v,h)=>v+h.amount*2,0)+heals.reduce((v,h)=>v+h.amount*2,0)+shields.length*6-cost*2;
    }
    if(v&&v===main&&amount)benefit+=kill?999:60;
    const after=project(pv,u.id,a);
    const hits=after.intents.flatMap(i=>i.hits);
    const risk=hits.reduce((n,h)=>n+(h.target===u.id?h.loss:0),0)+(after.counter?.amount||0);
    const shared=hits.reduce((n,h)=>n+(h.target!==u.id?h.loss:0),0);
    const lethal=risk>=u.hp-(a.secret?.cost||0);
    const cover=tile(s,p)==='f'?8:0;
    const score=value+benefit+cover-risk*(avoidRisk?3.8:2.3)-shared*1.4-(lethal?100:0);
    if(!best||score>best.score)best={score,cmd:{type:'turn',revision,id:u.id,path,action:a.action,target:a.target,to:a.to}};
   }
  }
 }
 return best?.cmd||{type:'end',revision};
}
