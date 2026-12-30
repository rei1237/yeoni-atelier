import test from 'node:test';
import assert from 'node:assert/strict';
import {command,expedition,step,record,replay,project} from '../src/rpg/battle.js';
import {allies,pos} from '../src/rpg/board.js';
import {attackPlan} from '../src/rpg/attack-plan.js';
import {exposure} from '../src/rpg/exposure.js';
import {defeatReason,previewEnd,retryAdvice} from '../src/rpg/turn-preview.js';

const field=(id='garden',extra={})=>expedition(id,{front:1,operation:1,raid:1,traits:1,growth:1,
 pace:1,campaign:1,pincer:1,pressure:1,storyCrew:true,moonRank:0,retarget:1,collection:1,...extra});
const end=s=>step(s,{type:'end',revision:s.revision}).state;

test('구출 중 전멸과 시간 초과는 서로 다른 재도전 방법을 안내한다',()=>{
 const s={operation:{kind:'rescue',exposed:4},prep:{relay:1}};
 assert.match(retryAdvice({...s,result:'wiped'}),/두 칸.*4/);
 assert.match(retryAdvice({...s,result:'timeout'}),/인계/);
 assert.equal(retryAdvice({...s,result:'win'}),'');
 assert.equal(retryAdvice({...s,result:'quit'}),'');
});

test('확장 전장 3턴의 체력과 점령 패배 예측은 실제 판정과 같고 확인 취소는 기록을 남기지 않는다',()=>{
 let s=field();
 for(let turn=1;turn<=3;turn++){
  const before=structuredClone(s),plan=previewEnd(s);
  assert.deepEqual(s,before);
  assert.equal(plan.waiting,3);
  if(turn===2)assert.match(plan.advice,/다음 턴에 되찾아야/);
  if(turn===3)assert.match(plan.advice,/입구를 점령한 적/);
  s=end(s);
  assert.equal(plan.result,s.result);
  assert.equal(plan.lost,turn===3);
  for(const u of plan.party)assert.equal(s.units[u.id].hp,u.after);
 }
 assert.equal(s.result,'breach');
 assert.equal(previewEnd(s),null);
 const rewind=step(s,{type:'rewind',revision:s.revision}).state;
 assert.deepEqual(previewEnd(replay(record(rewind))),previewEnd(rewind));
 assert.equal(previewEnd(rewind).result,'breach');
});

test('이미 행동한 동료는 대기 인원에서 빼고 전투 이탈을 반영한다',()=>{
 const field1=field();
 const s=step(field1,command(field1,'neo','G14','wait')).state;
 s.units.neo.hp=1;
 const plan=previewEnd(s);
 assert.equal(plan.waiting,2);
 assert.equal(plan.party.find(u=>u.id==='neo').waiting,false);
 assert.equal(plan.out,1);
 assert.equal(allies(end(s)).length,2);
});

test('격파 수 미달은 전장 크기와 난이도에 맞게 실제 성과와 남은 수를 구분한다',()=>{
 for(const [front,difficulty,defeated,required] of [[0,0,0,1],[1,0,2,3],[1,1,2,4],[1,2,2,5]]){
  const s=field('garden',{front,difficulty});
  s.round=s.operation.turns||4;
  s.intents=[];
  for(const u of Object.values(s.units).filter(v=>v.enemy).slice(0,defeated))u.hp=0;
  const plan=previewEnd(s),final=end(s);
  assert.equal(plan.result,'unopposed');
  assert.equal(plan.lost,true);
  assert.ok(plan.advice.includes((required-defeated)+'명을 더'));
  assert.ok(defeatReason(final).includes(required+'명 중 '+defeated+'명'));
 }
});

test('전멸과 방어 성공도 복사본에서만 판정한다',()=>{
 const s=end(end(field()));
 for(const u of allies(s))u.hp=1;
 const plan=previewEnd(s);
 assert.equal(plan.result,end(s).result);
 assert.equal(plan.result,'wiped');
 assert.equal(plan.out,3);
 const last=field();
 last.round=last.operation.turns;
 last.intents=[];
 for(const u of Object.values(last.units).filter(v=>v.enemy).slice(0,last.operation.required))u.hp=0;
 const before=structuredClone(last);
 assert.equal(previewEnd(last).result,'win');
 assert.deepEqual(last,before);
});

test('밀가루 수송 4턴에 제자리 공격으로 쓰러질 때만 안전한 위치를 먼저 권하고 지정하면 그대로 둔다',()=>{
 let s=field('road03');
 for(let i=0;i<3;i++)s=end(s);
 const before=structuredClone(s);
 const choice=p=>attackPlan(s,'neo','bat',p);
 const risk=a=>{
  const after=project(a.preview,'neo',a.choice);
  return exposure(after,a.preview.p,after.units.neo);
 };
 const here=pos(s.units.neo),manual=choice(here);
 assert.equal(manual.preview.p,here);
 assert.equal(risk(manual).lethal,true);
 assert.equal(risk(choice()).lethal,false);
 assert.deepEqual(s,before);
});
