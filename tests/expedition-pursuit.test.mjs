import test from 'node:test';
import assert from 'node:assert/strict';
import {expedition,record,replay} from '../src/rpg/battle.js';
import {coord,dist,pos,xy} from '../src/rpg/board.js';
import {plan,refresh,targets} from '../src/rpg/intents.js';

// 사거리와 점유 칸을 통제하기 위한 독립 전장. 실제 저장이나 전투 명령을 쓰지 않는다.
const prep={operation:1,front:1,raid:1,traits:1,pace:1,pressure:1,pincer:1,collection:1,retarget:1,pursuit:1};
const ally=(id,p)=>({id,name:id,...xy(p),hp:20,maxHp:20,shield:0,def:1,aura:0});
const foe=(id,p)=>({...ally(id,p),enemy:true,raid:'runner',role:'rush',atk:6,range:1,move:2});
function scene(options={}){
 const board={};
 for(let x=0;x<9;x++)for(let y=0;y<9;y++)board[coord(x,y)]='.';
 return {field:'road27',clear:true,width:9,height:9,round:1,limit:7,phase:'player',difficulty:2,
  board,boardChanges:{},prep:{...prep,...options},operation:{kind:'cargo',n:27,site:'I5',waves:[]},
  units:{left:foe('left','E5'),neo:ally('neo','H5')}};
}
const hitIds=i=>i.hits.map(h=>h.target);

test('이동한 아군을 향해 새 경로로 추격하고 예고를 다시 읽어도 체력과 배치는 바뀌지 않는다',()=>{
 const s=scene();
 plan(s);
 assert.deepEqual(s.intents[0].route,['F5','G5']);
 Object.assign(s.units.neo,xy('E8'));
 const before=structuredClone(s.units);
 refresh(s);
 assert.deepEqual(s.intents[0].route,['E6','E7']);
 assert.deepEqual(hitIds(s.intents[0]),['neo']);
 assert.equal(s.intents[0].hits[0].p,'E8');
 const once=structuredClone(s.intents);
 refresh(s);
 assert.deepEqual(s.intents,once);
 assert.deepEqual(s.units,before);
});

test('출전 당시의 추격 판본을 복원하고 기존 편성은 이동해도 원래 경로를 유지한다',()=>{
 for(const pursuit of [undefined,0,true,1]){
  const setup={...prep,difficulty:2};
  if(pursuit===undefined)delete setup.pursuit;
  else setup.pursuit=pursuit;
  const saved=expedition('garden',setup);
  const restored=replay(JSON.parse(JSON.stringify(record(saved))));
  assert.equal(restored.prep.pursuit,pursuit);
  assert.deepEqual(restored.intents,saved.intents);
  if(pursuit===1)continue;
  const s=scene({pursuit});
  plan(s);
  Object.assign(s.units.neo,xy('E8'));
  refresh(s);
  assert.deepEqual(s.intents[0].route,['F5','G5']);
  assert.deepEqual(s.intents[0].hits,[]);
 }
});

test('고난도에서도 이동형 한 명은 한 동료만 공격하며 인계 뒤에는 닿는 운반자를 다시 고른다',()=>{
 const s=scene();
 Object.assign(s.units.neo,xy('F5'));
 s.units.luna=ally('luna','D5');
 s.operation.carrier='neo';
 plan(s);
 for(const id of ['neo','luna']){
  s.operation.carrier=id;
  refresh(s);
  const i=s.intents[0];
  assert.deepEqual(hitIds(i),[id]);
  const after=structuredClone(s),enemy=after.units.left;
  if(i.route.length)Object.assign(enemy,xy(i.route.at(-1)));
  assert.deepEqual(targets(after,enemy,i).map(v=>v.id),[id]);
 }
 Object.assign(s.units.luna,xy('A1'));
 refresh(s);
 assert.deepEqual(hitIds(s.intents[0]),['neo']);
});

test('방어전 돌격대는 공격할 동료가 없을 때만 입구로 전진한다',()=>{
 const s=scene();
 Object.assign(s.operation,{kind:'defend',site:'E1'});
 Object.assign(s.units.neo,xy('E9'));
 plan(s);
 assert.deepEqual(s.intents[0].route,['E4','E3']);
 assert.deepEqual(s.intents[0].hits,[]);
 Object.assign(s.units.neo,xy('E8'));
 refresh(s);
 assert.deepEqual(s.intents[0].route,['E6','E7']);
 assert.deepEqual(hitIds(s.intents[0]),['neo']);
});

test('첫 지역의 먼 수비병도 첫 턴부터 접근하며 이동 불가 칸을 가로지르지 않는다',()=>{
 const s=scene();
 s.field='road03';
 s.operation.n=3;
 Object.assign(s.units.left,xy('A5'),{role:'guard',raid:'guard'});
 Object.assign(s.units.neo,xy('I5'));
 s.board.B5='#';
 plan(s);
 const [i]=s.intents;
 assert.equal(i.route.length,2);
 assert.ok(!i.route.includes('B5'));
 assert.deepEqual(i.hits,[]);
});

