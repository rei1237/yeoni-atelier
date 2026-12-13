import test from 'node:test';
import assert from 'node:assert/strict';
import {expedition,step,replay,record,command,preview} from '../src/rpg/battle.js';
import {ids,fields} from '../src/rpg/fields.js';
import {newCareer,progress,loadout,price,benefits} from '../src/rpg/career.js';
import {tile,dist,pos,xy,units} from '../src/rpg/board.js';
import {ultimate} from '../src/rpg/actions.js';
import {trial} from '../tools/expedition.mjs';
const act=(s,c)=>{const r=step(s,{...c,revision:s.revision});assert.ok(r.ok);return r.state};
test('8개 전장과 3개 난이도, 두 자리 좌표, 임의 편성',()=>{
 for(const id of ids)for(const difficulty of [0,1,2]){
  const s=expedition(id,{difficulty,team:['yun','luna','yeoni']});
  assert.equal(Object.keys(s.board).length,fields[id][2]*fields[id][3]);
  for(const u of units(s))assert.deepEqual(xy(pos(u)),{x:u.x,y:u.y});
  assert.deepEqual(replay(record(s)),s);
 }
 assert.equal(dist('F9','H12'),5);
 assert.throws(()=>expedition('garden',{team:['neo','neo','luna']}));
});
test('50턴, 100개 이상 명령, 부대·장비 효과와 되감기 5회 복원',()=>{
 const p=newCareer();p.points.fill(1000);p.gear.neo=[10,10,10];
 let s=expedition('garden',{...loadout(p,'2026-12-13')});
 assert.equal(s.units.neo.maxHp,30);assert.equal(s.units.neo.atk,13);
 // 턴 제한만 분리 검증하기 위한 내구성 픽스처. 실제 수치의 승리는 아래 8개 시나리오가 검증한다.
 s=expedition('garden',{...loadout(p,'2026-12-13'),boost:[500,25,2,2,5]});
 for(let i=0;i<51;i++){
  for(const id of ['neo','yeoni','luna']){
   const u=s.units[id];s=act(s,command(s,id,pos(u),'wait'));
  }
 }
 assert.equal(s.result,null);assert.equal(s.round,52);
 for(let i=0;i<5;i++)s=act(s,{type:'rewind'});
 assert.equal(step(s,{type:'rewind',revision:s.revision}).ok,false);
 assert.deepEqual(replay(record(s)),s);
});
test('열쇠는 수문만 열고 덩굴길은 선택적이다',()=>{
 let s=expedition('river');
 const p=preview(s,'luna',s.key);assert.ok(p);assert.equal(s.boardChanges.gate,false);
 s=act(s,command(s,'luna',s.key,'wait'));assert.equal(tile(s,s.gate),'b');assert.equal(s.result,null);
 s=act(s,command(s,'yeoni','F11','bridge',null,s.bridge));
 assert.equal(tile(s,s.bridge),'v');assert.equal(s.result,null);assert.deepEqual(replay(record(s)),s);
});
test('첫 수확과 공연·사냥은 누적 실적이며 연습과 중복 정산은 제외한다',()=>{
 const cafe={meta:{devData:true},stats:{shiftsCompleted:2},farm:{harvests:3},hunter:{kills:100},ledger:{rewards:{'performance:1':{},'tactics:1':{won:true,practice:true},'stage:neo:1':{}}}};
 const p=progress(newCareer(),{type:'sync',cafe});
 assert.deepEqual(p.points,[2,3,100,0,1]);
 const cmd={type:'forge',id:'yun',slot:0,level:0};
 const q=progress(p,cmd);assert.equal(q.spent,price(0));assert.equal(progress(q,cmd),q);
 assert.deepEqual(progress(q,{type:'sync',cafe}),q);
 const r=progress(q,{type:'bless',choice:1,day:'2026-12-13'});
 assert.equal(progress(r,{type:'bless',choice:2,day:'2026-12-13'}),r);
 assert.deepEqual(benefits([1000,1000,1000,1000,1000]),[5,25,2,2,5]);
 assert.equal(ultimate(expedition('garden').units.luna,'heal'),'월광의 가호');
});
for(const id of ids)test(id+' 필살·열쇠·덩굴 없이 적 전멸',()=>{
 const s=trial(id,613,true);
 assert.equal(s.result,'win');assert.equal(s.boardChanges.gate,false);
 assert.equal(s.boardChanges.bridge,false);assert.equal(units(s).some(u=>u.enemy),false);
});

test('전멸 후에도 마지막 적 차례를 되감고 그대로 재현할 수 있다',()=>{
 let s=expedition('garden'),before;
 for(let i=0;!s.result&&i<100;i++){
  before=s;s=act(s,{type:'end'});
 }
 assert.equal(s.result,'wiped');
 s=act(s,{type:'rewind'});assert.equal(s.result,null);
 assert.deepEqual(s.units,before.units);assert.equal(s.rewinds,1);
 assert.deepEqual(replay(record(s)),s);
});
test('전장 간 활동과 첫 승리 보너스를 구분하고 부대 외 동료의 기록을 유지한다',()=>{
 const a=trial('garden'),b=expedition('hunt',{},613,a.profile);
 assert.ok(a.profile.neo.rewardIds.includes('dev-lab/EXP/garden/first/neo'));
 assert.deepEqual(b.profile.yeoni,a.profile.yeoni);assert.equal(b.units.neo.level,a.units.neo.level);
 assert.equal(b.units.neo.xp,a.units.neo.xp);assert.equal(b.units.yun.level,1);
});
test('인연 대화 다섯 단계와 지명 실적의 합은 5를 넘지 않고 미개방 인연에 적용되지 않는다',()=>{
 let p=newCareer();p.visits=16;
 for(let i=0;i<5;i++)p=progress(p,{type:'bond',pair:'neo.yeoni',level:i});
 assert.deepEqual(loadout(p,'2026-12-13').bonds,{'neo.yeoni':5});
 assert.equal(progress(p,{type:'bond',pair:'neo.yeoni',level:5}),p);
});

test('공격 예측은 행동 전 상태를 보존하고 일반 결과 피해와 일치한다',async()=>{
 const {project}=await import('../src/rpg/battle.js');
 const s=expedition('garden'),before=structuredClone(s);
 const pv=preview(s,'neo','D10'),a=pv.actions.find(v=>v.action==='attack');
 const projection=project(pv,'neo',a);
 const result=step(s,command(s,'neo','D10','attack',a.target),()=>9999);
 assert.equal(projection.units[a.target].hp,result.state.units[a.target].hp);
 assert.deepEqual(projection.intents,result.state.intents);
 assert.deepEqual(before,s);
});
test('개발 원정의 동작 시트는 일반 카페 초기 로딩 대상에서 제외한다',async()=>{
 const {ASSETS,BOOT_ASSETS}=await import('../src/render/assets.js');
 for(const id of ['neo','luna','yun','yeoni']){
  assert.deepEqual(ASSETS.expedition[id].dimensions,[640,800]);
  assert.equal(BOOT_ASSETS.includes('expedition/'+id),false);
 }
});
