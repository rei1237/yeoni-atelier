import test from 'node:test';
import assert from 'node:assert/strict';
import {expedition,step,record,replay} from '../src/rpg/battle.js';
import {fieldLevel,settle,activity,growthReceipt} from '../src/rpg/growth.js';
import {dist,pos,reach} from '../src/rpg/board.js';
import {fieldOrder} from '../src/rpg/episodes.js';
import {nextWaves} from '../src/rpg/operation.js';
const old={front:1,operation:1,raid:1,growth:1,traits:1,storyCrew:true};
const current={...old,pace:1};
const campaign={...current,campaign:1,pincer:1,moonRank:2};

test('활동과 첫 승리의 실제 저장량을 구분하고 재도전·패배·최고 레벨은 부풀리지 않는다',()=>{
 const s=expedition('road05',campaign);
 const neo=s.units.neo;
 neo.level=6;neo.xp=90;
 s.initialProfile={neo:{level:6,xp:90,rewardIds:[]}};
 activity(s,neo,25,false,[]);
 s.result='timeout';
 assert.equal(growthReceipt(s,'neo').total,0);
 s.result='win';settle(s,[]);
 assert.deepEqual(growthReceipt(s,'neo'),{fresh:true,total:43,active:25,bonus:18});
 const repeat=expedition('road05',campaign,613,s.profile);
 activity(repeat,repeat.units.neo,12,false,[]);
 repeat.result='win';settle(repeat,[]);
 assert.deepEqual(growthReceipt(repeat,'neo'),{fresh:false,total:0,active:0,bonus:0});
 const last=expedition('eclipse',campaign,613,{neo:{...s.profile.neo,level:29,xp:98}});
 activity(last,last.units.neo,25,false,[]);
 last.result='win';settle(last,[]);
 assert.deepEqual(growthReceipt(last,'neo'),{fresh:true,total:2,active:2,bonus:0});
});

test('늦게 합류한 동료와 나루 수문장 보정은 신규 출전에만 적용한다',()=>{
 for(const prep of [current,campaign]){
  const s=expedition('river',prep);
  assert.equal(s.units.bell.hp,16+Math.floor((fieldLevel(18)-1)*1.5)+(prep.campaign?28:0));
  const r=step(s,{type:'end',revision:s.revision});
  assert.ok(r.ok);assert.deepEqual(replay(record(r.state)),r.state);
  activity(s,s.units.neo,12,false,[]);
  assert.equal(s.units.neo.activity,prep.campaign?18:12);
  activity(s,s.units.neo,25,false,[]);
  assert.equal(s.units.neo.activity,30);
 }
});

test('일반 난이도의 측면 차단은 두 번째 지역부터 인접한 양옆까지 예고한다',()=>{
 let spread=0;
 for(const [index,id] of fieldOrder.entries()){
  const s=expedition(id,campaign);
  for(const i of s.intents){
   if(!i.goal||i.hits.length<=1)continue;
   const u=s.units[i.id],p=i.route.at(-1)||pos(u);
   assert.ok(index>=12);assert.equal(u.role,'flank');
   for(const hit of i.hits){
    assert.equal(dist(p,hit.p),1);
    if(hit.p!==i.goal)assert.notEqual(hit.p[0]===p[0],i.goal[0]===p[0]);
   }
   spread++;
  }
 }
 assert.ok(spread>0);
});

test('원정에 출전한 시점의 성장표로 다시 재생하고 첫 승리 훈련은 한 번만 받는다',()=>{
 for(const prep of [old,current]){
  const s=expedition('eclipse',prep);
  assert.equal(s.units.left.level,prep.pace?30:17);
  const turn=step(s,{type:'end',revision:s.revision});
  assert.ok(turn.ok);assert.deepEqual(replay(record(turn.state)),turn.state);
  s.result='win';settle(s,[]);
  const row=s.profile.neo;
  assert.equal(row.level,prep.pace?3:1);
  settle(s,[]);assert.deepEqual(s.profile.neo,row);
 }
});

test('첫 장부터 마지막 장까지 적 성장과 지원군이 같은 단계로 이어진다',()=>{
 let last=0;
 for(const [i,id] of fieldOrder.entries()){
  const s=expedition(id,current);
  assert.equal(s.units.left.level,fieldLevel(i+1));
  assert.ok(s.units.left.level>=last);last=s.units.left.level;
  s.round=s.operation.waves[0].round;
  const events=[];nextWaves(s,events);
  assert.equal(events.find(e=>e.kind==='arrival')?.unit.level,last);
 }
});

test('반격 도입 뒤에는 꽃등에서 공격력을 나눠 올리고 막차부터 옛 성장표와 합류한다',()=>{
 const prep={...campaign,deck:{version:1},pressure:1,pursuit:1,retarget:1,collection:1};
 const stats=(id,settings)=>{
  const s=expedition(id,settings),events=[];
  s.round=s.operation.waves[0].round;nextWaves(s,events);
  const {atk,hp,range}=events.find(e=>e.kind==='arrival').unit;
  return [s.units.bat.atk,s.units.bat.hp,atk,hp,range];
 };
 const curve=fieldOrder.map(id=>stats(id,{...prep,counter:1}));
 for(const [i,row] of curve.entries()){
  if(i)assert.ok(row.every((value,k)=>value>=curve[i-1][k]),fieldOrder[i]);
  if(i>=10)assert.deepEqual(row,stats(fieldOrder[i],prep));
 }
 assert.deepEqual(curve[2],[5,7,4,7,1]);
 assert.deepEqual(stats(fieldOrder[2],prep),[6,8,6,8,1]);
 assert.deepEqual(curve[5],[6,9,6,9,1]);
 assert.deepEqual(curve[8],[7,11,7,11,2]);
 assert.deepEqual(curve[10],[9,12,9,12,2]);
 assert.deepEqual(curve.at(-1),[25,38,25,38,2]);
});

test('길목 차단은 출전 난이도와 예고한 이동 후 사거리를 모두 지킨다',()=>{
 for(const difficulty of [0,1,2]){
  let multi=false;
  for(const id of fieldOrder.slice(0,10)){
   const s=expedition(id,{...current,difficulty});
   for(const i of s.intents){
    const u=s.units[i.id];
    if(!i.goal||!u.move)continue;
    if(i.hits.length>1)multi=true;
    for(const hit of i.hits){
     const end=i.route.at(-1)||pos(u);
     assert.ok(dist(hit.p,end)<=reach(s,u,end));
     assert.ok(dist(hit.p,i.goal)<=difficulty);
    }
   }
  }
  assert.equal(multi,difficulty>0);
 }
});
