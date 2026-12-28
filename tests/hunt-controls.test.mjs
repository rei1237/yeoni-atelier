import test from 'node:test';
import assert from 'node:assert/strict';
import {createJoystick,joystickVector,touchRadius} from '../src/core/joystick.js';
import {bindHuntControls} from '../src/ui/hunt-controls.js';
import {createGame} from '../src/game/state.js';
import {startHunt,getHuntWorld,spawnEnemy,stepHunt,useSupply} from '../src/game/hunt.js';
import {retryGuard,chooseTrail} from '../src/game/hunt-trails.js';
import {chaseInvite} from '../src/game/hunt-duel.js';
import {stepEnemyBehaviors,HUNTER_RADIUS} from '../src/game/enemy-behaviors.js';
import {ENEMIES} from '../src/data/hunt-kit.js';
import {TEMP} from '../src/config/balance.temp.js';
import {enemyPose} from '../src/render/moon-actor.js';
import {panelHtml} from '../src/ui/hud.js';
import {trailSheet} from '../src/ui/trail-ui.js';

function field(depth){
 const s=createGame({edition:'five',seed:613});
 s.huntUnlocked=true;
 s.hunter.maxStage=depth;
 assert.ok(startHunt(s,depth).ok);
 return s;
}

test('27단계 변이 청토끼의 강타는 경고 원과 동작이 끝날 때만 맞고, 기본 이동으로 피할 수 있다',()=>{
 for(const [depth,ms,scale] of [[24,1100,1.7],[27,1100,1.7],[29,1100,1.7],[30,725,2.1],[45,725,2.1]]){
  const s=field(depth),w=getHuntWorld(s),p=w.player;
  s.hunt.hp=s.hunt.maxHp=1000; // 과잉 피해를 잘라내지 않고 강타 배율을 비교한다.
  const e=spawnEnemy(s,w,'rabbit_brute',p.x+70,p.y),hp=s.hunt.hp;
  stepEnemyBehaviors(s,w,2000,10);
  assert.equal(e.roleUntil,2000+ms);
  if(depth<30)assert.ok((ms-200)*TEMP.HUNT.PLAYER_SPEED/1000>e.warningR+HUNTER_RADIUS);
  assert.equal(enemyPose(e,ENEMIES[e.type],2000+ms/2,depth,false,p)[2],.25);
  stepEnemyBehaviors(s,w,e.roleUntil-1,10);
  assert.equal(s.hunt.hp,hp);
  stepEnemyBehaviors(s,w,e.roleUntil,1);
  assert.equal(hp-s.hunt.hp,Math.round(ENEMIES[e.type].dmg*scale*s.hunt.scale.dmg));
 }
});

test('흑월의 문에서 휴식 보호는 미돌파 단계로 다시 출발한 영냥이에게만, 선택한 단계에만 적용된다',()=>{
 const s=field(27),w=getHuntWorld(s);
 const guard=()=>retryGuard(s,'neo',27);
 s.lastHunt={hunterId:'neo',depth:27,startDepth:26,status:'down'};
 assert.equal(guard(),0);
 s.lastHunt.startDepth=27;
 s.lastHunt.status='retreat';
 assert.equal(guard(),0);
 s.lastHunt.status='down';
 assert.equal(guard(),.2);
 assert.equal(retryGuard(s,'yeoni_pig',27),0);
 assert.equal(retryGuard({...s,hunter:{maxStage:28}},'neo',27),0);
 assert.equal(retryGuard({...s,calendar:{}},'neo',27),0);
 assert.match(chaseInvite(s,'neo',27),/점선.*20%/);
 s.hunt.stageMs=56000;
 stepHunt(s,50);assert.equal(w.guard,0);
 assert.ok(chooseTrail(s,'rest').ok);
 stepHunt(s,50);assert.equal(w.guard,.2);
 s.hunt.depth++;stepHunt(s,50);assert.equal(w.guard,0);
});

