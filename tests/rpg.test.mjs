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
