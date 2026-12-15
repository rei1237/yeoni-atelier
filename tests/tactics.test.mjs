import {completeRecruit} from '../src/game/economy.js';
import {HANBI_BEATS} from '../src/data/hunt-stages.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {chargeArea,available,tacticsCommand,stepBattle,advanceBattle,canDeploy,covers} from '../src/game/tactics.js';
import {invasion,threat,MAPS,terrain,ENEMIES,PIECES} from '../src/data/tactics.js';
import {serialize,deserialize} from '../src/core/save.js';
function setup(level=1){
 const s=createGame({dev:true});s.activity={kind:'defense',id:'qa'};s.defenseProgress={highest:level-1};
 const cmd=(op,args={})=>tacticsCommand(s,{type:'tactics.'+op,sessionId:'qa',runId:s.activity.battle?.runId,...args});
 assert.ok(cmd('prepare',{level,map:'cafe'}).ok);
 return {s,b:s.activity.battle,cmd};
}
test('새 게임의 잠금·방향·DP·중복 확정·환급과 재배치',()=>{
 const {s,b,cmd}=setup();
 assert.deepEqual(b.roster,['neo','luna','barrier','lantern','bell']);
 const cell={id:'neo',x:1,y:0,dir:'south'};assert.ok(canDeploy(b,'neo',1,0).ok);assert.equal(b.dp,13);
 assert.ok(!cmd('place',{...cell,dir:'diagonal'}).ok);
 assert.ok(cmd('place',cell).ok);assert.equal(b.dp,6);assert.ok(!cmd('place',cell).ok);assert.equal(b.dp,6);
 assert.ok(cmd('retreat',{uid:b.units[0].uid}).ok);assert.equal(b.dp,9);assert.ok(!cmd('place',cell).ok);
 cmd('launch');for(let i=0;i<56;i++)cmd('tick',{ms:100});
 assert.ok(cmd('place',cell).ok);assert.ok(b.dp>=0);assert.equal(s.gold,createGame().gold);
});
test('전장 경로는 연결되고 준비 타일과 고지가 분리된다',()=>{
 for(const [id,m] of Object.entries(MAPS))for(const r of m.routes){
   assert.equal(terrain(id,r[0].x,r[0].y),'entry');
   assert.equal(terrain(id,r.at(-1).x,r.at(-1).y),'exit');
   for(let i=1;i<r.length;i++)assert.equal(Math.abs(r[i].x-r[i-1].x)+Math.abs(r[i].y-r[i-1].y),1);
   for(const p of m.high)assert.equal(terrain(id,p.x,p.y),'high');
 }
 assert.ok(covers({x:2,y:2},{x:2,y:0},2,'north'));assert.ok(!covers({x:2,y:2},{x:2,y:3},2,'north'));
});
test('투사체는 사라진 표적을 재조준하지 않고 소환 예약과 웨이브 공백은 전투를 유지한다',()=>{
 const {b,cmd}=setup();cmd('launch');b.schedule=[{at:1,id:'shambler',wave:1,lane:0},{at:30,id:'splitter',wave:2,lane:0}];stepBattle(b);
 b.shots.push({kind:'bolt',target:999,from:{x:1,y:1},to:{x:0,y:0},at:2,power:999,radius:0});
 const hp=b.enemies[0].hp;stepBattle(b);assert.equal(b.enemies[0].hp,hp);b.enemies[0].hp=0;stepBattle(b);assert.equal(b.phase,'fighting');
 while(b.turn<30)stepBattle(b);b.enemies[0].hp=0;stepBattle(b);assert.equal(b.summons.length,3);assert.equal(b.phase,'fighting');
 while(b.turn<40)stepBattle(b);assert.equal(b.enemies.length,3);
});
test('저지 한도 초과와 퇴각·사망 시 연결 해제',()=>{
 for(const death of [false,true]){
   const {b,cmd}=setup();cmd('place',{id:'barrier',x:0,y:1,dir:'north'});cmd('launch');b.schedule=Array.from({length:3},()=>({at:1,id:'shambler',wave:1,lane:0}));
   while(b.turn<11)stepBattle(b);const u=b.units[0];assert.equal(b.enemies.filter(e=>e.blockedBy===u.uid).length,2);assert.equal(b.metrics.overflows,1);
   if(death){u.hp=1;b.enemies[0].nextAttack=b.turn;stepBattle(b);}else cmd('retreat',{uid:u.uid});
   assert.ok(b.enemies.every(e=>!e.blockedBy));assert.equal(b.phase,'fighting');assert.ok(cmd('place',{id:'lantern',x:1,y:0,dir:'north'}).ok);
 }
});
test('동시 마지막 처치·기지 소진은 패배, 반복 정산에도 승리 지급 없음',()=>{
 const {s,b,cmd}=setup();cmd('launch');b.schedule=[0,1].map(()=>({at:1,id:'runner',lane:0,wave:1}));stepBattle(b);
 b.enemies[0].hp=0;b.enemies[1].index=MAPS.cafe.routes[0].length-1;b.enemies[1].nextMove=0;b.gate=1;const gold=s.gold;
 cmd('tick',{ms:100});assert.equal(b.phase,'result');assert.equal(b.won,false);assert.equal(b.receipt.gold,0);
 assert.ok(cmd('settle').duplicate);assert.equal(s.gold,gold);
});
test('한 번 지급되는 첫 승리·매번 기본 G·레벨 고정·무보상 개발실',()=>{
 const {s,cmd}=setup();
 for(const [i,practice] of [false,false,true].entries()){
   if(i)assert.ok(cmd('prepare',{level:1,map:'cafe',practice}).ok);
   const b=s.activity.battle;cmd('launch');b.schedule=[];const gold=s.gold;cmd('tick',{ms:100});
   assert.equal(b.receipt.sessionId,'qa');assert.equal(b.receipt.base,practice?0:185);assert.equal(b.receipt.first>0,i===0);
   cmd('settle');assert.equal(s.gold,gold+b.receipt.gold);assert.equal(s.defenseProgress.highest,1);
 }
});
test('강화 연타·세션 위조·저장 복원과 1배 2배 동일 틱',()=>{
 const {s,b,cmd}=setup();s.gold=1000;
 assert.ok(cmd('upgrade',{id:'neo',rank:1}).ok);assert.ok(cmd('upgrade',{id:'neo',rank:1}).duplicate);assert.equal(s.gold,580);
 assert.ok(cmd('specialize',{id:'neo',branch:1}).ok);assert.equal(s.gold,580);
 assert.ok(!tacticsCommand(s,{type:'tactics.prepare',sessionId:'old',map:'cafe',level:1}).ok);
 cmd('launch');const b2=structuredClone(b);b2.speed=2;advanceBattle(b,6000);advanceBattle(b2,3000);b2.speed=1;assert.deepEqual(b,b2);
 const loaded=deserialize(serialize(s)).state;assert.equal(loaded.activity.battle.paused,true);assert.equal(loaded.activity.battle.turn,b.turn);
 const old=b.turn;cmd('pause',{on:true});advanceBattle(b,500);assert.equal(b.turn,old);
});

