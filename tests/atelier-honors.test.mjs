import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {keepsakes} from '../src/rpg/keepsakes.js';
import {albumView} from '../src/rpg/album-view.js';
import {honorsBook,albumCareer} from '../src/rpg/achievements.js';
import {advanceTea,orders,pantry,teaPage} from '../src/rpg/midnight-tea.js';
import {canDeploy} from '../src/rpg/crew.js';
import {createGame} from '../src/game/state.js';
import {trials,trialTeam,heroFace} from '../src/rpg/companion-trials.js';
import {newCareer,progress} from '../src/rpg/career.js';
import {attackPlan,secretTargets} from '../src/rpg/attack-plan.js';
import {practiceBattle} from '../src/rpg/practice.js';
import {vitality,condition} from '../src/rpg/vitals.js';
import {combatForecast} from '../src/rpg/forecast.js';
import {project,step,command} from '../src/rpg/battle.js';
import {reachable,pos} from '../src/rpg/board.js';

const art=id=>existsSync(new URL('../assets/illustrated/'+id+'.webp',import.meta.url));
const tab=(key,name)=>'<button>'+name+'</button>';
test('원정 기록이 없을 때 윤달은 만나기 전 잠기고 합류 직후 앨범에서 열린다',()=>{
 const s=createGame({dev:true}),saved={wins:{}};
 s.meta.devData=true;
 assert.equal(canDeploy(albumCareer(s,saved),'yun'),false);
 s.roster.yun={usableFrom:s.day};
 assert.equal(canDeploy(albumCareer(s,saved),'yun'),true);
 assert.deepEqual(saved,{wins:{}});
 const old=newCareer();
 assert.equal(canDeploy(albumCareer(null,old),'yun'),true);
});
test('심야 주문은 틀린 재료를 돌려주고 엽서 세 장의 뒷이야기를 구분한다',()=>{
 let state={index:0,picked:[]};
 for(const [id] of pantry)assert.ok(art('pantry/'+id),id);
 for(const o of orders){
  assert.ok(art('pantry/'+o.dish));
  assert.ok(art('portraits/'+o.face));
  assert.equal(advanceTea(state,'pick',(o.answer[0]+1)%pantry.length).miss,true);
  for(const i of o.answer)state=advanceTea(state,'pick',i);
  assert.ok(teaPage(state,tab,0).includes(o.reply));
  state=advanceTea(state,'next');
 }
 assert.ok(!teaPage(state,tab,2).includes('그림이 이어졌다'));
 assert.ok(teaPage(state,tab,3).includes('그림이 이어졌다'));
});
test('업적 앨범은 새 기록에 비밀 편지를 미리 보여주지 않고 준비된 그림만 쓴다',()=>{
 const p={...newCareer(),storyCrew:true},book=keepsakes(null,p);
 const result=honorsBook(null,p,book),markup=albumView(null,p,book,'album',tab);
 assert.equal(result.count,0);assert.equal(result.total,24);
 for(const page of result.pages){
  assert.ok(art(page.art),page.art);
  assert.ok(!markup.includes(page.secret[1]));
 }
 const page=albumView(null,p,book,'trials',tab);
 assert.ok(!page.includes('서한비'));
 for(const t of trials)assert.ok(art('portraits/'+heroFace(t.id)),t.id);
});

test('정산 기록과 만남 조건, 전장 업적을 한 번만 세고 비밀 여섯 장을 연다',()=>{
 const p={...newCareer(),storyCrew:true,wins:{garden:3,road02:1,road03:1},stars:{garden:{objective:true,best:6}},
  trials:Object.fromEntries(trials.map(t=>[t.id,5]))};
 const s={stats:{shiftsCompleted:4,served:50,repayCount:3,recruited:3},guestStamps:{a:1,b:1,c:1},
  farm:{harvests:12,journal:{found:{a:1,b:1,c:1},cards:{a:1,b:1,c:1}}},hunter:{kills:200},
  encores:{a:{marks:[true,true,true]}},ledger:{tips:{a:1,b:1,c:1,d:1,e:1},rewards:{
   'stage:a':{},'stage:b':{},'stage:c':{},'moonwalk:neo:1':{},'performance:a':{},
   'defense:a':{},'defense:b':{},'defense:c':{},'defense:d':{},'tactics:e':{practice:true,won:true}
  }}};
 assert.equal(honorsBook(s,p,keepsakes(s,p)).count,23);
 s.ledger.rewards['tactics:e'].practice=false;
 const before=structuredClone({s,p}),book=keepsakes(s,p);
 assert.equal(honorsBook(s,p,book).count,24);
 assert.equal(albumView(s,p,book,'album',tab).match(/secret-leaf/g).length,6);
 assert.deepEqual({s,p},before);
 const base=['neo','yeoni','luna'];
 assert.deepEqual(trialTeam(base,'road06',p),base);
 const next={...p,trials:{},recruits:['moka']};
 assert.deepEqual(trialTeam(base,'road06',next),['neo','moka','luna']);
 assert.deepEqual(trialTeam(base,'road06',{...next,recruits:[]}),base);
});

test('모의전 필살기는 예측과 실행이 일치하며 원정 기록과 진행 상태를 건드리지 않는다',()=>{
 const s=practiceBattle(),p=newCareer(),before=structuredClone(s);
 const caster=s.units.yeoni,targets=secretTargets(s,'yeoni',reachable(s,caster).stops);
 assert.ok(targets.includes(pos(s.units.left)));
 const plan=attackPlan(s,'yeoni','left',pos(caster),'secret');
 const {preview:pv,choice:a}=plan,after=project(pv,'yeoni',a);
 const {wings,hint}=combatForecast('yeoni',a,pv,after,()=>'');
 assert.ok(wings.includes('만자천홍')&&wings.includes('HP −5'));
 assert.ok(hint.includes('3명 타격')&&hint.includes('총 피해 19'));
 assert.deepEqual(s,before);
 const res=step(s,command(s,'yeoni',pv.p,'secret',a.target));
 assert.equal(res.state.units.yeoni.hp,13);
 for(const {id} of a.secret.hits)assert.equal(after.units[id].hp,res.state.units[id].hp);
 assert.equal(res.state.units.yeoni.hp,after.units.yeoni.hp);
 assert.equal(progress(p,{type:'win',state:{...res.state,result:'win'}}),p);
 assert.equal(condition(4,16),'danger');assert.equal(condition(0,16),'fallen');
 assert.match(vitality(caster,'remaining',0,13),/aria-valuenow="0"/);
 assert.equal(attackPlan({...s,prep:{...s.prep,secret:0}},'yeoni','left',null,'secret'),null);
});
