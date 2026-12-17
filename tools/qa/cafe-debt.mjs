// node tools/qa/cafe-debt.mjs tmp/debt21/after cafe 613 6
// 카페에서만 2년간 영업한다. 지명은 host 경로에서만 수락한다.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {createGame} from '../../src/game/state.js';
import {serialize,deserialize} from '../../src/core/save.js';
import {dispatch} from '../../src/game/engine.js';
import {cafeProgress} from '../../src/game/cafe-growth.js';
import {story} from './cafe-career.mjs';
import {prepare,service} from './menu-days.mjs';
import {installment} from '../../src/ui/sheets.js';

const [dir='tmp/debt21',route='cafe',seed='613',interval='6']=process.argv.slice(2);
const manual=process.argv.includes('--pay');
assert.ok(['cafe','host','basic'].includes(route));
mkdirSync(dir,{recursive:true});
let s=createGame({seed:Number(seed)});
const cmd=(type,args={})=>{const r=dispatch(s,{type,...args});assert.ok(r.ok,type+' '+r.reason)};
cmd('story.seen',{id:'prologue'});
const rows=[];
for(let day=1;day<=96&&!s.calendar.ended;day++){
 assert.equal(s.day,day);
 assert.ok(!s.auto&&!s.meta.devData);
 story(s);
 if(route!=='basic')prepare(s,'cafe');
 story(s);
 const paid=manual?installment(s):0;
 if(paid)cmd('debt.repay',{amount:paid,requestId:'early'+day});
 story(s);
 cmd('shift.start');
 service(s,Number(interval),route==='host');
 const r=s.lastSettlement;
 const row={day,level:cafeProgress(s).level,served:r.growth.delivered,sales:r.sales,cost:r.ingredientCost,
  fees:r.hostFees,hosts:r.hostings.length,tips:r.baseTips+r.feverTips,interest:r.interest?.due||0,added:r.interest?.added||0,
  paid:paid+(r.creditor?.paid||0),repaid:s.repaidTotal,debt:s.debt,gold:s.gold};
 rows.push(row);
 if(day%12===0||s.calendar.ended){
  const summary={day,level:row.level};
  for(const key of ['served','sales','cost','fees','hosts','tips','interest','added','paid'])summary[key]=rows.slice(-12).reduce((n,x)=>n+x[key],0);
  console.log(Object.values({...summary,debt:s.debt,gold:s.gold}).join(' '));
 }
 cmd('settlement.close');story(s);
 const save=deserialize(serialize(s));assert.ok(save.ok);s=save.state;
 if(s.paused&&!s.calendar.ended)cmd('resume');
}
const ending=s.calendar.endingId;
console.log(route,seed,interval,ending,rows.length,s.debt,s.gold);
writeFileSync(dir+'/'+[route,seed,interval,manual?'pay':'auto'].join('-')+'.json',JSON.stringify({route,seed,interval,manual,ending,rows},null,1));
if(process.argv.includes('--clear')){
 assert.equal(rows.length,96);assert.equal(s.debt,0);assert.ok(['clear','grand'].includes(ending));
 if(route!=='host')assert.ok(rows.every(r=>!r.hosts&&!r.fees));
}