test('막힌 강은 우회하고 새 다리가 열리면 그 턴의 짧은 공격 경로로 바뀐다',()=>{
 const s=scene();
 s.units.left.move=3;
 Object.assign(s.units.neo,xy('G5'));
 s.board.F5='~';
 plan(s);
 const before=s.intents[0].route;
 assert.equal(before.includes('F5'),false);
 assert.equal(before.length,3);
 assert.equal(dist(before.at(-1),pos(s.units.neo)),1);
 s.boardChanges.oathBridge='F5';
 refresh(s);
 assert.deepEqual(s.intents[0].route,['F5']);
 assert.deepEqual(hitIds(s.intents[0]),['neo']);
});

test('앞선 적이 비운 길을 따라가되 이미 점유한 공격 칸에는 겹쳐 서지 않는다',()=>{
 const s=scene();
 s.units.right=foe('right','C5');
 plan(s);
 const [lead,follow]=s.intents;
 assert.equal(lead.route.at(-1),'G5');
 assert.equal(follow.route.at(-1),'E5');
 assert.deepEqual(follow.hits,[]);
 Object.assign(s.units.right,xy('F4'));
 refresh(s);
 assert.notEqual(s.intents[0].route.at(-1),s.intents[1].route.at(-1));
});

test('정면이 막힌 뒷줄 적은 옆 공격 칸으로 돌아가며 빈자리가 생기면 다시 직진한다',()=>{
 const s=scene();
 Object.assign(s.units.left,xy('F5'));
 plan(s);
 assert.deepEqual(s.intents[0].route,['G5']);
 s.units.right=foe('right','G5');
 plan(s);
 const [rear,front]=s.intents;
 const around=rear.route.at(-1);
 assert.ok(['G4','G6'].includes(around),'G5에 적이 있으면 위나 아래로 우회');
 assert.deepEqual(rear.hits,[]);
 assert.deepEqual(hitIds(front),['neo']);
 const flank=structuredClone(s);
 Object.assign(flank.units.left,xy(around));
 refresh(flank);
 assert.deepEqual(hitIds(flank.intents[0]),['neo']);
 s.units.right.hp=0;
 refresh(s);
 assert.deepEqual(s.intents[0].route,['G5']);
 assert.deepEqual(hitIds(s.intents[0]),['neo']);
});

test('두 칸 밖의 수풀 회피와 고지 사거리를 즉시 적용한다',()=>{
 const s=scene();
 Object.assign(s.units.neo,xy('I5'));
 s.board.F5='h';
 plan(s);
 assert.deepEqual(hitIds(s.intents[0]),[]);
 s.units.left.range=2;
 refresh(s);
 assert.deepEqual(s.intents[0].route,['F5']);
 assert.deepEqual(hitIds(s.intents[0]),['neo']);
 s.board.I5='f';
 refresh(s);
 assert.deepEqual(s.intents[0].hits,[]);
});

test('묶인 적은 제자리에서만 공격하고 침묵이나 끊기로 지운 공격은 복구하지 않는다',()=>{
 const s=scene();
 plan(s);
 s.units.left.bound=s.round;
 refresh(s);
 assert.deepEqual(s.intents[0].route,[]);
 assert.deepEqual(s.intents[0].hits,[]);
 Object.assign(s.units.neo,xy('E6'));
 refresh(s);
 assert.deepEqual(s.intents[0].route,[]);
 assert.deepEqual(hitIds(s.intents[0]),['neo']);
 s.intents=[];
 refresh(s);
 assert.deepEqual(s.intents,[]);
});

test('흑월의 2단계 추적은 처음 표시한 자리와 인접 칸에 고정되고 단계 전환 때 갱신된다',()=>{
 const s=scene({deck:{version:1}});
 s.field='eclipse';
 Object.assign(s.operation,{kind:'boss',n:52});
 s.oath={target:'eclipse'};
 delete s.units.left;
 s.units.eclipse={...foe('eclipse','C5'),role:'boss',move:0,maxHp:120,hp:70};
 plan(s);
 const cells=[...s.intents[0].cells];
 assert.ok(cells.includes('H5')&&cells.includes('H6'));
 Object.assign(s.units.neo,xy('E5'));
 refresh(s);
 assert.deepEqual(s.intents[0].cells,cells);
 assert.deepEqual(s.intents[0].hits,[]);
 s.units.eclipse.hp=40;
 refresh(s);
 assert.equal(s.intents[0].phase,3);
 assert.deepEqual(hitIds(s.intents[0]),['neo']);
});

test('앞선 타격의 보호막 소진과 전멸을 반영하고 마지막 아군 차례에는 공격 예고를 비운다',()=>{
 const s=scene();
 Object.assign(s.units.neo,xy('F5'),{hp:2,shield:6});
 s.units.right=foe('right','G5');
 s.units.back=foe('back','F4');
 plan(s);
 const hits=s.intents.flatMap(i=>i.hits);
 assert.deepEqual(hits.map(h=>[h.absorbed,h.loss]),[[5,0],[1,2]]);
 assert.equal(s.units.neo.hp,2);
 assert.equal(s.units.neo.shield,6);
 s.round=s.limit;
 refresh(s);
 assert.deepEqual(s.intents,[]);
});
