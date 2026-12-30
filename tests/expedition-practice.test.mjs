import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {memoryStorage,serialize,SAVE_KEYS} from '../src/core/save.js';
import {dispatch} from '../src/game/engine.js';
import {yeoniThreshold} from '../src/data/yeoni-level.js';
import {fieldOrder} from '../src/rpg/episodes.js';
import {fieldLock,routeAccess} from '../src/rpg/access.js';
import {trial} from '../tools/expedition.mjs';
import {command,expedition,preview,step,record,replay} from '../src/rpg/battle.js';
import {pos} from '../src/rpg/board.js';
import {isPractice,practiceBattle} from '../src/rpg/practice.js';
import {verifiedReward} from '../src/rpg/requests.js';

test('꽃등·서약 모의전 주소를 구분하고 정식 적 배치에 영향을 주지 않는다',()=>{
 const open=q=>isPractice(new URLSearchParams(q));
 assert.ok(open('dev=1&stage=garden&practice=1'));
 assert.ok(open('dev=1&stage=river&practice=moon'));
 assert.equal(practiceBattle().prep.counter,1);
 assert.equal(practiceBattle(true).prep.counter,1);
 for(const q of ['dev=1&stage=garden','stage=garden&practice=0','stage=river&practice=1','practice=1'])assert.equal(open(q),false);
 const {practice,...prep}=practiceBattle().prep;
 const normal=expedition('garden',prep);
 const positions=s=>[s.units.left,s.units.right].map(pos);
 assert.deepEqual(positions(normal),['G11','L11']);
 assert.deepEqual(positions(expedition('garden',{...prep,practice,requestOwner:'cafe'})),positions(normal));
});

test('모의전 첫 턴 연이가 제자리에서 만자천홍으로 세 적을 맞힌다. 되감기와 재도전은 같은 배치로 복원된다',()=>{
 const s=practiceBattle(),id='yeoni',p=pos(s.units[id]);
 assert.deepEqual(s.prep.team,['neo','yeoni','luna']);
 assert.equal(s.prep.requestOwner,undefined);
 assert.equal(s.units.yeoni.level,1);
 assert.equal(p,'I14');
 const a=preview(s,id,p).actions.find(v=>v.action==='secret'&&v.target==='left');
 assert.equal(a.secret.name,'만자천홍');
 const {state,events}=step(s,command(s,id,p,a.action,a.target));
 assert.equal(state.units[id].hp,s.units[id].hp-5);
 assert.deepEqual(events.filter(e=>e.kind==='hit').map(e=>[e.p,e.amount]),[['I11',9],['I9',5],['K11',5]]);
 assert.deepEqual(replay(record(state)),state);
 assert.deepEqual(step(state,{type:'rewind',revision:state.revision}).state.units,s.units);
 assert.deepEqual(practiceBattle(),s);
});

function sandbox(t){
 for(const key of ['localStorage','matchMedia']){
  const original=Object.getOwnPropertyDescriptor(globalThis,key);
  t.after(()=>{if(original)Object.defineProperty(globalThis,key,original);else delete globalThis[key]});
 }
 Object.defineProperty(globalThis,'matchMedia',{configurable:true,value:()=>({matches:false})});
 const storage=memoryStorage();
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage});
 return storage;
}

test('방해 사건 전에는 예전 기록으로도 직행할 수 없고 사건 뒤에는 같은 원정을 이어 간다',async t=>{
 const store=sandbox(t),s=createGame({dev:true});
 const {key,campaignOpen,save}=await import('../src/rpg/save4.js?story');
 assert.equal(campaignOpen('garden'),false);
 assert.equal(campaignOpen('river'),false);
 save(expedition('garden'));
 const before=store.getItem(key);
 assert.equal(campaignOpen('garden'),true);
 store.setItem(SAVE_KEYS.dev,serialize(s));
 assert.equal(campaignOpen(),false);
 assert.equal(campaignOpen('garden'),false);
 const previous={garden:1};
 assert.match(fieldLock(s,previous,'garden'),/호스트 카페/);
 assert.ok(dispatch(s,{type:'story.seen',id:'m0'}).ok);
 s.day=9;s.stats.shiftsCompleted=8;s.yeoniGrowth.xp=yeoniThreshold(6);
 assert.ok(dispatch(s,{type:'story.seen',id:'m2'}).ok);
 assert.match(routeAccess(s,previous).hint,/인수 빚/);
 assert.ok(dispatch(s,{type:'debt.repay',amount:100,requestId:'first'}).ok);
 assert.match(fieldLock(s,previous,'garden'),/방해 사건/);
 assert.ok(dispatch(s,{type:'story.seen',id:'ev:obstruction'}).ok);
 store.setItem(SAVE_KEYS.dev,serialize(s));
 assert.equal(campaignOpen('garden'),true);
 assert.equal(campaignOpen('river'),false);
 assert.equal(store.getItem(key),before);
 s.stats.shiftsCompleted=10;
 const wins=Object.fromEntries(fieldOrder.slice(0,16).map(id=>[id,1]));
 assert.match(fieldLock(s,wins,'river'),/17전/);
 wins.road17=1;
 assert.equal(fieldLock(s,wins,'river'),'');
});

test('승리한 모의전도 정식 원정 기록·의뢰 사례금에 반영하지 않는다',async t=>{
 const cafe=createGame({dev:true});
 const proof=record(trial('garden',613,false,{raid:1,requestOwner:cafe.meta.createdAt}));
 assert.ok(verifiedReward(cafe,proof));
 const practice={...proof,prep:{...proof.prep,practice:1}};
 const winner=replay(practice);
 assert.equal(winner.result,'win');
 assert.equal(verifiedReward(cafe,practice),undefined);
 const storage=sandbox(t);
 const session=await import('../src/rpg/save4.js');
 session.save(expedition('garden'));
 const before=storage.getItem(session.key);
 assert.ok(before);
 session.save(practiceBattle());
 session.save(winner);
 assert.equal(storage.getItem(session.key),before);
});
