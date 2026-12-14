import test from 'node:test';
import assert from 'node:assert/strict';
import {campaignIds,difficulties} from '../src/rpg/fields.js';
import {expedition,preview,step,command,project} from '../src/rpg/battle.js';
import {lesson} from '../src/rpg/tutor.js';
import {pos,reachable} from '../src/rpg/board.js';
import {lineup,measure} from '../tools/expedition-balance.mjs';
import {GUIDES,tutorialSheet} from '../src/ui/tutorials.js';
import {defenseSteps} from '../src/ui/visit-lessons.js';
import {createGame} from '../src/game/state.js';
import {createBattle,canDeploy,deployCost} from '../src/game/tactics.js';
import {MAPS} from '../src/data/tactics.js';

test('원정 차례의 모든 전장과 난이도에서 편성과 적 능력 합을 비교한다',()=>{
 for(const id of campaignIds){
  const rows=difficulties.map((_,i)=>lineup(id,i));
  for(const [i,row] of rows.entries()){
   assert.deepEqual(row.team,rows[0].team);
   assert.equal(row.hp,rows[0].hp);
   if(i)for(const key of ['enemies','foeHp','attack','defense']){
    assert.ok(row[key]>rows[i-1][key],id+' '+row.difficulty+' '+key);
   }
  }
 }
});

test('꽃등 마을은 예고를 피하면 같은 시드의 직진보다 피해를 덜 입는다',()=>{
 const safe=measure('garden',0,[614]),direct=measure('garden',0,[614],false);
 assert.equal(safe.wins,1);
 assert.ok(safe.runs[0].damage<direct.runs[0].damage);
});

test('첫 전투의 첫 세 동료가 실제로 이동·공격하고 적 차례에 진입한다',()=>{
 for(const difficulty of difficulties.keys()){
  let s=expedition('garden',{difficulty});
  const ids=[];
  for(let n=0;n<3;n++){
   const id=lesson(s,{}).op.split(':')[1];
   const {stops}=reachable(s,s.units[id]);
   const p=lesson(s,{id,stops}).p;
   assert.ok(stops[p]);ids.push(id);
   const plan=preview(s,id,p);
   const choice=plan.actions.find(a=>a.action==='attack')||plan.actions.find(a=>a.action==='wait');
   const result=step(s,command(s,id,p,choice.action,choice.target));
   assert.ok(result.ok);s=result.state;
  }
  assert.deepEqual(ids,['neo','yeoni','luna']);
  assert.equal(s.round,2);
  assert.ok(s.history.at(-1).events.some(e=>e.kind==='enemy'));
 }
});

test('기술창에서 쓸 기술이 없으면 취소를, 묶을 적이 둘이면 대상 선택을 안내한다',()=>{
 const s=expedition('garden');
 const empty={id:'neo',preview:preview(s,'neo','D10'),skills:true};
 assert.equal(lesson(s,empty).op,'cancel');
 const ui={id:'yeoni',preview:preview(s,'yeoni','F10'),skills:true};
 assert.equal(lesson(s,ui).op,'act:bind');
 ui.action='bind';
 ui.targets=ui.preview.actions.filter(a=>a.action==='bind').map(a=>pos(s.units[a.target]));
 assert.ok(ui.targets.length>1);
 const cue=lesson(s,ui);
 assert.equal(cue.step,'aim');assert.ok(ui.targets.includes(cue.p));
 const plan=preview(s,'neo',pos(s.units.neo));
 const choice=plan.actions.find(a=>a.action==='wait');
 const projection=project(plan,'neo',choice);
 assert.match(lesson(s,{id:'neo',preview:plan,choice,projection}).line,/공격이 닿/);
});

test('수첩의 전체 안내와 방문판 공연·방어 의뢰를 구분하고 수동 열람에 실행 버튼을 붙이지 않는다',()=>{
 const book=tutorialSheet({expeditionVisit:'home'});
 const options=[...book.matchAll(/<option value="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(options.sort(),[...Object.keys(GUIDES),'performance','tactics'].sort());
 for(const key of ['performance','tactics']){
  assert.doesNotMatch(tutorialSheet({dev:true}),new RegExp('value="'+key+'"'));
 }
 const last=tutorialSheet({expeditionVisit:'home',guideId:'opening',guideStep:2});
 assert.match(last,/다 읽었어요/);assert.doesNotMatch(last,/영업 시작하기/);
});

test('방어 의뢰의 첫 실습대로 서로 다른 고지에 영냥이와 루나를 둘 수 있고 길에는 방책을 놓는다',()=>{
 for(const [name,map] of Object.entries(MAPS)){
  const b=createBattle(createGame({seed:613}),1,name);
  const [road]=map.routes[0].slice(1);
  assert.ok(canDeploy(b,'barrier',road.x,road.y).ok);
  for(const [i,id] of ['neo','luna'].entries()){
   const {x,y}=map.high[i];
   assert.ok(!canDeploy(b,id,road.x,road.y).ok);
   assert.ok(canDeploy(b,id,x,y).ok);
   b.dp-=deployCost(b,id);b.units.push({x,y,id});
  }
 }
 assert.match(defenseSteps[2],/고지에는 루나/);
 assert.match(defenseSteps[2],/길에 달빛 방책/);
});
