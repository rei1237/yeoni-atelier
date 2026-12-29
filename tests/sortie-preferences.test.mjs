import test from 'node:test';
import assert from 'node:assert/strict';
import {availableHeroes} from '../src/rpg/crew.js';
import {lastDifficulty,chooseDifficulty,formationSnapshot,restoreFormation,rememberFormation,lastFormation,sameFormation,sortieDefaults} from '../src/rpg/sortie-preferences.js';
import {missionStats,missionTime} from '../src/rpg/scouting.js';

const key='test-expedition';
function memory(){
 const store=new Map([[key,'이전 원정 기록']]);
 return {getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
}
const setup=['I14','H14','J14','I15','G14','K14'];
const other=['L17','K17','M17','L18','J17','N17'];
const crew={team:['raven','yeoni','luna'],starts:['G14','I15','H14'],difficulty:2,front:1};
const members=availableHeroes({storyCrew:true,recruits:['raven']});

test('난이도는 첫 선택 전 일반이며 허용한 버튼만 기억하고 원래 진행 기록은 건드리지 않는다',()=>{
 const store=memory();
 assert.equal(lastDifficulty(store,key),0);
 assert.equal(store.getItem(key+'.difficulty'),null);
 for(const i of ['1','0','2']){
  assert.equal(chooseDifficulty(store,key,i),Number(i));
  assert.equal(lastDifficulty(store,key),Number(i));
 }
 for(const value of ['-1','2.0','3','02','',null,undefined,2,['1']]){
  assert.equal(chooseDifficulty(store,key,value),null);
  assert.equal(lastDifficulty(store,key),2);
 }
 store.setItem(key+'.difficulty','99');
 assert.equal(lastDifficulty(store,key),0);
 assert.equal(store.getItem(key),'이전 원정 기록');
});

test('저장된 출전 인원과 자리를 다른 전장의 같은 순번에 매핑하며 난이도와 전장 크기는 옮기지 않는다',()=>{
 const store=memory(),original=structuredClone(crew),preferred=formationSnapshot(crew,setup);
 rememberFormation(store,key,{prep:crew,setup});
 assert.equal(store.getItem(key),'이전 원정 기록');
 assert.equal(lastDifficulty(store,key),0);
 const loaded=lastFormation(store,key,other,members);
 assert.deepEqual(loaded,{team:crew.team,starts:['J17','L18','K17']});
 assert.ok(sameFormation(crew,restoreFormation(preferred,setup,members)));
 loaded.team.reverse();loaded.starts.reverse();
 assert.equal(sameFormation(loaded,restoreFormation(preferred,other,members)),false);
 assert.deepEqual(crew,original);
 assert.ok(sameFormation(crew,lastFormation(store,key,setup,members)));
});

test('동료 합류 전·중복 인원·겹친 자리·범위 밖 순번·손상된 저장을 불러오지 않는다',()=>{
 const store=memory(),saved=formationSnapshot(crew,setup);
 const first=availableHeroes({storyCrew:true});
 assert.equal(restoreFormation(saved,setup,first),null);
 for(const team of [['raven','luna','luna'],['neo','raven'],['neo','luna','seohanbi'],['neo','luna','constructor'],null]){
  assert.equal(restoreFormation({...saved,team},setup,members),null);
 }
 for(const slots of [[1,2,2],[-1,0,1],[0,1,6],[0,1,2.5],['0',1,2],[],null]){
  assert.equal(restoreFormation({...saved,slots},setup,members),null);
 }
 assert.equal(formationSnapshot({...crew,starts:['I14','H14','X99']},setup),null);
 assert.equal(formationSnapshot({...crew,starts:['I14','I14','H14']},setup),null);
 store.setItem(key+'.formation','{');
 assert.equal(lastFormation(store,key,setup,members),null);
});

test('설정 저장이 막혀 있어도 난이도 선택이나 출전 기록 처리를 중단하지 않는다',()=>{
 const blocked={getItem(){throw Error()},setItem(){throw Error()}};
 assert.equal(lastDifficulty(blocked,key),0);
 assert.equal(chooseDifficulty(blocked,key,'2'),2);
 assert.doesNotThrow(()=>rememberFormation(blocked,key,{prep:crew,setup}));
 assert.equal(lastFormation(blocked,key,setup,members),null);
});

test('정찰·이야기·작전 퀴즈는 선택한 난이도와 그 전장의 제한 턴을 그대로 표시한다',()=>{
 const store=memory();
 assert.deepEqual(sortieDefaults(store,key),{front:1,difficulty:0});
 chooseDifficulty(store,key,'2');
 const saved=sortieDefaults(store,key);
 assert.deepEqual(saved,{front:1,difficulty:2});
 const rescue={...saved,field:'road13',limit:7,operation:{kind:'rescue'},units:{a:{hp:10,enemy:true}}};
 assert.equal(missionTime(rescue),'고난도 · 7턴 제한');
 assert.match(missionStats(rescue),/고난도 · 제한<strong>7턴/);
 const defend={...rescue,operation:{kind:'defend',turns:6,required:9}};
 assert.equal(missionTime(defend),'고난도 · 6턴 방어');
 assert.match(missionStats(defend),/고난도 · 방어<strong>6턴.*최소 격파<strong>9명/);
 chooseDifficulty(store,key,'1');
 assert.equal(missionTime({...rescue,...sortieDefaults(store,key),limit:8}),'어려움 · 8턴 제한');
 assert.equal(missionTime(rescue),'고난도 · 7턴 제한');
});