test('갈림길이 열릴 때 지도와 물품을 누르던 위치를 유지하고 회복 전후 체력과 재사용 시간을 안내한다',()=>{
 const s=field(27);
 s.hunt.hp=20;
 s.armory.supplies.tonic=2;
 assert.ok(useSupply(s,'tonic').ok);
 const before=panelHtml(s,{huntMap:true});
 assert.match(before,/class="supply-name">8초/);
 s.hunt.stageMs=56000;
 const after=panelHtml(s,{huntMap:true});
 assert.ok(after.indexOf('trail-open')>after.indexOf('hunt-quickslots'));
 assert.equal(after.indexOf('hunt-map-canvas'),before.indexOf('hunt-map-canvas'));
 assert.match(trailSheet(s),/HP 55 → 73 \/ 100/);
});
function events(){
 const handlers={};
 return {addEventListener:(type,fn)=>{handlers[type]=fn;},
  send(type,values={}){handlers[type]?.({preventDefault(){},...values});}};
}
test('작은 화면의 엄지 입력은 4px 떨림을 거르고 짧게 밀어도 최고 속도로 움직인다',()=>{
 assert.equal(touchRadius(360,740),36);
 assert.equal(touchRadius(844,230),34);
 assert.equal(touchRadius(1024,768),44);
 assert.deepEqual(joystickVector(4,0,36,4),{x:0,y:0});
 assert.deepEqual(joystickVector(20,0,36,4),{x:.5,y:0});
 assert.deepEqual(joystickVector(36,0,36,4),{x:1,y:0});
});

test('이동은 첫 손가락을 따르고 손을 떼면 키보드로 복귀한다. 멈춤 동안의 연속 키는 무시한다',()=>{
 const original=globalThis.window;
 const screen=globalThis.window=events(),surface={...events(),clientWidth:360,clientHeight:720};
 try{
  const pad=createJoystick(surface),{move,joy}=pad.state;
  pad.enable();
  for(const code of ['KeyA','ArrowLeft','KeyW'])screen.send('keydown',{code});
  assert.equal(move.x,move.y);
  const finger={pointerId:1,pointerType:'touch',clientX:20,clientY:35};
  surface.send('pointerdown',finger);
  assert.deepEqual(move,{x:0,y:0});
  surface.send('pointermove',{...finger,clientX:100});
  assert.equal(joy.radius,36);
  assert.equal(joy.ox,64);
  surface.send('pointerup',{pointerId:2});
  assert.deepEqual(move,{x:1,y:0});
  surface.send('pointercancel',finger);
  assert.ok(move.x<0&&move.y<0);
  pad.disable();pad.enable();
  screen.send('keydown',{code:'KeyA',repeat:true});
  assert.deepEqual(move,{x:0,y:0});
  screen.send('keydown',{code:'KeyA'});
  assert.equal(move.x,-1);
  screen.send('blur');assert.equal(move.x,0);
 }finally{if(original===undefined)delete globalThis.window;else globalThis.window=original;}
});

test('이동 중 보조 손가락은 버튼 안에서 떼야 한 번만 사용한다. 취소·창 전환 뒤 소비하지 않는다',()=>{
 const root=events(),stick={joy:{active:true},enabled:true};
 let calls=0,visible=true;
 const button={getAttribute:()=>null,isConnected:true,click:()=>calls++,contains:node=>node===button};
 const e={pointerId:7,pointerType:'touch',isPrimary:false,target:{closest:()=>button}};
 bindHuntControls(root,stick,()=>visible?{}:null);
 root.elementFromPoint=()=>null;
 root.send('pointerdown',e);root.send('pointerup',e);assert.equal(calls,0);
 root.elementFromPoint=()=>button;
 root.send('pointerdown',e);root.send('pointercancel',e);root.send('pointerup',e);assert.equal(calls,0);
 root.send('pointerdown',e);visible=false;root.send('pointerup',e);assert.equal(calls,0);
 visible=true;
 root.send('pointerdown',e);root.send('pointerup',e);assert.equal(calls,1);
 let blocked=false;
 root.send('click',{...e,stopImmediatePropagation(){blocked=true;}});
 assert.ok(blocked);
});

test('사냥 단축키는 기존 버튼 조작과 같고 정지 중에는 P로만 재개한다',()=>{
 let paused=false;
 const root=events(),used=[];
 root.querySelector=selector=>({closest:()=>null,click:()=>used.push(selector)});
 bindHuntControls(root,{},()=>({paused}));
 const press=(code,key='',repeat=false)=>root.send('keydown',{code,key,repeat,target:{}});
 press('Digit1','1');press('KeyF');press('KeyM');press('KeyQ');press('KeyP');
 paused=true;
 press('Digit1','1');press('KeyM');press('KeyP','p',true);press('KeyP');
 assert.deepEqual(used,['.hunt-quickslots [data-id="tonic"]','.trail-open','.hunt-map-toggle','.hunt-petal','.hunt-pause','#overlay [data-action="resume"]']);
});
