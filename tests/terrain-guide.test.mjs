import test from 'node:test';
import assert from 'node:assert/strict';
import {expedition,preview,command,step} from '../src/rpg/battle.js';
import {dist,reachable,tile,damage} from '../src/rpg/board.js';
import {terrainLesson,terrainEffects,explain,extraRange} from '../src/rpg/terrain-guide.js';

test('이동과 설명은 상태를 바꾸지 않고 회복은 적 차례 뒤 실제 양만 표시한다',()=>{
 const s=expedition('garden'),u=s.units.neo;
 const copy=structuredClone(s);
 assert.match(terrainLesson(s,{id:u.id,stops:reachable(s,u).stops},[]).line,/만피/);
 assert.deepEqual(s,copy);
 u.hp--;s.intents=[];
 const r=step(s,command(s,'neo','C11','wait'));
 assert.deepEqual(terrainEffects(r.state,r.events),[]);
 const t=step(r.state,{type:'end',revision:r.state.revision});
 assert.deepEqual(terrainEffects(t.state,t.events),[['C11','영냥이 HP +1']]);
 assert.equal(t.state.units.neo.hp,u.maxHp);
});
test('고지는 늘어난 한 칸만, 덤불과 수풀은 거리별로 안내한다',()=>{
 const s=expedition('garden'),{neo,yeoni}=s.units;
 assert.equal(extraRange(s,neo,'F10'),undefined);
 const more=Object.keys(extraRange(s,yeoni,'F10'));
 assert.equal(more.length,12);assert.ok(more.every(p=>dist(p,'F10')===3));
 assert.equal(damage(s,neo,yeoni,'E8','E10'),0);
 assert.ok(damage(s,neo,yeoni,'E9','E10')>0);
 assert.equal(damage(s,neo,yeoni,'E9','E11'),damage(s,neo,yeoni,'E10','E11')-2);
 const swamp=expedition('marsh'),pv=preview(swamp,'luna','I12');
 assert.match(explain(swamp,'I12',swamp.units.luna,pv),/칸 비용 3 · 이동 4 · 잔여 0.*피해/);
});
test('돌다리 비용·열쇠·수문·덩굴길은 그 순간의 판정과 행동을 쓴다',()=>{
 const s=expedition('river');
 const stone=Object.keys(s.board).find(p=>tile(s,p)==='b');
 assert.match(explain(s,stone),/지금 3, 다음 턴 1/);
 assert.match(explain({...s,round:2},stone),/지금 1, 다음 턴 3/);
 for(const [id,p,kind] of [['luna','J11','key'],['yeoni','F11','x']]){
  const pv=preview(s,id,p);assert.equal(terrainLesson(s,{id,preview:pv},[]).kind,kind);
  const r=step(s,command(s,id,p,id==='luna'?'wait':'bridge',null,id==='luna'?null:s.bridge));
  assert.match(terrainEffects(r.state,r.events)[0][1],/통행 가능/);
 }
});
