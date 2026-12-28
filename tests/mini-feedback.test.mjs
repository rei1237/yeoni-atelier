import test from 'node:test';
import assert from 'node:assert/strict';
import {warmup,warmupPlan} from '../src/ui/rhythm-warmup.js';
import {PERFORMANCE_TRACKS,chartFor} from '../src/data/rhythm-charts.js';
import {nextDefenseGoal} from '../src/ui/defense-plan.js';
import {attackFacing} from '../src/render/tactics-view.js';
import {trailSheet} from '../src/ui/trail-ui.js';
import {trailContains,TRAIL_ACTIVE_MS,TRAIL_WARNING_MS,retryGuard,chooseTrail} from '../src/game/hunt-trails.js';
import {chaseInvite} from '../src/game/hunt-duel.js';
import {createGame} from '../src/game/state.js';
import {getHuntWorld,spawnEnemy,startHunt,stepHunt} from '../src/game/hunt.js';
import {GEAR_OPEN_STAGE} from '../src/game/unlocks.js';
import {stepEnemyBehaviors} from '../src/game/enemy-behaviors.js';
import {drawEnemyWarning} from '../src/render/hunt-view.js';
import {ENEMIES} from '../src/data/hunt-kit.js';
import {trailWarning} from '../src/render/trail-view.js';

test('무음 손풀기는 선곡에서 쓰는 동작을 안내하고 어려움은 두 손을 바꿔 가며 연습한다',()=>{
 for(const song of PERFORMANCE_TRACKS)for(const level of ['easy','normal','hard']){
  const {notes}=chartFor(song.id,level);
  const {steps,holds,chords}=warmupPlan(notes,level);
  assert.equal(holds,notes.filter(n=>n.end!=null).length);
  assert.equal(chords,notes.length-new Set(notes.map(n=>n.at)).size);
  assert.equal(steps.some(s=>s.hold),holds>0);
  assert.equal(steps.some(s=>s.keys.length===2),chords>0);
  assert.equal(steps.length,{easy:4,normal:3,hard:5}[level]);
  const game=warmup(steps);
  for(const step of steps){
   for(const key of step.keys)game.press(key,10);
   for(const key of step.keys)game.release(key,700);
  }
  assert.equal(game.step,steps.length);assert.ok(game.flawless);
 }
});
test('손풀기는 화면을 벗어난 시간을 긴 음과 동시 입력으로 인정하지 않는다',()=>{
 const game=warmup();
 game.press(0,0);game.press(2,10);game.cancel();game.release(2,1700);
 assert.equal(game.step,1);
 game.press(2,1770);game.release(2,2370);
 game.press(1,3000);game.cancel();game.press(3,4000);
 assert.equal(game.step,2);game.press(1,4020);assert.equal(game.step,3);
});

test('방어대는 좌우 측면 발사와 착탄 때 같은 쪽을 본 뒤 배치 방향으로 복귀한다',()=>{
 const b={shots:[],effects:[]},u={x:3,y:1,uid:4,attackAt:3,dir:'south'};
 assert.equal(attackFacing(b,u),'down');
 b.shots.push({source:4,start:3,to:{x:1,y:1}});
 assert.equal(attackFacing(b,u),'left');
 b.shots=[];
 b.effects.push({turn:4,kind:'bolt',from:{x:3,y:1},at:{x:1,y:1}});
 assert.equal(attackFacing(b,u),'left');
 u.attackAt=7;
 assert.equal(attackFacing(b,u),'down');
 b.effects.push({turn:7,kind:'slash',from:{x:3,y:1},at:{x:4,y:1}});
 assert.equal(attackFacing(b,u),'right');assert.equal(u.dir,'south');
});
test('방어전 후반에는 두 명으로 무손실 방어를 강요하지 않고 판정값에 따라 목표가 바뀐다',()=>{
 const battle={phase:'result',level:2,won:true,metrics:{leaks:0},costUses:{neo:1,luna:1,lantern:2}};
 assert.match(nextDefenseGoal(battle),/영냥이와 루나/);
 battle.level=20;assert.match(nextDefenseGoal(battle),/고요한 배달길/);
 battle.orderWave=2;assert.match(nextDefenseGoal(battle),/종과 보급/);
 battle.metrics.leaks=2;assert.match(nextDefenseGoal(battle),/1명 이하/);
 battle.won=false;assert.equal(nextDefenseGoal(battle),'');
});

