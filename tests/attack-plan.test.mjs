import test from 'node:test';
import assert from 'node:assert/strict';
import {expedition,command,step,preview} from '../src/rpg/battle.js';
import {pos,reachable} from '../src/rpg/board.js';
import {attackPlan,attackable,armed,directAttack} from '../src/rpg/attack-plan.js';
import {claim,seal,lastClaim} from '../src/rpg/claim-seal.js';
import {fieldReply} from '../src/ui/reactions.js';

const field=()=>expedition('garden',{front:1,operation:1,raid:1,traits:1,growth:1,pace:1,campaign:1,pincer:1,pressure:1,storyCrew:true,moonRank:0,retarget:1,collection:1});

test('동료의 수금반 답변은 턴마다 달라지고 위험·행동 완료 대사를 가리지 않는다',()=>{
 const s=field(),u=s.units.yeoni;
 assert.match(fieldReply(u,s),/별 하나/);
 assert.notEqual(fieldReply(u,s),fieldReply(u,{...s,round:2}));
 for(const v of [{...u,acted:true},{...u,hp:1}])assert.equal(fieldReply(v,s),fieldReply(v));
});

test('공격 위치와 방식을 여러 번 바꿔도 확정 전에는 위치·난수·기록이 유지된다',()=>{
 const s=field(),before=structuredClone(s);
 const aim=(p,style)=>attackPlan(s,'neo','left',p,style);
 assert.ok(attackable(s,'neo',reachable(s,s.units.neo).stops).includes(pos(s.units.left)));
 const base=aim();
 assert.deepEqual([...base.attackStops].sort(),['G12','H11']);
 assert.equal(base.preview.p,'G12');
 assert.equal(aim('Z9').preview.p,'G12');
 const alt=aim('H11','aim');
 assert.equal(alt.preview.p,'H11');
 assert.equal(alt.choice.action,'aim');
 assert.equal(alt.choice.chance.amount[0],aim('H11').choice.chance.amount[0]+2);
 assert.equal(aim('H11','smash').choice.chance.F,0);
 assert.deepEqual(s,before);
 const result=step(s,command(s,'neo',alt.preview.p,alt.choice.action,alt.choice.target));
 assert.ok(result.ok);
 assert.equal(pos(result.state.units.neo),'H11');
 assert.equal(result.state.commandLog.length,1);
 assert.equal(attackPlan(result.state,'neo','right'),null);
});
test('제자리에서 공격할 수 있으면 먼저 권하고 아군과 먼 적은 선택하지 않는다',()=>{
 const s=field(),plan=attackPlan(s,'neo','left','H11');
 assert.equal(attackPlan(plan.preview.state,'neo','left').preview.p,'H11');
 assert.equal(attackPlan(s,'neo','bell').preview.p,'I10');
 for(const id of ['yeoni','wing0','unknown'])assert.ok(!attackPlan(s,'neo',id),id);
});
test('열 가지 인장과 수금반 대화가 전투와 연결되고 지난 규칙은 그대로 둔다',()=>{
 const types=['bat','porter','guard','runner','signal','clock','lurker','cheongtokki','seohanbi_tiger','heukwol_fragment'];
 const art=types.map(seal);
 assert.equal(new Set(art).size,10);assert.ok(art.every(s=>s.includes('<svg')));
 const s=field();
 assert.equal(claim(s,s.units.neo),'');assert.equal(lastClaim(s),'');
 assert.equal(claim({...s,prep:{}},s.units.left),'');
 const wait=step(s,command(s,'neo','G14','wait')).state;
 const end=step(wait,{type:'end',revision:wait.revision});
 const id=end.events.findLast(e=>e.kind==='hit').id;
 assert.equal(lastClaim(end.state),claim(wait,wait.units[id]));
 assert.match(lastClaim(end.state),/claim-seal/);
});

test('공격 명령만 즉시 실행한다. 정찰·자리 비교·기술·HP를 쓰는 필살기는 제외한다',()=>{
 for(const ui of [{},{aiming:'secret'},{action:'secret'},{action:'attack',choice:{action:'aim'}},
   {aiming:true,inspect:'left'},{action:'attack',aim:'H12'},{action:'attack',skills:true},{action:'attack',style:'secret'}]){
  assert.ok(!armed(ui));
 }
 assert.ok(armed({aiming:true}));
 assert.ok(armed({action:'attack',style:'smash'}));
});

test('대상을 가리킬 때는 이동하지 않는다. 첫 클릭의 이동과 타격은 명령 하나에 들어간다',()=>{
 const s=expedition('garden',{...field().prep,pursuit:1,difficulty:2});
 const ui={id:'neo',aiming:true,style:'aim',targets:attackable(s,'neo',reachable(s,s.units.neo).stops)};
 const before=structuredClone(s);
 const quick=directAttack(s,ui,'left');
 assert.ok(quick.preview.path.length);
 const hit=quick.choice,expected=quick.positions.find(o=>o.p===quick.preview.p);
 assert.equal(hit.action,'aim');
 assert.deepEqual(before,s);
 const cmd=command(s,ui.id,quick.preview.p,hit.action,hit.target,hit.to);
 const r=step(s,cmd);
 assert.ok(r.ok);
 assert.equal(r.state.commandLog.length,1);
 assert.equal(r.events.filter(e=>e.kind==='move'&&e.id==='neo').length,1);
 assert.equal(r.state.units.left.hp,expected.enemyHp);
 assert.equal(r.state.units.neo.hp,s.units.neo.hp);
 assert.equal(step(r.state,cmd).ok,false);
});

test('이동 후 적 이름이나 해당 칸으로 공격해도 지정한 자리를 바꾸지 않는다',()=>{
 const s=field(),targets=[pos(s.units.left)];
 const ui={id:'neo',action:'attack',style:'smash',targets,preview:preview(s,'neo','H11')};
 const hit=directAttack(s,ui,'left');
 assert.equal(hit.preview,ui.preview);
 assert.equal(hit.choice.action,'smash');
 assert.equal(hit.positions[0].p,'H11');
 assert.equal(directAttack(s,ui,'yeoni'),null);
 assert.equal(directAttack(s,ui,'right'),null);
 assert.equal(directAttack(s,{...ui,preview:preview(s,'neo',pos(s.units.neo))},'left'),null);
 assert.equal(directAttack(s,{...ui,aiming:'secret',action:null},'left'),null);
});
