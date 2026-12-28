import test from 'node:test';
import assert from 'node:assert/strict';
import {command,expedition,preview,project,step,replay,record} from '../src/rpg/battle.js';
import {extraHeroes,pioneers} from '../src/rpg/crew.js';
import {pos,reachable,units} from '../src/rpg/board.js';
import {canTarget,secretArt} from '../src/rpg/secret-art.js';
import {fieldOrder} from '../src/rpg/episodes.js';
import {radius,effectCells,skillRange} from '../src/rpg/techniques.js';

const prep={front:1,raid:1,operation:1,growth:1,traits:1,pace:1,campaign:1,pincer:1,pressure:1,retarget:1,collection:1,moonRank:0,secret:1};
const teamFor=id=>[id,...['neo','yeoni','luna'].filter(k=>k!==id).slice(0,2)];
const deploy=id=>expedition('garden',{...prep,recruits:extraHeroes,team:teamFor(id)});
const art=(pv,target)=>pv.actions.find(a=>a.action==='secret'&&(!target||a.target===target));
function cast(s,id,p,target){
 const initial=structuredClone(s);
 const pv=preview(s,id,p);
 const a=art(pv,target);
 assert.ok(a,id+' 필살기 대상 필요');
 const expected=project(pv,id,a);
 const actual=step(s,command(s,id,p,'secret',a.target));
 assert.ok(actual.ok);
 assert.deepEqual(s,initial);
 assert.deepEqual(actual.state.units,expected.units);
 assert.deepEqual(actual.state.intents,expected.intents);
 assert.deepEqual(actual.state.rng,s.rng);
 assert.deepEqual(actual.events.find(e=>e.kind==='action').secret,a.secret);
 assert.equal(actual.state.units[id].hp,s.units[id].hp-a.secret.cost);
 assert.equal(actual.state.units[id].acted,true);
 assert.equal(actual.state.units[id].secretUsed,true);
 assert.equal(a.chance.F,0);
 assert.equal(a.chance.amount[0],a.chance.amount[1]);
 return actual;
}

test('만자천홍의 주 대상과 두 칸 안의 적만 타격하고 저장·재생·다음 턴·되감기까지 일치한다',()=>{
 const s=expedition('road02',prep),pv=preview(s,'yeoni','I10'),a=art(pv,'left');
 const caster=pv.state.units.yeoni;
 assert.equal(a.secret.name,'만자천홍');
 assert.equal(a.secret.cost,5);
 const hitCells=effectCells(pv.state,'secret',pos(s.units.left),caster);
 const targets=units(s).filter(v=>v.enemy&&hitCells.includes(pos(v)));
 assert.deepEqual(targets.map(u=>u.id).sort(),['hand','left']);
 const {state,events}=cast(s,'yeoni','I10','left');
 assert.equal(state.units.left.hp,0);
 assert.equal(state.units.hand.hp,s.units.hand.hp-5);
 assert.deepEqual(events.filter(e=>e.kind==='hit').map(e=>[e.target,e.amount,e.splash]),[['left',9,false],['hand',5,true]]);
 assert.deepEqual(replay(JSON.parse(JSON.stringify(record(state)))),state);
 const next=step(state,{type:'end',revision:state.revision}).state;
 assert.equal(next.units.yeoni.acted,false);
 assert.equal(secretArt(next,next.units.yeoni).reason,'이미 사용');
 assert.equal(art(preview(next,'yeoni','I10')),undefined);
 assert.equal(step(next,command(next,'yeoni','I10','secret','hand')).ok,false);
 const rewound=step(state,{type:'rewind',revision:state.revision}).state;
 assert.deepEqual(rewound.units,s.units);
 assert.ok(art(preview(rewound,'yeoni','I10'),'left'));
 assert.deepEqual(replay(record(rewound)),rewound);
});

