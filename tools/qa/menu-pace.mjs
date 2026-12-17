// node tools/qa/menu-pace.mjs tmp/pace20/after all 613
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {createGame} from '../../src/game/state.js';
import {serialize,deserialize} from '../../src/core/save.js';
import {dispatch} from '../../src/game/engine.js';
import {yeoniProgress} from '../../src/data/yeoni-level.js';
import {installment} from '../../src/ui/sheets.js';
import {story} from './cafe-career.mjs';
import {hunt,prepare,service,visible} from './menu-days.mjs';
const [out='tmp/pace20',route='daily',seed='613',limit='48',interval='3']=process.argv.slice(2);
const dir=out+'/'+route+'-'+seed+'-'+interval;
mkdirSync(dir,{recursive:true});
let s=createGame({seed:Number(seed)});
const cmd=(type,args={})=>dispatch(s,{type,...args});
assert.ok(cmd('story.seen',{id:'prologue'}).ok);story(s);
const rows=[],recipes={},levels={};
function record(phase){
 const {level,xp}=yeoniProgress(s),day=s.day;
 levels[level]??={day,phase,xp};
 for(const id of visible(s))recipes[id]??={day,phase,level};
}
for(let i=0;i<Number(limit)&&!s.calendar.ended;i++){
 const day=s.day;
 assert.equal(day,i+1);assert.ok(!s.meta.devData&&!s.auto);
 record('시작');
 const seconds=(route==='all'||route==='mixed'&&day%3===2)&&s.huntUnlocked&&s.hunter.maxStage<=88?hunt(s):0;
 story(s);
 if(s.moonstone&&day%4===0)cmd('moonstone.exchange',{qty:s.moonstone});
 record('사냥');prepare(s,route);story(s);
 // 분기 마지막 달, 월말 이자로 잔액이 소진되기 전에 UI와 동일한 금액을 수동 상환하는 경로
 if(process.argv.includes('--pay')&&day%12===0&&installment(s)>0){
   assert.ok(cmd('debt.repay',{amount:installment(s),requestId:'manual'+day}).ok);story(s);
 }
 record('준비');
 const pre=yeoniProgress(s).xp;
 const start=cmd('shift.start');assert.ok(start.ok,start.reason);
 const actions=service(s,Number(interval));
 record('마감');
 const {level,xp,counts}=yeoniProgress(s);
 const row={day,level,xp,cafe:xp-pre,counts:{...counts},actions,served:s.lastSettlement.servedCount,menus:visible(s).length,rank:s.bondRank.luna_sis,depth:s.hunter.maxStage,seconds,gold:s.gold};
 rows.push(row);
 console.log(day,level,xp,row.cafe,row.served,row.menus,row.rank,row.depth,seconds);
 if(day===1||levels[level]?.day===day||row.menus===25)writeFileSync(dir+'/day'+day+'.json',serialize(s));
 assert.ok(cmd('settlement.close').ok);story(s);
 const save=deserialize(serialize(s));assert.ok(save.ok);s=save.state;
 if(s.paused)assert.ok(cmd('resume').ok);
 writeFileSync(dir+'/pace.json',JSON.stringify({route,seed,interval,levels,recipes,rows},null,1));
 if(level>=10&&(route!=='all'||row.menus===25))break;
}
console.log('종료',s.day,s.calendar.endingId,Object.keys(recipes).length);
