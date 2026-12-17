import test from 'node:test';
import assert from 'node:assert/strict';
import {start,step,replay,record,command} from '../src/rpg/battle.js';
import {pos,reachable,parseBoard,LAB,xy} from '../src/rpg/board.js';
test('저장 로그를 두 번 재생해도 전원이 기다린 결과가 같다',()=>{
 let s=start();
 for(let i=0;i<5;i++)s=step(s,{type:'end',revision:i}).state;
 assert.equal(s.result,'timeout');
 for(let i=0;i<2;i++)assert.deepEqual(replay(record(s)),s);
 assert.equal(step(s,{type:'end',revision:5}).ok,false);
 assert.equal(step(s,{type:'retry',revision:5}).state.seed,s.seed);
 assert.throws(()=>replay({...record(s),rulesVersion:0}));
});
test('행동은 원자적이고 오래된 명령과 불법 경로를 거부한다',()=>{
 const s=start(),before=structuredClone(s),cmd=command(s,'neo','C6','wait');
 for(const c of [{revision:5},{path:['C7','C8']},{path:['C7','C7']},{path:['X6']},{path:['D8']},{action:'attack',target:'yeoni'}]){
  const r=step(s,{...cmd,...c});
  assert.equal(r.ok,false);assert.equal(r.state,s);
 }
 const r=step(s,cmd);
 assert.equal(pos(r.state.units.neo),'C6');assert.deepEqual(s,before);
 assert.equal(step(r.state,cmd).ok,false);assert.equal(step(r.state,{...cmd,revision:1,path:[]}).ok,false);
 assert.equal(step({...s,phase:'enemy'},cmd).ok,false);
 assert.equal(step(r.state,{type:'quit',revision:1}).state.result,'quit');
});
test('지형 검증, 통과와 정지, 밀물 진입 비용',()=>{
 const s=start(),u=s.units.yeoni;
 Object.assign(u,xy('B6'));
 assert.equal(reachable(s,u).stops.B4.cost,2);
 s.round=2;assert.equal(reachable(s,u).stops.B4,undefined);
 s.round=3;assert.equal(reachable(s,u).stops.B4.cost,2);
 assert.throws(()=>parseBoard(LAB.slice(1),[]));
 assert.throws(()=>parseBoard(LAB,[u,u]));
 assert.throws(()=>parseBoard(LAB.with(4,'~~~~~~~'),[]));
});
import {center,side,link,solo} from './lab-routes.mjs';
import {run} from '../tools/lab.mjs';
import {grade,odds,actions} from '../src/rpg/actions.js';
import {plan,refresh} from '../src/rpg/intents.js';
import {activity,gain} from '../src/rpg/growth.js';
import {damage,reach} from '../src/rpg/board.js';
import {preview} from '../src/rpg/battle.js';
const ordinary=()=>9999;
function act(s,id,p,action,target,to,roll=ordinary){
 const r=step(s,command(s,id,p,action,target,to),roll);assert.ok(r.ok,action);return r.state;
}
function put(s,id,p){Object.assign(s.units[id],xy(p))}
for(const [name,lines,bridge] of [['중앙',center,true],['돌다리',side,false]])for(const normal of [false,true]){
 test(name+(normal?' 일반 고정':' 실제 시드')+' 승리와 재생, 재도전 보상 중복 없음',()=>{
  const {s}=run(lines,613,normal);
  assert.equal(s.result,'win');assert.equal(s.boardChanges.bridge,bridge);assert.equal(s.round,bridge?4:5);
  assert.deepEqual(replay(record(s),normal?ordinary:null),s);
  assert.equal(s.history.at(-1).events.filter(e=>e.kind==='result').length,1);
  assert.equal(s.history.at(-1).events.some(e=>e.kind==='enemy'),false);
  const next=step(s,{type:'retry',revision:s.revision}).state;
  assert.deepEqual(next.profile,s.profile);
  let t=next;
  for(const cmd of s.commandLog)t=step(t,{...cmd,revision:t.revision},normal?ordinary:null).state;
  assert.equal(t.result,'win');assert.deepEqual(t.profile,s.profile);
 });
}
test('단독 이동과 전원 대기 시간 초과',()=>assert.equal(run(solo).s.result,'timeout'));
test('손계산 · 시작 칸 개통, 제압, 갈대와 언덕, 미리보기 난수 불변',()=>{
 let s=start();s=act(s,'yeoni','D8','bridge',null,'D5');
 const copy=structuredClone(s);
 const {state,actions:list}=preview(s,'neo','D5');
 assert.deepEqual(s,copy);
 assert.equal(reachable(s,s.units.neo).pass.D8.cost,1);assert.equal(reachable(s,s.units.neo).stops.D8,undefined);
 assert.deepEqual(list.find(a=>a.action==='cut').chance,{F:19,N:81,amount:[6,12]});
 for(const [r,n] of [[499,12],[500,12],[1899,12],[1900,6]]){
  const t=act(s,'neo','D5','cut','bell',null,()=>r);
  assert.equal(t.units.bell.hp,16-n);assert.equal(t.units.neo.cool,2);
  assert.ok(!t.intents.some(i=>i.id==='bell'));
 }
 const {luna,left,neo}=state.units;
 assert.equal(damage(s,left,luna,'A4','C4'),2);luna.guard=true;
 assert.equal(damage(s,left,luna,'A4','C4'),1);
 assert.equal(reach(s,neo,'B3'),1);assert.equal(reach(s,luna,'F3'),3);
});
test('등급 전수와 연속 미발동, 휴식, 회복 제한',()=>{
 const counts=[0,0];
 for(let i=0;i<10000;i++)counts[grade({F:19},i)]++;
 assert.deepEqual(counts,[8100,1900]);
 let s=start();s.units.neo.miss=3;
 assert.equal(odds(s,s.units.neo,s.units.bell,6).F,33);
 s.units.luna.hp=13;s.units.neo.hp=9;
 s=act(s,'luna','E8','heal','luna',null,()=>0);
 assert.equal(s.units.luna.hp,14);assert.equal(s.units.neo.hp,11);
 assert.equal(s.rng.count,1);assert.equal(s.units.luna.activity,14);
 s=step(s,{type:'end',revision:s.revision}).state;
 assert.equal(odds(s,s.units.luna,s.units.neo,5,true).F,0);
 s=act(s,'luna','E8','heal','neo',null,()=>1000);
 assert.equal(s.units.luna.miss,0);
});
test('인연은 처치 뒤에도 한 번만, 해결 전 종료 금지와 건너뛰기',()=>{
 const {s}=run(link,613,true);
 assert.equal(s.phase,'link');assert.equal(step(s,{type:'end',revision:s.revision}).ok,false);
 const r=step(s,{type:'link',revision:s.revision,to:null});
 assert.equal(r.state.phase,'player');assert.equal(r.state.linkUsed,true);
 assert.equal(r.state.units.neo.acted,true);
 const t=run(link.slice(0,4),613,true).s;t.units.bell.hp=1;
 const b=act(t,'neo','D5','attack','bell');assert.equal(b.phase,'link');
 assert.ok(!b.intents.some(i=>i.id==='bell'));
});
test('빈칸 공격 생략, 경로 차단, 묶기와 만료',()=>{
 let s=start();put(s,'yeoni','B4');
 s=act(s,'yeoni','B4','bind','left');
 assert.deepEqual(s.intents[1].route,[]);
 const r=step(s,{type:'end',revision:1});
 assert.equal(pos(r.state.units.left),'C3');assert.equal(r.state.units.left.bound,0);
 assert.equal(r.events.filter(e=>e.kind==='miss').length,0);
 const t=start();put(t,'neo','C4');refresh(t);assert.deepEqual(t.intents[1].route,[]);
 assert.equal(t.intents[1].goal,'C8');
});
test('먼저 쓰러진 아군에게 후속 공격을 하지 않고 살아 있는 수풀 회피는 남긴다',()=>{
 const s=start();
 put(s,'neo','D3');s.units.neo.hp=1;
 put(s,'luna','E5');s.board.E5='f';
 s.intents=['bell','left','right'].map((id,i)=>({id,path:[],cells:[i===2?'E5':'D3']}));
 const r=step(s,{type:'end',revision:0});
 assert.equal(r.state.units.neo.hp,0);
 assert.deepEqual(r.events.filter(e=>e.kind==='hit'||e.kind==='miss').map(e=>[e.id,e.kind,e.p,!!e.dodge]),
  [['bell','hit','D3',false],['right','miss','E5',true]]);
});
test('이탈 시 바닥에 하나만 남고 다른 동료가 회수, 전멸 패배',()=>{
 const s=start();put(s,'neo','D3');s.units.neo.hp=1;
 s.objective.holder='neo';s.objective.ground=null;
 put(s,'luna','D2');plan(s);
 const r=step(s,{type:'end',revision:0});assert.equal(r.state.objective.ground,'D3');
 assert.equal(r.state.objective.holder,null);
 const t=act(r.state,'luna','D3','wait');
 assert.equal(t.objective.holder,'luna');assert.equal(t.objective.ground,null);
 s.units.luna.hp=s.units.yeoni.hp=0;
 assert.equal(step(s,{type:'end',revision:0}).state.result,'wiped');
});
test('마지막 전달, 당기기 두 후보와 연계 이동 귀환',()=>{
 const s=start();s.round=5;put(s,'neo','D7');s.objective.holder='neo';s.objective.ground=null;
 assert.equal(act(s,'neo','D7','pass','yeoni').result,'win');
 put(s,'yeoni','B8');
 assert.equal(actions(s,s.units.luna).filter(a=>a.action==='pull').length,2);
 assert.equal(act(s,'luna','E8','pull','neo','D8').result,'win');
 put(s,'left','C7');s.units.left.bound=5;
 const t=act(s,'neo','D7','attack','left');
 assert.equal(step(t,{type:'link',revision:1,to:'D8'}).state.result,'win');
});
test('성장 이월, 결손 보정, 최대 레벨, 이탈자와 경험치 상한',()=>{
 const s=start(),{neo,luna,yeoni}=s.units;
 luna.xp=84;activity(s,luna,16,false,[]);assert.equal(luna.level,2);assert.equal(luna.xp,0);
 neo.xp=96;activity(s,neo,12,true,[]);assert.equal(neo.xp,18);
 for(let i=1;i<=5;i++){s.round=i;activity(s,neo,18,true,[])}
 assert.equal(neo.activity,75);assert.equal(neo.roundXP[1],30);
 yeoni.growthIndex=4;yeoni.level=5;yeoni.hp=0;gain(s,yeoni,100,[]);
 assert.ok(yeoni.bonus.includes(0));gain(s,yeoni,100,[]);assert.equal(yeoni.hp,0);
 gain(s,yeoni,5000,[]);assert.equal(yeoni.level,30);assert.equal(yeoni.xp,0);
});
import {garden,boss,bossNormal} from './lab-routes.mjs';
import {project} from '../src/rpg/battle.js';
import {registerLab,dispatch} from '../src/game/engine.js';

