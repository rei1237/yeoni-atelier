import test from 'node:test';
import assert from 'node:assert/strict';
import {enemyReport,impactText} from '../src/rpg/enemy-report.js';
import {threatZones} from '../src/rpg/tactical-tiles.js';
import {animate} from '../src/rpg/theater.js';

test('적의 즉시 반격과 아군의 응수를 적 차례에 받은 피해에 중복 합산하지 않는다',()=>{
 const reply={kind:'hit',reaction:true,counter:true,amount:3};
 const events=[reply,{kind:'enemy'},{kind:'hit',amount:6},reply,{kind:'round'}];
 assert.equal(enemyReport({history:[{events}]}),'적 1회 공격 · 피해 6 · 아군 반격 1회 · 준 피해 3');
 assert.equal(impactText(reply).text,'반격 3');
});

test('적 차례 요약은 직전 아군 공격과 다음 라운드 회복을 합산하지 않는다',()=>{
 const s={history:[]};
 assert.equal(enemyReport(s),'');
 s.history.push({events:[
  {kind:'hit',amount:10},{kind:'enemy'},{kind:'move',id:'wing'},
  {kind:'hit',amount:4,absorbed:3,guarded:1},{kind:'miss',dodge:true},
  {kind:'heal',amount:3,terrain:true},{kind:'arrival'},{kind:'round'}
 ]},{events:[{kind:'hit',amount:12}]});
 assert.equal(enemyReport(s),'적 1명 이동 · 2회 공격 · 피해 4 · 방어 1 · 보호막 3 · 회피 1회 · 증원 1명');
 s.history.push({events:[{kind:'enemy'},{kind:'hit',amount:1},{kind:'result'}]});
 assert.equal(enemyReport(s),'적 1회 공격 · 피해 1');
 s.history.push({events:[{kind:'enemy'},{kind:'round'}]});
 assert.equal(enemyReport(s),'적 대기 · 피해 0');
 assert.deepEqual(impactText({kind:'hit',amount:0,absorbed:2}),{text:'피해 0',blocked:'보호막 2'});
});

test('이동 후 고지 사거리의 빈칸과 재조준은 빨강, 나머지 탐색 칸은 주황, 기존 저장은 원래 예고',()=>{
 const s={prep:{retarget:1},board:{C3:'h'},boardChanges:{},
  units:{wing:{x:1,y:2,range:2},bell:{x:2,y:1,range:1}},
  intents:[
   {id:'wing',route:['C3'],cells:['F3','G3'],hits:[{p:'B3'}],fallbackCells:['B3','C1','C4']},
   {id:'bell',route:[],cells:['C1'],hits:[],fallbackCells:[]}
  ]};
 assert.deepEqual(threatZones(s),{danger:new Set(['F3','B3','C1']),fallback:new Set(['C4'])});
 assert.deepEqual(threatZones(s,'wing').fallback,new Set(['C1','C4']));
 delete s.prep.retarget;
 assert.deepEqual(threatZones(s),{danger:new Set(['B3']),fallback:new Set()});
});

test('일반 적은 전장에서 한 번 타격하고 대상이 있는 회피는 체력과 보호막을 차감하지 않는다',async t=>{
 const events=[{kind:'enemy'},
  {kind:'hit',id:'wing',target:'neo',p:'A2',amount:3,guarded:1,absorbed:2},
  {kind:'miss',id:'wing',target:'neo',p:'A2',dodge:true}];
 const view={units:{wing:{id:'wing',name:'잉크',x:0,y:0,enemy:true},neo:{id:'neo',name:'영냥이',x:0,y:1,hp:10,shield:2}}};
 const frames=[];
 const opts={pref:{reduce:true},paint:f=>frames.push(f),hint:()=>{},flash:{},report:()=>'',skip:()=>false,enemyTurn:()=>{}};
 await animate(view,events,opts);
 assert.equal(frames.length,0);
 const globals=['document','requestAnimationFrame'];
 const old=globals.map(k=>Object.getOwnPropertyDescriptor(globalThis,k));
 t.after(()=>globals.forEach((k,i)=>old[i]?Object.defineProperty(globalThis,k,old[i]):delete globalThis[k]));
 globalThis.document={hidden:false};
 globalThis.requestAnimationFrame=cb=>cb(performance.now()+10000);
 opts.pref.reduce=false;
 await animate(view,events,opts);
 assert.equal(view.units.neo.hp,7);
 assert.equal(view.units.neo.shield,0);
 assert.ok(frames.some(f=>f.enemyStrike&&f.cast==='wing'&&f.a[1]<f.b[1]));
 assert.ok(frames.some(f=>f.text==='피해 3'&&f.blocked==='방어 1 · 보호막 2'));
 assert.ok(frames.some(f=>f.evade==='neo'&&f.text==='회피 · 피해 0'));
 view.units.wing.hp=9;
 await animate(view,[{kind:'hit',reaction:true,counter:true,id:'neo',target:'wing',p:'A1',amount:4}],opts);
 assert.equal(view.units.wing.hp,5);
 assert.ok(frames.some(f=>f.text==='반격 4'));
 assert.ok(frames.some(f=>f.cast==='neo'&&f.a[1]>f.b[1]));
});