test('HP 비용을 치른 뒤 최소 1을 남긴다. 직접 명령으로 저체력, 사거리, 사용 횟수, 이전 규칙을 우회할 수 없다',()=>{
 const s=expedition('garden',prep);
 const move=command(s,'yeoni','I12','secret','bell');
 const testHP=hp=>{
  s.units.yeoni.hp=hp;
  return step(s,{...move,secret:{cost:0}});
 };
 assert.equal(testHP(5).ok,false);
 assert.equal(secretArt(s,s.units.yeoni).reason,'HP 부족');
 assert.equal(art(preview(s,'yeoni','I12')),undefined);
 assert.equal(testHP(6).state.units.yeoni.hp,1);
 assert.equal(secretArt(s,s.units.yeoni).reason,'대상 없음');
 assert.equal(step(s,command(s,'yeoni',pos(s.units.yeoni),'secret','bell')).ok,false);
 assert.equal(step(s,{...move,target:'luna'}).ok,false);
 const old=expedition('garden',{...prep,secret:undefined});
 assert.equal(secretArt(old,old.units.yeoni),null);
 assert.equal(step(old,move).ok,false);
 assert.deepEqual(replay(record(old)),old);
});

test('네 직군과 영입 동료 8명의 필살기는 고유 명칭이고 거리와 미리보기, 실행, 저장 재생이 일치한다',()=>{
 const names=new Set();
 for(const id of [...pioneers,...extraHeroes]){
  const s=deploy(id),u=s.units[id],skill=secretArt(s,u);
  names.add(skill.name);
  assert.equal(skill.cost,Math.ceil(u.maxHp/4));
  assert.equal(radius(s,u,'secret'),skill.range);
  const p=Object.keys(reachable(s,u).stops).find(q=>art(preview(s,id,q)));
  assert.ok(p,id);
  const pv=preview(s,id,p),range=skillRange(pv.state,pv.state.units[id],'secret');
  assert.ok(range[pos(s.units[art(pv).target])]);
  const {state}=cast(s,id,p);
  assert.deepEqual(replay(record(state)),state);
 }
 assert.equal(names.size,12);
});

test('은하의 포옹은 부상 동료만 회복한다. 산하진명은 전원에게 기존 보호막과 합산한다',()=>{
 const luna=deploy('luna');
 luna.units.neo.hp-=10;luna.units.yeoni.hp--;
 const healing=cast(luna,'luna','H13','left');
 assert.equal(healing.state.units.neo.hp,luna.units.neo.hp+6);
 assert.equal(healing.state.units.yeoni.hp,luna.units.yeoni.maxHp);
 assert.equal(healing.events.filter(e=>e.kind==='heal').length,2);
 const yun=deploy('yun');
 yun.units.neo.shield=3;
 const guard=cast(yun,'yun','H12','left');
 assert.equal(guard.state.units.neo.shield,9);
 assert.equal(guard.state.units.yeoni.shield,6);
 assert.equal(guard.state.units.yun.shield,6);
 assert.equal(guard.events.filter(e=>e.kind==='shield').length,3);
});

test('월하단영에 살아남은 적은 이동하지 않는다. 수풀 속 적은 멀리서 주 대상으로 삼을 수 없다',()=>{
 const s=deploy('neo');
 s.units.left.hp=s.units.left.maxHp=100;
 const {state}=cast(s,'neo','H12','left');
 assert.equal(state.units.left.bound,state.round);
 assert.deepEqual(state.intents.find(i=>i.id==='left').route,[]);
 s.board[pos(s.units.left)]='f';
 const pv=preview(s,'neo','H12');
 assert.equal(art(pv,'left'),undefined);
 assert.ok(!skillRange(pv.state,pv.state.units.neo,'secret')[pos(s.units.left)]);
});

test('52전에서 HP 소모와 공격 결과를 저장했다가 되감으면 사용 전 체력과 횟수가 돌아온다',()=>{
 for(const field of fieldOrder){
  let s=expedition(field,{...prep,team:['neo','yeoni','luna']});
  let tested=false;
  for(let round=0;round<4&&!s.result;round++){
   for(const id of ['yeoni','neo','luna']){
    const u=s.units[id],skill=secretArt(s,u);
    if(u.hp<=skill.cost)continue;
    const p=Object.keys(reachable(s,u).stops).find(q=>units(s).some(v=>canTarget(s,u,v,skill.range,q)));
    if(!p)continue;
    const {state}=cast(s,id,p);
    const restored=replay(JSON.parse(JSON.stringify(record(state))));
    assert.deepEqual(restored,state,field);
    const undo=step(restored,{type:'rewind',revision:state.revision});
    assert.ok(undo.ok,field);
    assert.deepEqual(undo.state.units,s.units,field);
    assert.ok(art(preview(undo.state,id,p)),field);
    tested=true;break;
   }
   if(tested)break;
   s=step(s,{type:'end',revision:s.revision}).state;
  }
  assert.ok(tested,field);
 }
});