test('기본 카페 방어전은 마지막 적을 쓰러뜨린 시점에만 승리, 중복 입력은 거부',()=>{
 registerLab(step);
 const {s}=run(garden,613,false,false,true);
 assert.equal(s.result,'win');assert.equal(s.round,4);assert.deepEqual(s,replay(record(s)));
 assert.equal(Object.values(s.units).filter(w=>w.hp&&w.enemy).length,0);
 assert.equal(dispatch(s,{type:'turn',revision:s.revision}).ok,false);
 const initial=start(613,null,0,true);
 assert.equal(dispatch(initial,s.commandLog[0]).ok,true);
 assert.ok(!preview(initial,'yeoni','D6').actions.some(a=>a.action==='bridge'));
 assert.equal(run(Array(7).fill('end'),613,false,false,true).s.result!=='win',true);
 const normal=run(garden.slice(0,8),613,true,false,true).s;
 assert.equal(normal.result,null);
});
test('끊기·대기 미리보기는 행동 뒤 위험만 바꾸고 취소하면 원본과 난수를 유지한다',()=>{
 const s=start(613,null,0,true),before=structuredClone(s);
 const p=preview(s,'neo','D5');
 const after=project(p,'neo',p.actions.find(a=>a.action==='cut'));
 assert.ok(!after.intents.some(i=>i.id==='bell'));
 assert.equal(p.state.intents[0].hits.find(h=>h.p==='D5').amount,6);
 assert.equal(project(p,'neo',p.actions.find(a=>a.action==='wait')).intents[0].hits.find(h=>h.p==='D5').amount,4);
 assert.deepEqual(s,before);
});
test('세 동료 필살 대사와 전용 효과, Lv.3, 종료 시 임시 성장 폐기',()=>{
 const s=start();for(const u of [s.units.yeoni,s.units.luna,s.units.neo])gain(s,u,200,[]);
 const flower=act(s,'yeoni','D8','bridge',null,'D5',()=>0);
 assert.equal(flower.units.neo.aura,1);assert.equal(flower.units.luna.aura,1);
 assert.equal(flower.units.luna.shield,3);
 const cat=act(flower,'neo','D5','cut','bell',null,()=>0);
 assert.equal(cat.phase,'link');
 const b=step(cat,{type:'link',to:null,revision:cat.revision}).state;
 b.units.luna.hp=1;
 const bread=act(b,'luna','E8','heal','luna',null,()=>0);
 assert.equal(bread.units.luna.hp,Math.min(17,b.units.luna.maxHp));
 const lines=bread.history.flatMap(h=>h.events).filter(e=>e.kind==='action'&&e.rank);
 assert.equal(lines.length,3);assert.ok(lines.every(e=>e.line));
 assert.equal(bread.units.luna.shield,0);
 const lost=step(bread,{type:'quit',revision:bread.revision}).state;
 const retry=step(lost,{type:'retry',revision:lost.revision}).state;
 assert.equal(retry.units.yeoni.level,1);
});
test('영냥이의 제압 휴식 중 필살은 막히고 3턴에는 다시 선택된다',()=>{
 let s=run(center.slice(0,3),613,true).s;
 assert.equal(preview(s,'neo','D5').actions.some(a=>a.action==='cut'),false);
 s=step(s,{type:'end',revision:s.revision}).state;
 assert.ok(preview(s,'neo','D5').actions.some(a=>a.action==='cut'));
});
test('같은 레벨의 성장과 연출 순서는 독립적이다',()=>{
 const a=start(245),b=start(245);
 gain(a,a.units.neo,900,[]);
 gain(b,b.units.luna,400,[]);gain(b,b.units.neo,100,[]);gain(b,b.units.neo,800,[]);
 assert.deepEqual(a.units.neo.statGains,b.units.neo.statGains);
 assert.deepEqual(a.rng,b.rng);
});
test('흑월의 십자 예고는 제압 가능하고 추적은 위치를 고정하며 체력 절반에 인접 칸이 추가된다',()=>{
 const s=start(613,null,0,'eclipse');
 const pulse=s=>s.intents.find(i=>i.id==='eclipse');
 assert.equal(pulse(s).hits.length,12);
 assert.equal(pulse(run(boss.slice(0,1),613,false,false,'eclipse').s),undefined);
 const r=run(boss.slice(0,3),613,false,false,'eclipse').s;
 assert.deepEqual(pulse(r).cells.sort(),['D5','D6','E6']);
 const moved=step(r,command(r,'neo','C6','attack','west')).state;
 assert.deepEqual(pulse(moved).cells,pulse(r).cells);
 moved.units.eclipse.hp=19;plan(moved);
 assert.ok(['D3','C4','E4','D5'].every(p=>pulse(moved).cells.includes(p)));
 assert.equal(pulse(moved).cells.length,new Set(pulse(moved).cells).size);
 moved.round=moved.limit;plan(moved);assert.equal(moved.intents.length,0);
});
test('전멸 두 전장은 필살 없이도 깨고 흑월 재도전과 리플레이가 같은 전장에 남는다',()=>{
 for(const [lines,mode,turn] of [[bossNormal,'eclipse',6],[[...garden,'luna E6 attack right','neo D4 attack hand'],true,5]]){
  const {s}=run(lines,613,true,false,mode);
  assert.equal(s.result,'win');assert.equal(s.round,turn);
  assert.deepEqual(replay(record(s),()=>9999),s);
  const retry=step(s,{revision:s.revision,type:'retry'}).state;
  assert.equal(retry.mapId,s.mapId);
  assert.equal(retry.result,null);
 }
 const {s}=run(boss,613,false,false,'eclipse');
 assert.equal(s.result,'win');assert.equal(s.round,5);
 assert.deepEqual(replay(record(s)),s);
});