test('1~20 단계 보상 단조 증가, 레벨 재선택 시 성장에 독립인 적 HP',()=>{
  let last=0;
  for(let level=1;level<=20;level++){
    const {s,b,cmd}=setup(level);
    cmd('launch');while(!b.enemies.length)stepBattle(b);
    const hp=b.enemies[0].hp;b.enemies=[];b.nextSpawn=b.schedule.length;cmd('tick',{ms:100});
    assert.ok(b.receipt.base>last);last=b.receipt.base;assert.equal(s.defenseProgress.highest,level);
    s.defenseProgress.training.neo={rank:4,branch:1};
    assert.ok(cmd('prepare',{level,map:'cafe'}).ok);const replay=s.activity.battle;cmd('launch');while(!replay.enemies.length)stepBattle(replay);
    assert.equal(replay.enemies[0].hp,hp);
  }
});

test('사냥 귀환 뒤 새로 시작하는 방어전에만 좀비가 등장한다',()=>{
 const {s,b,cmd}=setup();
 assert.equal(b.chapter,'shadows');
 for(const id of Object.keys(ENEMIES))assert.doesNotMatch(JSON.stringify(threat(b.chapter,id).name+threat(b.chapter,id).hint),/청토끼/);
 s.ledger.story['ev:return']=true;
 assert.equal(invasion(s),'zombies');
 assert.equal(b.chapter,'shadows');
 b.phase='result';assert.ok(cmd('prepare',{level:1,map:'cafe'}).ok);
 const next=s.activity.battle;
 assert.equal(next.chapter,'zombies');
 assert.match(threat(next.chapter,'shambler').name,/좀비/);
 assert.ok(next.schedule.filter(e=>e.wave===1).every(e=>!e.lane));
 assert.deepEqual(new Set(next.schedule.filter(e=>e.wave===2).map(e=>e.lane)),new Set([0,1]));
});
test('지휘는 웨이브당 한 번이고 정지와 보급은 저장·일시정지·중복 입력을 견딘다',()=>{
 const {s,b,cmd}=setup();
 assert.equal(cmd('order',{order:'supply'}).ok,false);
 cmd('launch');assert.equal(cmd('order',{order:'bell'}).ok,false);
 advanceBattle(b,2500);
 assert.ok(cmd('order',{order:'bell'}).ok);
 assert.equal(b.enemies[0].stunUntil-b.turn,25);
 const dp=b.dp;
 assert.equal(cmd('order',{order:'supply'}).ok,false);assert.equal(b.dp,dp);
 const saved=deserialize(serialize(s)).state.activity.battle;
 assert.equal(saved.orderWave,1);assert.equal(saved.order,'bell');
 advanceBattle(b,1900);assert.equal(b.enemies[0].index,0);
 while(b.wave===1&&b.turn<250)stepBattle(b);
 cmd('pause',{on:true});assert.equal(cmd('order',{order:'supply'}).ok,false);
 cmd('pause',{on:false});const before=b.dp;
 assert.ok(cmd('order',{order:'supply'}).ok);assert.equal(b.dp,Math.min(28,before+5));
});
test('방향 전환은 준비 중 무료, 전투 중 1 DP이며 시설에는 적용되지 않는다',()=>{
 const {b,cmd}=setup();
 cmd('place',{id:'neo',x:1,y:0,dir:'south'});
 cmd('place',{id:'barrier',x:1,y:1,dir:'south'});
 const [hero,barrier]=b.units,dp=b.dp;
 assert.ok(cmd('rotate',{uid:hero.uid,dir:'west'}).ok);assert.equal(b.dp,dp);
 cmd('launch');
 for(const [uid,dir] of [[hero.uid,'west'],[hero.uid,'invalid'],[barrier.uid,'north']])assert.equal(cmd('rotate',{uid,dir}).ok,false);
 assert.ok(cmd('rotate',{uid:hero.uid,dir:'north'}).ok);assert.equal(b.dp,dp-1);
 assert.equal(hero.dir,'north');
});
test('보스 패턴 직전 종을 울려도 예고와 돌진은 순서대로 진행한다',()=>{
 const {b,cmd}=setup(6);
 b.schedule=[{id:'boss1',at:1,wave:1,lane:0}];cmd('launch');
 advanceBattle(b,4000);const foe=b.enemies[0];
 assert.ok(cmd('order',{order:'bell'}).ok);assert.equal(foe.stunUntil,50);
 advanceBattle(b,1100);assert.equal(foe.windup,66);
 advanceBattle(b,1500);assert.equal(foe.windup,0);
});