test('사냥 위험 표시가 4개 구역의 피해 경계와 실제 발동·종료 시각에 맞는다',()=>{
 for(const kind of ['lane','cross','ring','islands']){
  const z={kind,x:100,y:200,at:2700};
  const h={trail:{hazard:z},elapsedMs:z.at};
  for(let x=-60;x<290;x+=11)for(let y=20;y<=380;y+=17)
   assert.equal(trailWarning(h,{x,y}).danger,trailContains(z,x,y));
  const p={x:100,y:200};
  assert.match(trailWarning(h,p).label,/1\.8초/);
  h.elapsedMs+=TRAIL_WARNING_MS;
  assert.match(trailWarning(h,p).label,/발동 중/);
  h.elapsedMs+=TRAIL_ACTIVE_MS;
  assert.equal(trailWarning(h,p),null);
 }
});
test('갈림길에는 실제 회복 가능량과 보상 수령 여부를 표시하고 1단계엔 없는 위험 예고를 생략한다',()=>{
 const state={hunt:{status:'running',depth:1,hunterId:'neo',hp:96,maxHp:100,stageMs:37000},ledger:{rewards:{}}};
 assert.match(trailSheet(state),/HP \+4/);assert.doesNotMatch(trailSheet(state),/1\.8초/);
 state.ledger.rewards['trail:neo:1']=true;
 const before=structuredClone(state);
 assert.match(trailSheet(state),/이미 받았어요/);
 assert.doesNotMatch(trailSheet(state),/월정석 5개/);
 assert.deepEqual(state,before);
});

test('공방 전 재도전 보호는 5년판 영냥이가 같은 관문에서 쓰러진 뒤 휴식을 선택할 때만 적용된다',()=>{
 const depth=GEAR_OPEN_STAGE;
 const s=createGame({edition:'five'});
 s.huntUnlocked=true;s.hunter.maxStage=depth;
 s.lastHunt={hunterId:'neo',depth,status:'retreat'};
 const guard=()=>retryGuard(s,'neo',depth);
 assert.equal(guard(),0);
 s.lastHunt.status='down';
 assert.equal(guard(),.65);
 assert.equal(retryGuard(s,'neo',depth-1),0);
 assert.equal(retryGuard(s,'neo',depth+1),0);
 assert.equal(retryGuard(s,'yeoni_pig',depth),0);
 assert.equal(retryGuard({...s,calendar:{}},'neo',depth),0);
 assert.equal(retryGuard({...s,hunter:{maxStage:depth+1}},'neo',depth),0);
 assert.match(chaseInvite(s,'neo',depth),/65%/);
 assert.ok(startHunt(s,depth).ok);
 const w=getHuntWorld(s);s.hunt.stageMs=70000;
 stepHunt(s,50);assert.equal(w.guard,0);
 assert.match(trailSheet(s),/65%/);
 assert.ok(chooseTrail(s,'rest').ok);
 stepHunt(s,50);assert.equal(w.guard,.65);
 s.hunt.depth++;stepHunt(s,50);assert.equal(w.guard,0);
});

test('원거리 적의 점선이 실제 세 발의 각도와 사거리에 맞고 폭발 예고도 사냥꾼의 반경을 포함한다',()=>{
 const s=createGame();s.huntUnlocked=true;s.hunter.maxStage=27;
 s.lastHunt={hunterId:'neo',depth:27,startDepth:27,status:'down',kills:583,elapsedMs:142000};
 assert.match(chaseInvite(s,'neo',27),/점선/);
 assert.ok(startHunt(s,27).ok);
 const w=getHuntWorld(s),p=w.player,ends=[],arcs=[];
 const ctx={save(){},restore(){},moveTo(){},setLineDash(){},fill(){},stroke(){},beginPath(){},
  lineTo(x,y){ends.push({x,y})},arc(x,y,r){arcs.push(r)}};
 const thorn=spawnEnemy(s,w,'shade_thorn',p.x-345,p.y+110);
 stepEnemyBehaviors(s,w,2000,10);
 drawEnemyWarning(ctx,thorn,ENEMIES[thorn.type],2000);
 assert.equal(ends.length,3);
 const time=thorn.roleUntil;
 stepEnemyBehaviors(s,w,time,10);
 assert.equal(w.hostile.length,3);
 w.hostile.forEach(({vx,vy,until},i)=>{
  const t=(until-time)/1000;
  assert.ok(Math.abs(ends[i].x-thorn.x-vx*t)<1e-6);
  assert.ok(Math.abs(ends[i].y-thorn.y-vy*t)<1e-6);
 });
 const bomber=spawnEnemy(s,w,'moon_bomber',p.x+50,p.y);
 stepEnemyBehaviors(s,w,time+50,10);
 drawEnemyWarning(ctx,bomber,ENEMIES[bomber.type],time+50);
 assert.deepEqual(arcs,[bomber.warningR+14,bomber.warningR+14]);
});
