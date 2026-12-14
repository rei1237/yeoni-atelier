// 일반·어려움·고난도 모두 동일한 편성 조건과 시드로 재현한다.
// 실행 예: node tools/expedition-balance.mjs --fields=garden,river --seeds=613,614,615
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {trial} from './expedition.mjs';
import {expedition} from '../src/rpg/battle.js';
import {campaignIds as ids,difficulties,fields} from '../src/rpg/fields.js';
import {allies,units} from '../src/rpg/board.js';

const sum=(group,key)=>group.reduce((n,u)=>n+u[key],0);
export function lineup(field,difficulty){
 const s=expedition(field,{difficulty});
 const party=allies(s),foes=units(s).filter(u=>u.enemy);
 assert.equal(s.difficulty,difficulty);
 assert.equal(s.limit,undefined);
 assert.ok(foes.length>0);
 assert.equal(party.length,3);
 for(const u of units(s))assert.ok(u.hp>0&&u.atk>=0&&u.def>=0,field+' '+u.id);
 return {
  field,name:fields[field][0],difficulty:difficulties[difficulty],
  team:party.map(u=>u.id),hp:sum(party,'hp'),
  enemies:foes.length,foeHp:sum(foes,'hp'),attack:sum(foes,'atk'),defense:sum(foes,'def')
 };
}

export function measure(field,difficulty,seeds,avoidRisk=true){
 const start=lineup(field,difficulty);
 const runs=seeds.map(seed=>{
  // trial은 전투가 40라운드를 넘으면 중지하며, 종료 상태 전체를 리플레이와 대조한다.
  const s=trial(field,seed,false,{difficulty},avoidRisk);
  const survivors=allies(s);
  const hits=s.history.flatMap(h=>h.events).filter(e=>e.kind==='hit'&&s.units[e.id].enemy);
  return {seed,result:s.result||'unfinished',round:s.round,orders:s.commandLog.length,
   allies:survivors.length,damage:sum(hits,'amount')};
 });
 return {...start,avoidRisk,wins:runs.filter(r=>r.result==='win').length,runs};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {values}=parseArgs({options:{
  seeds:{type:'string',default:'613'},fields:{type:'string'},roster:{type:'boolean'},'ignore-risk':{type:'boolean'}
 }});
 const selected=values.fields?.split(',')||ids;
 const seeds=values.seeds.split(',').map(Number);
 assert.ok(selected.every(id=>ids.includes(id))&&new Set(selected).size===selected.length,'전장 ID를 확인하세요.');
 assert.ok(seeds.every(n=>Number.isSafeInteger(n)&&n>0&&n<=0xffffffff)&&new Set(seeds).size===seeds.length,'시드 목록을 확인하세요.');
 for(const field of selected)for(const difficulty of difficulties.keys()){
  const row=values.roster?lineup(field,difficulty):measure(field,difficulty,seeds,!values['ignore-risk']);
  console.log(JSON.stringify(row));
  if(row.runs?.some(r=>r.result==='unfinished'))process.exitCode=1;
 }
}
