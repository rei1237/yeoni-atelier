import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {dispatch} from '../src/game/engine.js';
import {CROPS} from '../src/data/farm.js';
import {unlockAutomation} from './helpers.mjs';
import {queueFarmMotion,currentFarmMotion,farmMotionStep} from '../src/ui/farm-motion.js';
import {serialize,deserialize} from '../src/core/save.js';
import {farmActorPose,farmSheet,neoFarmRow} from '../src/ui/farm.js';

test('통로에 서서 물을 주거나 돌볼 때 도구가 해당 밭 쪽을 향한다',()=>{
 for(const kind of ['water','tend']){
  assert.equal(farmActorPose({kind,index:0},940,false).flipX,true);
  assert.equal(farmActorPose({kind,index:1},940,false).flipX,false);
  assert.equal(farmActorPose({kind,index:2},940,true).flipX,false);
 }
});

test('화면 폭을 바꾸면 연이는 같은 통로에 있고 실제로 이동한 만큼만 걸음을 옮긴다',()=>{
 const ui={farmPosition:{x:224,y:80}};
 farmMotionStep(ui,null,0,{x:224,y:80},224);
 const resized=farmMotionStep(ui,null,60,{x:130,y:80},130);
 assert.equal(resized.distance,0);
 assert.equal(resized.walking,false);
 assert.deepEqual(ui.farmPosition,{x:130,y:80});
 const walk=farmMotionStep(ui,null,160,{x:130,y:220},130);
 assert.equal(walk.walking,true);
 assert.ok(Math.abs(walk.distance-14)<.001);
 const still=farmMotionStep(ui,null,260,{x:130,y:220},130,true);
 assert.equal(still.walking,false);
 assert.equal(still.distance,walk.distance);
});

test('수확할 밭 번호와 동작을 분명히 표시하고, 다음 밭보다 먼저 현재 작업을 제시한다',()=>{
 const s=createGame({edition:'five'});
 for(const i of [0,1])s.farm.plots[i]={id:'ripe-'+i,cropId:'wheat',growth:CROPS.wheat.turns,careTurns:0};
 const html=farmSheet(s,{farmPlot:1,expeditionVisit:'home'});
 assert.match(html,/1번 · 수확 가능/);
 assert.match(html,/aria-label="2번 밭 수확 · 농장 행동력 1"/);
 assert.ok(html.indexOf('data-action="farm.harvest"')<html.indexOf('farm-next'));
 assert.equal((html.match(/class="farm-action-dock"/g)||[]).length,1);
});
test('영냥이 자동 농장 작업은 실제 성공 이벤트 순서로 재생하며 복원 후 중복 지급하지 않는다',()=>{
 const s=createGame();s.huntUnlocked=true;s.gold=1000;unlockAutomation(s,['farm']);
 s.farm.plots[0]={id:'ripe-test',cropId:'wheat',growth:CROPS.wheat.turns,careTurns:0};
 const r=dispatch(s,{type:'farm.delegate'});assert.ok(r.ok);
 const events=r.events.filter(e=>e.type==='farmAction');assert.ok(events.length>=3);
 assert.deepEqual(events.slice(0,2).map(e=>e.kind),['harvest','plant']);
 assert.ok(events.every(e=>e.actor==='neo_cat'));
 const ui={};for(const e of events)queueFarmMotion(ui,e,100);
 events.forEach((e,i)=>{const m=currentFarmMotion(ui,100+i*1800);assert.equal(m.kind,e.kind);farmMotionStep(ui,m,100+i*1800,{x:0,y:0},0,true);});
 assert.equal(currentFarmMotion(ui,100+events.length*1800),null);
 const back=deserialize(serialize(s)).state;assert.equal(dispatch(back,{type:'farm.delegate'}).ok,false);
 assert.match(neoFarmRow(back),/이번 순 맡기기 완료/);
});

test('멀리 있는 밭으로 이동하는 동안 작업을 소비하지 않고 도착 뒤 모든 프레임 시간을 확보한다',()=>{
 const ui={farmPosition:{x:10,y:200}};queueFarmMotion(ui,{index:3,kind:'water',actor:'neo_cat'},0);
 const m=currentFarmMotion(ui,10000);assert.ok(m);let arrived;
 for(let now=10000;now<30000;now+=100){const step=farmMotionStep(ui,m,now,{x:240,y:500},120);if(!step.walking){arrived=now;break;}assert.equal(m.startedAt,undefined);}
 assert.ok(arrived>10000);assert.equal(currentFarmMotion(ui,arrived+1799),m);assert.equal(currentFarmMotion(ui,arrived+1800),null);
 assert.deepEqual(ui.farmPosition,{x:240,y:500});
});
test('단일 농장 대행도 영냥이 모션이며 비용과 사냥 제한은 보존한다',()=>{
 const s=createGame();s.huntUnlocked=true;unlockAutomation(s,['farm']);
 s.farm.plots[0]={id:'growing-test',cropId:'wheat',growth:0,careTurns:0};
 const energy=s.farm.energy,r=dispatch(s,{type:'farm.tend',index:0,helperId:'neo'});
 assert.ok(r.ok);assert.equal(r.events.find(e=>e.type==='farmAction').actor,'neo_cat');
 assert.equal(s.farm.energy,energy);assert.equal(s.ap.neoTask,'farm');
 assert.equal(dispatch(s,{type:'farm.tend',index:0,helperId:'neo'}).ok,false);
 assert.match(neoFarmRow(createGame()),/aria-disabled="true"/);
});

test('게임방 농장을 다시 열면 영입한 일손 선택과 농장 액션을 함께 표시한다',async()=>{
 const {createLocalRoom}=await import('../src/game/local-room.js');
 const {sheetHtml}=await import('../src/ui/sheets.js');
 const state=deserialize(serialize(createLocalRoom('farm'))).state;
 const html=sheetHtml(state,{sheet:{kind:'farm'}});
 assert.match(html,/class="farm-helper-pick"/);
 assert.match(html,/data-action="world.delegate"/);
 assert.match(html,/data-action="farm.plant"/);
 assert.equal((html.match(/id="farm-assistant-title"/g)||[]).length,1);
});
