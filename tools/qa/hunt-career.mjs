// 일반 카페 저장에서 엔진 명령으로만 진행한다. 실제 시간 브라우저 플레이와 별도의 자동 검사.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {deserialize,serialize} from '../../src/core/save.js';
import {interestDue,creditorView} from '../../src/game/creditor.js';
import {TEMP} from '../../src/config/balance.temp.js';
import {dispatch} from '../../src/game/engine.js';
import {story,work} from './cafe-career.mjs';
import {botHunt} from '../sim-hunt.mjs';

const [seed,out,goal='100',days='70']=process.argv.slice(2);
mkdirSync(out,{recursive:true});
let s=deserialize(readFileSync(seed,'utf8')).state;
assert.equal(s.meta.devData,false);
const log=[];
const cmd=(type,args={})=>dispatch(s,{type,...args});
if(s.mode==='settlement')assert.ok(cmd('settlement.close').ok);
story(s);
for(let i=0;i<Number(days)&&s.hunter.maxStage<=Number(goal);i++){
 assert.equal(s.mode,'prep');
 assert.ok(!s.auto&&!s.meta.devData);
 const depth=s.hunter.maxStage,day=s.day;
 if(s.gold<22000&&s.moonstone>=48)cmd('moonstone.exchange',{qty:48});
 const before=s.gold,moon=s.moonstone;
 for(let level=0;level<10;level++)if(s.gold>4000)cmd('hunt.train',{level});
 const cost=before-s.gold;
 for(let n=0;n<3&&s.gold>=7000;n++)if(!cmd('armory.buy',{id:'tonic'}).ok)break;
 for(const id of ['fluff_cape','churu_magnet','crescent_wand'])if(s.gold>40000)cmd('gear.buy',{id});
 for(const id of ['aura','orbit','bell','whisker','hat','crescent'])cmd('armory.learn',{id});
 for(const line of ['forge','charm'])for(let n=0;n<8&&cmd('armory.tech',{line}).ok;n++);
 for(const id of ['bolt','orbit','aura'])cmd('armory.tech',{line:'evo',id});
 for(let n=0;n<200;n++){
  const {power=0,vitality=0,stride=0}=s.armory.upgrades.neo||{};
  const id=stride<Math.min(12,power/4)?'stride':vitality<power*.9?'vitality':'power';
  if(!cmd('armory.enhance',{who:'neo',id}).ok)break;
 }
 const ready={day,depth,orders:s.stats.served,gold:before,training:cost,provisions:before-cost-s.gold,moon,spent:moon-s.moonstone,levels:{...s.armory.upgrades.neo}};
 writeFileSync(out+'/d'+day+'.json',serialize(s));
 let soups=0;
 const result=botHunt(s,depth,false,(state,h)=>{
  if(!h.trail?.choice&&h.hp<h.maxHp*.85)cmd('hunt.trail',{choice:'rest'});
  if(h.hp<h.maxHp*.55&&state.armory.supplies.tonic&&cmd('hunt.supply',{id:'tonic'}).ok)soups++;
 });
 const row={...ready,soups,cleared:result.cleared,level:result.careerLevel,status:result.status,seconds:Math.floor(result.elapsedMs/1000),earned:s.moonstone-moon+ready.spent};
 console.log(day,depth,row.cleared,row.status,row.seconds,row.soups,row.level,JSON.stringify(row.levels),row.earned);
 story(s);
 if(day%4===0&&s.moonstone){
  const m=creditorView(s)?.milestone;
  const target=interestDue(s)+50000+(m?.monthIdx===day/4-1?m.need:0);
  const qty=Math.min(s.moonstone,Math.ceil((target-s.gold)/TEMP.MOONSTONE_GOLD));
  if(qty>0)cmd('moonstone.exchange',{qty});
 }
 row.cafe=work(s);log.push(row);
 writeFileSync(out+'/runs.json',JSON.stringify(log,null,2));
 s=deserialize(serialize(s)).state;
 if(s.paused)assert.ok(cmd('resume').ok);
}
assert.ok(s.hunter.maxStage>Number(goal),'기간 내 목표 단계 미달');
