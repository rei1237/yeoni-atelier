import test from 'node:test';
import assert from 'node:assert/strict';
import {availableHeroes,extraHeroes,jobOf} from '../src/rpg/crew.js';
import {trialTeam} from '../src/rpg/companion-trials.js';
import {recommendSortie} from '../src/rpg/sortie-recommendation.js';

// 출전 준비에서 읽는 명단과 개인 기록만 사용한다. 전장 상태나 명령은 만들지 않는다.
const core=['neo','yeoni','luna'];
const roster={storyCrew:true,recruits:['yun',...extraHeroes]};
const veterans=ids=>Object.fromEntries(ids.map(id=>[id,{level:24,rewardIds:['first']}]));
const full=veterans(availableHeroes(roster));
const plan=(field,p=roster,profile=full,last=core)=>recommendSortie(core,field,2,p,profile,last);

test('1~6전 또는 일반·어려움이면 기존 인연 임무와 추천 순서를 유지한다',()=>{
 for(const field of ['garden','road02','road03','road04','road05','road06']){
  assert.deepEqual(plan(field),{team:trialTeam(core,field,roster),reason:''});
 }
 for(const difficulty of [0,1])for(const field of ['hill','road08','road28','hunt','eclipse']){
  const base=field==='hunt'?['neo','yun','luna']:core;
  assert.deepEqual(recommendSortie(base,field,difficulty,roster,full,core),{team:trialTeam(base,field,roster),reason:''});
 }
});

test('고난도는 임무별 직군을 갖추고 같은 동료나 직군 세 명을 그대로 반복하지 않는다',()=>{
 const types=new Set();
 for(const [field,lead,clue] of [
  ['hill','luna','당겨요'],['road08','neo','짐'],['road26','yun','입구'],
  ['river','yeoni','덩굴길'],['hunt','neo','포효'],['eclipse','yeoni','봉인']
 ]){
  const {team,reason}=plan(field);
  const roles=team.map(jobOf);
  assert.ok(roles.includes(lead),field);
  assert.equal(new Set(roles).size,3);
  assert.ok(team.some(id=>!core.includes(id)));
  assert.ok(reason.includes(clue));
  types.add(roles.join('/'));
 }
 assert.ok(types.size>=3);
});

test('초대가 끝나지 않은 동료와 임무는 추천에 드러나지 않으며 완료한 임무는 우선하지 않는다',()=>{
 const p={storyCrew:true,recruits:['luna_sis'],gatekeeperKnown:true};
 const locked=plan('road33',p);
 assert.deepEqual(locked.team,['neo','yeoni','luna_sis']);
 assert.doesNotMatch(JSON.stringify(locked),/seohanbi|서한비|흑호/);
 assert.deepEqual(plan('road33',{storyCrew:true}).team,core);
 const unlocked=plan('road33',roster,veterans(core));
 assert.ok(unlocked.team.includes('seohanbi'));
 assert.match(unlocked.priority,/서한비 인연 임무/);
 assert.doesNotMatch(plan('road33',{...roster,trials:{seohanbi:3}}).priority,/인연 임무/);
});

test('첫 출전에는 숙련자 둘을 붙이고 기존 편성과 원장·위치 자료를 바꾸지 않는다',()=>{
 const profile=veterans(core),p={storyCrew:true,recruits:['luna_sis','yun','moka']};
 const before=structuredClone([p,profile,core]);
 const suggestion=plan('hill',p,profile);
 assert.ok(suggestion.team.includes('moka'));
 assert.equal(suggestion.team.filter(id=>profile[id]).length,2);
 assert.match(suggestion.priority,/모카/);
 assert.deepEqual(plan('hill',p,profile),suggestion);
 suggestion.team.reverse();
 assert.deepEqual([p,profile,core],before);
});

// 직전에 나간 세 명만 숙련자이고 서한비는 장비 강화 직후인 명단.
const lateProfile=()=>({
 ...Object.fromEntries(availableHeroes(roster).map(id=>[id,{level:10,rewardIds:['first']}])),
 ...veterans(core),seohanbi:{level:1,xp:0,rewardIds:[]}
});
test('42전 구출과 45전 수송에서 강화만 마친 서한비를 첫 출전으로 추천한다',()=>{
 const p=lateProfile();
 for(const field of ['road42','road45']){
  const {team,priority}=plan(field,roster,p);
  assert.match(priority,/서한비 첫 출전/);
  assert.ok(team.includes('seohanbi')&&!team.includes('neo'));
  assert.equal(team.filter(id=>core.includes(id)).length,1);
  assert.ok(team.some(id=>jobOf(id)==='yun'));
  if(field==='road42')assert.ok(team.some(id=>jobOf(id)==='luna'));
 }
 p.seohanbi.rewardIds.push('first');
 assert.doesNotMatch(plan('road42',roster,p).priority,/첫 출전/);
});
test('49전은 기동대 첫 출전보다 레이븐 인연을 우선해 지원·전열과 두 명을 교대한다',()=>{
 const {team,priority}=plan('road49',roster,lateProfile());
 assert.match(priority,/레이븐 인연 임무/);
 assert.ok(team.includes('raven'));
 assert.deepEqual(team.map(jobOf),['neo','yun','luna']);
 assert.equal(team.filter(id=>core.includes(id)).length,1);
});
test('검은 호랑이 안내는 기동대 전직 여부와 무관한 첫 단계 위험 범위를 알려 준다',()=>{
 const {reason}=plan('hunt');
 assert.match(reason,/첫 단계 포효.*두 칸/);
 assert.doesNotMatch(reason,/세 칸 거리에서.*공격/);
});