test('카페 방어대는 영입 전과 출근일 전에는 잠기고 재편성부터 반영된다',()=>{
 const {s,b,cmd}=setup();
 for(const id of ['yun','museong','moka','seohanbi']){
  assert.ok(!canDeploy(b,id,2,1).ok);
  s.roster[id]={usableFrom:s.day+1};
 }
 b.phase='result';
 const prepare=()=>assert.ok(cmd('prepare',{map:'cafe',level:1}).ok);
 prepare();assert.deepEqual(s.activity.battle.roster,b.roster);
 s.day++;s.activity.battle.phase='result';prepare();
 for(const id of ['yun','museong','moka','seohanbi'])assert.ok(s.activity.battle.roster.includes(id));
});
test('윤달의 인접 보호, 무성의 광역 정지, 모카의 박자와 회복을 저장 후에도 유지한다',()=>{
 const {s,cmd}=setup();s.activity.battle.phase='result';
 for(const id of ['yun','museong','moka'])s.roster[id]={usableFrom:s.day};
 cmd('prepare',{map:'cafe',level:1});
 const b=s.activity.battle;b.dp=20;
 for(const [id,x,y,dir] of [['yun',2,1,'west'],['museong',3,1,'west'],['moka',3,2,'north']]){
  assert.ok(cmd('place',{id,x,y,dir}).ok);
 }
 cmd('launch');b.turn=20;
 const [y,m,o]=b.units,cast=u=>cmd('skill',{uid:u.uid}).ok;
 assert.ok(!cast(o));assert.ok(cast(y));assert.deepEqual(b.units.map(u=>u.shield),[12,12,0]);
 b.schedule=[{at:1,id:'brute',lane:0,wave:1},{at:1,id:'brute',lane:0,wave:1}];
 m.hp-=9;stepBattle(b);assert.equal(m.hp,m.maxHp-5);
 for(const e of b.enemies)Object.assign(e,{x:1,y:1,nextMove:80,hp:90});
 assert.ok(cast(m));const due=m.skillAt;
 assert.ok(cast(o));assert.equal(m.skillAt,due-30);assert.ok(!cast(o));
 for(let i=0;i<3;i++)stepBattle(b);
 assert.ok(b.enemies.length===2&&b.enemies.every(e=>e.stunUntil>b.turn&&e.slowUntil>b.turn));
 const saved=deserialize(serialize(s)).state.activity.battle;
 assert.deepEqual(saved.roster,b.roster);assert.deepEqual(saved.units,b.units);
});

