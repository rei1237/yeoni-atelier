// 개발 저장 전용. 일반 저장에 접근하지 않고 같은 카페의 세 장면을 파일로 내보낸다.
import {mkdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {createHostDemo} from '../../src/game/host-demo.js';
import {dispatch,tick} from '../../src/game/engine.js';
import {AREAS} from '../../src/data/layout.js';
import {spawnCustomer} from '../../src/game/cafe.js';
import {validateLayout} from '../../src/game/space.js';
import {serialize} from '../../src/core/save.js';
import {GUIDES} from '../../src/ui/tutorials.js';
import {placePurchasedSeat} from '../../tests/seat-helpers.mjs';

const dir=process.argv[2];if(!dir)throw Error('출력 폴더를 지정해 주세요');
const s=createHostDemo(),run=(t,details={})=>{const r=dispatch(s,{type:t,...details});assert.ok(r.ok,r.reason);return r;};
Object.assign(s,{day:12,gold:1e9,repaidTotal:100, tutorials:Object.fromEntries(Object.keys(GUIDES).map(k=>[k,true]))});s.meta.devData=true;
s.interior.areas=AREAS.filter(a=>!a.branchMin).map(a=>a.id);
for(let i=0;i<19;i++)placePurchasedSeat(s,run('expand.table').tableNo);
assert.ok(validateLayout(s.interior.furniture,s.interior.areas).ok);
run('grounds.begin');for(const [id,x,y] of [['barrier',1,5],['bell',4,5],['lantern',8,4]]){run('grounds.buy',{id});run('grounds.move',{id,x,y});}run('grounds.apply');
run('shift.start');s.shift.scriptIndex=99;s.shift.nextSpawnAt=Number.MAX_SAFE_INTEGER;
// 최초 2분 직전까지 엔진으로 진행하고, 손님을 같은 출입 경로로 들인다.
tick(s,106000);for(let i=0;i<22;i++)assert.ok(spawnCustomer(s,{kind:'regular'}));tick(s,12000);
tick(s,2100);s.fever.gauge=100;
await mkdir(dir,{recursive:true});
for(const mode of ['cafe','stage','defense']){
 const state=structuredClone(s);
 if(mode==='stage'){const r=dispatch(state,{type:'stage.perform'});assert.ok(r.ok,r.reason);}
 // 모든 장면의 손님·시계는 같고 시트와 공연만 다르다.
 state.shift.nextSpawnAt=Number.MAX_SAFE_INTEGER; // 측정 중 무작위 추가 입장만 고정
 await writeFile(join(dir,mode+'.json'),serialize(state));
 console.log(mode, state.shift.elapsedMs,state.tables.length,state.interior.furniture.filter(f=>f.x!=null).length,Object.keys(state.customers).length,Object.keys(state.staff).length,!!state.shift.defense, state.stage?.performers?.length||0);
}
