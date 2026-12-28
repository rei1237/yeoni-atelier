// node tools/qa/companion-career.mjs [--full]
// 개발용 자동 영업·회피 시뮬레이션이다. 사냥 결과·영입·재고·인연은 실제 명령으로만 바뀐다.
import assert from 'node:assert/strict';
import {createGame} from '../../src/game/state.js';
import {dispatch,tick} from '../../src/game/engine.js';
import {pendingStory} from '../../src/game/calendar.js';
import {bondQuestion} from '../../src/data/bond-dialogues.js';
import {recruitView} from '../../src/game/economy.js';
import {progress,newCareer} from '../../src/rpg/career.js';
import {availableHeroes} from '../../src/rpg/crew.js';
import {serialize,deserialize} from '../../src/core/save.js';
import {botHunt} from '../sim-hunt.mjs';

import {careerMonthStory} from '../../src/story/career.js';
import {RULES} from '../../src/config/rules.js';

const full=process.argv.includes('--full');
let s=createGame({dev:true,edition:'five',seed:613});
let career={...newCareer(),storyCrew:true};
const days=full?s.calendar.totalTurns:40;
const stories=new Set(),met=new Map();

function cmd(type,args={}){
 const r=dispatch(s,{type,...args});
 assert.ok(r.ok,type+' '+r.reason);
}
function story(){
 while(pendingStory(s)){
  const id=pendingStory(s);
  assert.ok(!stories.has(id),id);
  if(/^m\d+$/.test(id))assert.ok(careerMonthStory(Number(id.slice(1)),s)?.length,id);
  stories.add(id);
  cmd('story.seen',{id});
 }
}
function hunt(){
 const use=(type,opts={})=>dispatch(s,{type,...opts});
 for(let level=0;level<10&&s.gold>5000;level++)use('hunt.train',{level});
 for(let j=0;j<3&&s.gold>=7000;j++)if(!use('armory.buy',{id:'tonic'}).ok)break;
 for(const id of ['fluff_cape','churu_magnet','crescent_wand'])if(s.gold>40000)use('gear.buy',{id});
 for(const id of ['aura','orbit','bell','whisker','hat','crescent'])use('armory.learn',{id});
 for(const line of ['forge','charm'])for(let k=0;k<8&&use('armory.tech',{line}).ok;k++);
 for(const id of ['bolt','orbit','aura'])use('armory.tech',{line:'evo',id});
 for(let k=0;k<200;k++){
  const {power=0,vitality=0,stride=0}=s.armory.upgrades.neo||{};
  const id=stride<Math.min(12,power/4)?'stride':vitality<power*.9?'vitality':'power';
  if(!use('armory.enhance',{who:'neo',id}).ok)break;
 }
 use('yun.quest');
 botHunt(s,s.hunter.maxStage,false,(state,h)=>{
  if(!h.trail?.choice&&h.hp<h.maxHp*.85)use('hunt.trail',{choice:'rest'});
  if(h.hp<h.maxHp*.55&&state.armory.supplies.tonic)use('hunt.supply',{id:'tonic'});
 });
 story();
}
function invite(){
 for(const row of recruitView(s)){
  if(row.devOnly)continue;
  if(row.status==='available'){
   cmd('recruit.complete',{id:row.id});
   assert.ok(!met.has(row.id));
   met.set(row.id,s.day);
  }
  if(met.get(row.id)===s.day-1)cmd('cast.story',{id:row.id});
 }
 career=progress(career,{type:'story',cafe:s});
 for(const id of met.keys())if(id!=='cheongtokki')assert.ok(availableHeroes(career).includes(id),id);
}
function shift(){
 cmd('shift.start');
 cmd('auto.toggle',{on:true,sim:true});
 for(let t=0;t<RULES.SHIFT_MS&&s.mode==='shift';t+=30000){
  for(const id of ['milk','bean','tea','sugar','egg','flour']){
   if(s.stock[id]<5)dispatch(s,{type:'shop.buy',ingredientId:id,qty:12});
  }
  tick(s,30000);
 }
 assert.equal(s.mode,'settlement');
 cmd('settlement.close');
 story();
}
cmd('story.seen',{id:'prologue'});
for(let n=1;n<=days;n++){
 assert.equal(s.day,n);
 assert.ok(!s.calendar.ended);
 story();
 if(s.affinity.neo<100){
  const q=bondQuestion(s,'neo');
  cmd('bond.talk',{id:'neo',choiceId:q.answers[0].id,token:q.token});
  story();
 }
 if(n>1&&(!s.ledger.story['hanbi:100']||s.yunQuest?.status!=='complete'||!s.museongEncounter))hunt();
 invite();
 shift();
 if(n%9===0){
  const restore=deserialize(serialize(s));
  assert.ok(restore.ok);
  s=restore.state;
 }
}
const firstDay={moka:10,yun:25,solv:49,museong:64,bambi:91,lune:109,seohanbi:133,raven:154};
for(const [id,day] of met)assert.ok(day>=firstDay[id],id+' '+day);
assert.equal(availableHeroes(career).length,4+met.size);
if(!full)assert.equal(met.size,2);
for(const [id,day] of met)if(day<=days)assert.ok(s.ledger.story['cast:'+id],id);
if(full){
 assert.equal(availableHeroes(career).length,12);
 assert.equal(new Set([...met.values()].map(day=>Math.floor((day-1)/36))).size,5);
 assert.ok(s.calendar.ended);
 assert.ok(stories.has('ending:'+s.calendar.endingId));
 assert.equal([...stories].filter(k=>/^m\d+$/.test(k)).length,60);
 cmd('postgame.open');
 invite();
}
console.log({days,met:Object.fromEntries(met),heroes:availableHeroes(career).length,stories:stories.size,ending:s.calendar.endingId});
