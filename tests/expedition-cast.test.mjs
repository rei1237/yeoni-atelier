import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createGame} from '../src/game/state.js';
import {dispatch} from '../src/game/engine.js';
import {HANBI_BEATS} from '../src/data/hunt-stages.js';
import {SPEAKERS} from '../src/story/prologue.js';
import {ASSETS} from '../src/render/assets.js';
import {newCareer,progress,loadout} from '../src/rpg/career.js';
import {availableHeroes,canDeploy} from '../src/rpg/crew.js';
import {expedition} from '../src/rpg/battle.js';
import {openingLines,encounterEnding} from '../src/rpg/field-story.js';
import {fieldOrder} from '../src/rpg/episodes.js';
import {trialTeam,trialFor,trials,trialSites} from '../src/rpg/companion-trials.js';
import {albumView,trialInvitation} from '../src/rpg/album-view.js';

const dates={moka:10,yun:25,solv:49,museong:64,bambi:91,lune:109,seohanbi:133,raven:154};
const fresh=()=>({...newCareer(),storyCrew:true});
const sync=(cafe,p=fresh())=>progress(p,{type:'story',cafe});
const team=['neo','yeoni','luna'];
const make=(field,p,party=trialTeam(team,field,p),oath=2)=>expedition(field,{
 ...loadout(p),team:party,front:1,operation:1,raid:1,secret:1,oath
});
const text=(field,p,battle)=>openingLines(field,p,null,null,battle).map(b=>b.t).join(' ');
const catalog=(p)=>albumView(null,p,null,'trials',()=>'');

test('10순부터 매달 1전씩 진행하면 초대 전 여섯 의뢰를 지나쳐도 열두 명의 인연 임무가 모두 돌아온다',()=>{
 const s=createGame({dev:true,edition:'five',seed:613});
 s.hostbar.open=true;s.affinity.neo=65;s.museongEncounter=true;s.yunQuest={status:'complete'};
 const ready=new Set(),early=[],faces=new Set();
 let p=fresh();
 for(const [i,field] of fieldOrder.entries()){
  s.day=10+i*3;
  s.ledger.story['m'+(i+3)]=true;
  if(s.day===dates.seohanbi)for(const b of HANBI_BEATS)s.ledger.story['hanbi:'+b.storyId]=true;
  for(const [id,day] of Object.entries(dates))if(day===s.day){
   assert.equal(canDeploy(sync(s,p),id),false);
   const invited=dispatch(s,{type:'recruit.complete',id});
   assert.ok(invited.ok,invited.reason);
  }
  p=sync(s,p);
  for(const [id,day] of Object.entries(dates))assert.equal(canDeploy(p,id),day<=s.day,id+' '+s.day);
  const t=trialFor(field),battle=make(field,p);
  if(t){
   if(canDeploy(p,t.id)){
    assert.ok(battle.units[t.id]);assert.ok(trialInvitation(battle,p).includes(t.title));
    ready.add(t.id);
   }else{
    early.push(i+1);assert.ok(!battle.units[t.id]);assert.equal(trialInvitation(battle,p),'');
   }
  }
  for(const line of openingLines(field,p,null,s,battle)){
   const portraits=[line.l,line.r].map(k=>k.split(':')[0]);
   assert.ok(portraits.includes(SPEAKERS[line.s].portrait));
   assert.notEqual(...portraits);assert.ok(line.t.length>0&&line.t.length<=72,line.t);
   portraits.forEach(face=>faces.add(face));
  }
 }
 assert.deepEqual(early,[2,10,15,21,28,33]);
 assert.equal(ready.size,12);assert.equal(availableHeroes(p).length,12);
 for(const key of faces){
  const img=ASSETS.talking[key]||ASSETS.actors[key];
  assert.ok(img&&existsSync(new URL('../'+img.path,import.meta.url)),key);
 }
});

test('초대를 모두 미뤄도 외부 의뢰인 외에는 가입 전 동료의 대사와 초상이 등장하지 않는다',()=>{
 const p=fresh();p.points[4]=1;
 const local={2:'yun',6:'moka',10:'solv',15:'bambi',21:'lune',25:'museong',28:'raven'};
 for(const [i,field] of fieldOrder.entries()){
  const lines=openingLines(field,p,null,null,make(field,p));
  for(const {s,t,l,r} of lines){
   assert.doesNotMatch(t,/서한비|우리 공연|우리 가게에서 다 같이/);
   for(const id in dates)if(local[i+1]!==id){
    assert.notEqual(s,id);assert.ok(![l,r].some(k=>k.split(':')[0]===id),field+' '+id);
   }
  }
  p.wins[field]=1;
  for(const result of ['win','wiped'])assert.doesNotMatch(encounterEnding(field,result,p,''),/서한비/);
 }
 assert.doesNotMatch(catalog(p),/서한비|흑호일섬/);
 const late={...p,recruits:Object.keys(dates)};
 for(const t of trials.filter(t=>dates[t.id])){
  for(const site of trialSites(t)){
   assert.ok(catalog(late).includes('at='+site.field+'&amp;open=prep'));
   assert.ok(trialTeam(team,site.field,late).includes(t.id));
  }
 }
});

test('달그늘의 신분 공개와 카페 합류를 구분하며 이미 만난 문지기는 그림자와 싸운다',()=>{
 const cafe=createGame({dev:true,edition:'five'});
 const p=sync(cafe);p.wins.hunt=1;
 assert.doesNotMatch(encounterEnding('hunt','win',p,''),/서한비/);
 assert.match(encounterEnding('hunt','win',p,''),/달그늘/);
 assert.ok(openingLines('road33',p).some(b=>b.s==='shadow_tiger'));
 cafe.ledger.story['hanbi:100']=true;
 const known=sync(cafe,p);
 assert.ok(openingLines('road33',known).some(b=>b.s==='seohanbi'));
 assert.equal(canDeploy(known,'seohanbi'),false);
 assert.equal(sync(cafe,known),known);
 cafe.roster.seohanbi={usableFrom:cafe.day};
 const recruited=sync(cafe,known);
 assert.match(text('hunt',recruited,make('hunt',recruited,['seohanbi','neo','luna'])),/그림자는 혼자/);
 assert.doesNotMatch(text('hunt',recruited,make('hunt',recruited)),/그림자는 혼자/);
});

test('월정서약 보스 안내는 출전 당시 규칙에 맞춰 읽는다',()=>{
 const p=fresh();
 for(const [field,clue] of [['river',/장부가 가리키는 자리.*가운데 카드/],['hunt',/홀수 턴엔 맨 뒤.*짝수 턴엔 맨 앞/],['eclipse',/보름엔 양끝.*그믐엔 세 장/]]){
  assert.match(text(field,p,make(field,p)),clue);
  assert.doesNotMatch(text(field,p,make(field,p,team,1)),clue);
 }
});
