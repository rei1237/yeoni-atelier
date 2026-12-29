import test from 'node:test';
import assert from 'node:assert/strict';
import {coord,cost,reachable,tile,xy} from '../src/rpg/board.js';
import {fieldOrder} from '../src/rpg/episodes.js';
import {buildField} from '../src/rpg/fields.js';
import {marker} from '../src/rpg/field-guide.js';
import {openOath} from '../src/rpg/oath.js';
import {blockade,checkIncidents,objectiveTip,prepareOperation} from '../src/rpg/operation.js';

// 저장된 편성별 지형과 봉쇄 판정만 확인한다. 전투 명령이나 턴은 진행하지 않는다.
function layout(n=49,options={}){
 const field=fieldOrder[n-1];
 const prep={operation:1,front:1,difficulty:2,raid:1,traits:1,deck:{version:1},oath:2,court:1,
  passage:1,closeGuard:1,pairedSeal:1,oathBridge:1,...options};
 const s={...buildField(field,prep),field,prep,round:1,clear:true,boardChanges:{bridge:false,gate:false}};
 prepareOperation(s);
 openOath(s);
 return s;
}

test('49전 신규 확장 고난도에서만 서쪽 네 칸에 서약 다리를 예약하고 기존 샛다리와 증원은 보존한다',()=>{
 const s=layout(),old=layout(49,{oathBridge:undefined});
 assert.equal(s.operation.oathBridge,coord(s.width/2-1-4,s.height/2-1));
 assert.equal(s.operation.oathBridge,'H13');
 assert.equal(s.operation.bypass,'F13');
 assert.equal(tile(s,'F13'),'b');
 assert.equal(tile(s,'I13'),'b');
 assert.equal(tile(s,'H13'),'~');
 assert.equal(cost(s,'H13'),Infinity);
 assert.equal(marker(s,'H13')[0],'다리 예정');
 assert.match(objectiveTip(s),/봉쇄를 풀면 H13/);
 assert.equal(s.limit,7);
 assert.deepEqual(s.operation.waves.map(w=>w.round),[4,5]);
 assert.deepEqual(s.operation.waves,old.operation.waves);
 for(const n of [13,16,22,40,43,46,50])assert.equal(layout(n).operation.oathBridge,undefined,n);
 for(const options of [{front:0},{difficulty:1},{practice:1},{pairedSeal:undefined},{oathBridge:true}]){
  assert.equal(layout(49,options).operation.oathBridge,undefined);
 }
});

test('두 지휘관 모두에게 대응하면 H13만 열리고 같은 표적에 대한 중복 대응으로는 열리지 않는다',()=>{
 const s=layout(),[a,b]=s.oath.targets;
 const unit={...s.units.neo,...xy('H12'),move:2};
 const path=()=>reachable(s,unit).stops.H14;
 assert.equal(path(),undefined);
 s.operation.answers[a]=2;
 checkIncidents(s,[]);
 assert.equal(blockade(s),'closed');
 assert.equal(cost(s,'H13'),Infinity);
 s.operation.answers[a]=s.operation.answers[b]=1;
 const opened=[];
 checkIncidents(s,opened);
 assert.equal(blockade(s),'open');
 assert.equal(opened.filter(e=>e.oathBridge==='H13').length,1);
 assert.equal(marker(s,'H13'),undefined);
 assert.match(objectiveTip(s),/H13 덩굴다리/);
 assert.equal(s.boardChanges.oathBridge,'H13');
 assert.equal(tile(s,'H13'),'v');
 assert.equal(s.board.H13,'~');
 assert.equal(cost(s,'H13'),1);
 assert.equal(cost(s,'G13'),Infinity);
 assert.equal(cost(s,'I13'),1);
 assert.deepEqual(path().path,['H13','H14']);
 const later=[];
 checkIncidents(s,later);
 assert.equal(later.length,0);
 assert.equal(cost(s,'H13'),1);
});

test('어느 지휘관을 격파해도 다리가 열리며 이전 저장은 봉쇄가 풀려도 강을 그대로 둔다',()=>{
 for(const index of [0,1]){
  const s=layout();
  s.units[s.oath.targets[index]].hp=0;
  checkIncidents(s,[]);
  assert.equal(blockade(s),'open');
  assert.equal(cost(s,'H13'),1);
 }
 const old=layout(49,{oathBridge:undefined});
 for(const id of old.oath.targets)old.operation.answers[id]=1;
 checkIncidents(old,[]);
 assert.equal(blockade(old),'open');
 assert.equal(old.operation.oathBridge,undefined);
 assert.equal(old.boardChanges.oathBridge,undefined);
 assert.equal(cost(old,'H13'),Infinity);
});
