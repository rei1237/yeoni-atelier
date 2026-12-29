import test from 'node:test';
import assert from 'node:assert/strict';
import {secretSummary,secretImpact} from '../src/rpg/secret-stage.js';
import {secretDesign,secretEmblem} from '../src/rpg/secret-motifs.js';
import {secretArt} from '../src/rpg/secret-art.js';
import {extraHeroes,pioneers} from '../src/rpg/crew.js';

const action=(job,more={})=>({job,hits:[{id:'target',amount:10}],heals:[],shields:[],...more});

test('필살기 타격창은 실제 광역 피해와 회복, 보호막, 생존한 적의 봉쇄만 집계한다',()=>{
 const hits=[{id:'left',amount:8},{id:'right',amount:3}];
 assert.match(secretSummary(action('yeoni',{hits}),8),/적 2명 · 총 피해 11/);
 assert.match(secretSummary(action('neo'),11),/이동 봉쇄/);
 assert.doesNotMatch(secretSummary(action('neo'),10),/이동 봉쇄/);
 assert.match(secretSummary(action('luna',{heals:hits}),9),/동료 회복 \+11/);
 assert.match(secretSummary(action('yun',{shields:hits}),8),/아군 2명 보호막/);
});

test('12명 전원의 필살기 문장이 시전과 타격의 양 끝에서 캔버스 상태를 보존한다',()=>{
 const jobs=new Set();
 let depth=0;
 const c=new Proxy({globalAlpha:1,save(){depth++},restore(){depth--},createRadialGradient(){return {addColorStop(){}}}},
  {get:(target,key)=>target[key]??(()=>{})});
 for(const id of pioneers.concat(extraHeroes)){
  const art=secretArt({field:'garden',prep:{secret:1}},{id,secretUsed:true});
  jobs.add(art.job);
  const event=action(art.job,{heals:art.job==='luna'?[{amount:1}]:[],shields:art.job==='yun'?[{amount:6}]:[]});
  for(const quiet of [true,false])for(const impact of [false,true])for(const t of [0,.5,1]){
   secretImpact(c,id,t,impact,100,320,100,20,event,quiet);
   assert.equal(depth,0);
  }
 }
 assert.deepEqual(jobs,new Set(pioneers));
});

test('같은 직군의 동료도 각자 다른 11칸 문장과 색을 쓴다',()=>{
 const emblems=new Set(),inks=new Set();
 for(const id of pioneers.concat(extraHeroes)){
  const {ink,shade,deep,rows}=secretDesign(id);
  assert.equal(rows.length,11,id);
  for(const row of rows)assert.match(row,/^[.123]{11}$/,id);
  for(const color of [ink,shade,deep])assert.match(color,/^#[a-f0-9]{6}$/i);
  assert.match(secretEmblem(id),/viewBox="0 0 11 11"/);
  emblems.add(rows.join(''));
  inks.add(ink);
 }
 assert.equal(emblems.size,12);
 assert.equal(inks.size,12);
});