test('일반 카페의 만남이 끝나야 방어대에 합류하고 봉인 단서만으로는 서한비가 열리지 않는다',()=>{
 const s=createGame({dev:false});
 for(const id of ['yun','moka','museong','seohanbi']){
  assert.equal(available(s,id,true),false);
  assert.equal(completeRecruit(s,id).ok,false);
 }
 s.day=1+3*s.calendar.turnsPerMonth;
 s.yunQuest={status:'complete'};s.museongEncounter=true;
 for(const id of ['yun','moka','museong']){
  assert.equal(completeRecruit(s,id).ok,true,id);
  assert.equal(available(s,id),true);
 }
 for(const beat of HANBI_BEATS){
  assert.equal(completeRecruit(s,'seohanbi').ok,false);
  s.ledger.story['hanbi:'+beat.storyId]=true;
 }
 assert.equal(available(s,'seohanbi'),false);
 assert.equal(completeRecruit(s,'seohanbi').ok,true);
 const loaded=deserialize(serialize(s)).state;
 for(const id of ['yun','moka','museong','seohanbi'])assert.ok(available(loaded,id));
});

test('후반 새 전투의 체력 완화와 기존 전투 곡선을 각각 이어 간다',()=>{
 for(const legacy of [true,false]){
  const {s,b,cmd}=setup(20);cmd('launch');
  if(legacy)delete b.relief;
  const saved=deserialize(serialize(s)).state.activity.battle;
  saved.schedule=[{at:1,id:'brute',lane:0,wave:1}];stepBattle(saved);
  assert.equal(saved.enemies[0].hp,Math.ceil(ENEMIES.brute.hp*(1+(legacy?19:18.04)*.078)));
 }
});
test('돌진 옆 칸 경고와 종으로 늦춘 판정 시각이 일치한다',()=>{
 const {b,cmd}=setup();cmd('launch');b.schedule=[{at:1,id:'boss1',lane:0,wave:1}];stepBattle(b);
 const boss=b.enemies[0];boss.nextPattern=2;stepBattle(b);
 const when=boss.windup;
 const danger=chargeArea(b,boss);
 assert.ok(danger({x:boss.x+1,y:boss.y}));
 assert.ok(!danger({x:boss.x+5,y:boss.y+5}));
 assert.ok(cmd('order',{order:'bell'}).ok);
 assert.equal(boss.windup,when+10);
 while(b.turn<when+10)stepBattle(b);
 assert.equal(boss.windup,0);
});
