import test from 'node:test';
import assert from 'node:assert/strict';
import {escortOrder,relayOrder} from '../src/rpg/field-guide.js';

// 표시용 고정 자료. 명령을 실행하거나 전투를 진행하지 않는다.
function preview(kind='cargo'){
 return {
  round:2,limit:7,prep:{relay:1,retarget:1},
  operation:{kind,thing:kind==='cargo'?'밀가루':'배달부',carrier:'neo',site:'D8',exit:'D9',exposed:3},
  units:{
   neo:{id:'neo',hp:15,x:3,y:7,acted:true,guard:true},luna:{id:'luna',hp:8,x:0,y:5},
   foe:{id:'foe',hp:5,enemy:true},other:{id:'other',hp:5,enemy:true}
  },
  intents:[{id:'foe',hits:[{p:'D8',amount:7,loss:5}]}]
 };
}
const before={operation:{carrier:null}},carrying={operation:{carrier:'neo'}};

test('확보와 구출은 운반자의 실제 방어 후 피해와 고립 경고를 표시한다',()=>{
 for(const kind of ['cargo','rescue']){
  const state=preview(kind),snapshot=structuredClone(state);
  const prompt=escortOrder(before,state,'neo');
  assert.equal(prompt.label,kind==='cargo'?'확보':'구출');
  assert.equal(prompt.note,'방어 +2');assert.equal(prompt.win,false);
  assert.match(prompt.hint,/피해 5 · HP 10/);assert.match(prompt.hint,/고립 시 피격 \+3/);
  assert.match(prompt.title,/귀환 ↓1/);
  assert.equal(escortOrder(before,state,'luna'),null);
  assert.deepEqual(state,snapshot);
 }
});

test('귀환 칸의 봉쇄를 푼 뒤에만 귀환 승리 버튼을 보여 준다',()=>{
 const state=preview();
 state.units.neo.y=8;
 state.operation.safe=true;
 const ready=escortOrder(carrying,state,'neo');
 assert.equal(ready.label,'귀환');assert.equal(ready.note,'승리 확정');
 assert.doesNotMatch(ready.hint,/피해|위험/);
 state.oath={targets:['foe','other']};
 Object.assign(state.operation,{blockade:true,answers:{foe:1,other:1}});
 const blocked=escortOrder(carrying,state,'neo');
 assert.equal(blocked.label,'대기');assert.equal(blocked.note,'귀환 봉쇄');
 assert.match(blocked.title,/같은 대상 대응 1\/2/);assert.equal(blocked.win,false);
 state.operation.answers.foe=2;
 assert.equal(escortOrder(carrying,state,'neo').win,true);
 state.operation.answers.foe=1;state.units.foe.hp=0;
 assert.equal(escortOrder(carrying,state,'neo').label,'귀환');
});

test('이탈·호위·마지막 행동과 적 전멸을 구분한다',()=>{
 const state=preview('rescue');
 state.units.neo.hp=5;
 state.units.luna.x=2;state.units.luna.y=7;
 const danger=escortOrder(carrying,state,'neo');
 assert.match(danger.hint,/이탈 위험/);assert.doesNotMatch(danger.hint,/고립/);
 state.round=state.limit;state.units.luna.acted=true;
 assert.match(escortOrder(carrying,state,'neo').hint,/시간 초과/);
 state.units.foe.hp=state.units.other.hp=0;
 const victory=escortOrder(before,state,'neo');
 assert.equal(victory.win,true);assert.equal(victory.label,'구출');
 assert.match(victory.title,/적 전멸/);assert.doesNotMatch(victory.hint,/시간 초과/);
});

function relayed(){
 return {round:4,limit:5,prep:{relay:1},clear:true,boardChanges:{},
  board:{A1:'.',B1:'.',C1:'.',D1:'.',E1:'.',A2:'.',F2:'.'},
  operation:{kind:'rescue',exit:'E1',carrier:'luna'},
  units:{
   luna:{id:'luna',name:'루나',hp:10,x:0,y:0,move:3,enemy:false},
   neo:{id:'neo',name:'영냥이',hp:9,x:0,y:1,acted:true,enemy:false},
   foe:{id:'foe',hp:6,x:5,y:1,enemy:true}
  }};
}

test('인계 뒤 한 칸 차이와 늪의 이동 비용을 구분하고 부대 수치를 보존한다',()=>{
 const s=relayed(),before=structuredClone(s);
 assert.match(relayOrder(s,'luna').title,/귀환까지 1칸 부족/);
 assert.deepEqual(s,before);
 s.units.luna.move=4;
 assert.match(relayOrder(s,'luna').title,/이번 턴 귀환 가능/);
 s.board.B1='w';s.round=s.limit;
 const muddy=relayOrder(s,'luna');
 assert.match(muddy.title,/마지막 턴 · 귀환까지 2칸 부족/);
 assert.match(muddy.hint,/이동력 6 필요 .*보유 4/);
 assert.equal(relayOrder(s,'neo'),null);
 s.prep.relay=0;assert.equal(relayOrder(s,'luna'),null);
});

test('아군을 지나가도 같은 칸에 멈추지 않으며 적은 우회한다',()=>{
 const s=relayed();s.operation.kind='cargo';
 Object.assign(s.units.neo,{x:3,y:0});
 assert.match(relayOrder(s,'luna').title,/귀환까지 2칸 부족/);
 s.units.luna.move=4;
 assert.match(relayOrder(s,'luna').title,/귀환 가능/);
 Object.assign(s.units.foe,{x:2,y:0});
 assert.match(relayOrder(s,'luna').title,/귀환로 막힘/);
 Object.assign(s.board,{B2:'.',C2:'.',D2:'.',E2:'.'});
 s.units.luna.move=6;
 assert.match(relayOrder(s,'luna').hint,/6칸 · 이동 비용 6\/6/);
 Object.assign(s.units.foe,{x:4,y:0});
 assert.match(relayOrder(s,'luna').title,/귀환 칸 점유/);
});

test('봉쇄가 풀리기 전에는 귀환을 약속하지 않고, 출구에 서 있는 동료의 즉시 승리를 구분한다',()=>{
 const s=relayed();
 s.oath={targets:['foe']};s.operation.blockade=true;s.operation.answers={foe:1};
 s.units.luna.move=4;
 assert.match(relayOrder(s,'luna').title,/도착 가능 · 귀환 봉쇄/);
 s.units.luna.x=4;s.operation.safe=true;
 assert.match(relayOrder(s,'luna').title,/봉쇄 중/);
 s.operation.answers.foe=2;
 assert.equal(relayOrder(s,'luna').win,true);
});
