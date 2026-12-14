import test from 'node:test';
import assert from 'node:assert/strict';
import {expedition,step,record,replay,preview} from '../src/rpg/battle.js';
import {nextWaves,checkIncidents,outcome,onSite,onFall} from '../src/rpg/operation.js';
import {xy,pos,dist,reachable} from '../src/rpg/board.js';
import {fieldOrder} from '../src/rpg/episodes.js';
const run=id=>expedition(id,{raid:1,operation:1});
const end=s=>step(s,{type:'end',revision:s.revision});
test('새 의뢰 52건의 목표와 기존 저장 규칙 분리',()=>{
 assert.equal(expedition('garden',{raid:1}).operation,undefined);
 for(const id of fieldOrder){
  const s=run(id),o=s.operation;
  assert.ok(s.board[o.site]&&o.exit);
  assert.equal(o.waves.length,o.kind==='boss'?2:1);
  if(o.kind!=='boss')assert.ok(o.thing);
  assert.deepEqual(replay(record(s)),s);
 }
});
test('예고 후 증원, 되돌리기와 명령 재생',()=>{
 const a=end(run('garden')),b=end(a.state);
 assert.ok(a.events.some(e=>e.incident==='signal'));
 assert.ok(b.state.units.relief3);
 assert.ok(b.events.some(e=>e.kind==='arrival'));
 assert.ok(!b.events.some(e=>e.kind==='hit'&&e.id==='relief3'));
 assert.deepEqual(replay(record(b.state)),b.state);
 const back=step(b.state,{type:'rewind',revision:b.state.revision}).state;
 assert.deepEqual(back.operation,a.state.operation);
 assert.equal(back.units.relief3,undefined);
});
test('발자국에 다가가기 전에 정찰을 선택할 수 있다',()=>{
 const s=run('road02'),o=s.operation,u=s.units.neo;
 const stop=Object.values(reachable(s,u).stops).find(x=>dist(x.p,o.hide)<=3);
 const a=preview(s,u.id,stop.p).actions.find(x=>x.action==='scout');
 const c={type:'turn',id:u.id,path:stop.path,revision:0};
 const r=step(s,{...c,action:a.action,to:a.to});
 assert.equal(r.state.operation.trap,'cleared');
 assert.ok(r.state.units.neo.guard);
 assert.deepEqual(replay(record(r.state)),r.state);
 Object.assign(u,xy(o.hide));checkIncidents(s,[]);
 assert.ok(s.units.lurker&&!s.intents.some(i=>i.id==='lurker'));
});
test('신호 차단, 입구 봉쇄, 점령 실패, 수송 인계',()=>{
 const s=run('garden'),o=s.operation,w=o.waves[0];
 checkIncidents(s,[{kind:'action',action:'cut',target:w.source}]);
 assert.equal(w.status,'stopped');
 w.status='waiting';s.round=3;
 w.cells.forEach((p,i)=>Object.assign(Object.values(s.units)[i],xy(p)));
 nextWaves(s,[]);assert.equal(w.status,'blocked');
 Object.assign(s.units.left,xy(o.site));
 assert.equal(outcome(s,[],true),null);assert.equal(outcome(s,[],true),'breach');
 const t=run('road03'),u=t.units.neo;
 Object.assign(u,xy(t.operation.site));onSite(t,u,[]);assert.equal(t.operation.carrier,u.id);
 onFall(t,u,[]);assert.equal(t.operation.carrier,null);assert.equal(t.operation.site,pos(u));
 onSite(t,u,[]);Object.assign(u,xy(t.operation.exit));onSite(t,u,[]);
 assert.equal(outcome(t,[]),'win');
});
test('무대응으로 4턴을 넘겨 사례금을 받지 못한다',()=>{
 for(const id of fieldOrder){let s=run(id);if(s.operation.kind!=='defend')continue;
  while(!s.result)s=end(s).state;
  assert.notEqual(s.result,'win');
 }
});
