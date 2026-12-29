import test from 'node:test';
import assert from 'node:assert/strict';
import {canQuickCast,pickOrder,marchEffect,orderCue} from '../src/rpg/oath-view.js';
import {oathArt,readArts} from '../src/rpg/oath-patterns.js';
import {deckBook} from '../src/rpg/oath-deck.js';
import {oathAlbum} from '../src/rpg/oath-book.js';

test('예고의 순서와 문양은 손패 번호와 무관하게 1·2·3번째 칸을 가리킨다',()=>{
 for(const slot of [0,1,2]){
  const goal=orderCue({slot,kind:'flame'},{});
  assert.equal(goal.slot,slot);
  assert.equal(goal.position,(slot+1)+'번째 칸');
  assert.match(goal.label,/moon-jewel flame.*홍련/);
  assert.equal(goal.matches({kind:'flame',id:'neo'}),true);
  assert.equal(goal.matches({kind:'leaf',id:'neo'}),false);
 }
});
test('낙인은 동료로 표시하고 문양 조합을 요구하는 표적으로 바꾸면 지정 칸을 지운다',()=>{
 const goal=orderCue({slot:1,id:'luna_sis'},{luna_sis:{name:'루나 언니'}});
 assert.equal(goal.label,'루나 언니');
 assert.equal(goal.matches({kind:'flame',id:'luna_sis'}),true);
 assert.equal(goal.matches({kind:'flame',id:'luna'}),false);
 for(const pattern of [null,{mirror:false},{mirror:true},{twin:0},{twin:1},{pair:true}]){
  assert.equal(orderCue(pattern,{}),null);
 }
});

// 전투를 진행하지 않고 손패와 배치만으로 미리보기의 경계값을 확인한다.
function preview(id,{matched=true,rest=null,difficulty=2,prep={relay:1},leafLast=false,repeat=false,predicted=false}={}){
 const ally=(id,x)=>({id,x,y:5,hp:10,maxHp:12});
 const enemy=(id,x)=>({...ally(id,x),enemy:true,y:2});
 const boss={...enemy('foe',3),commander:'rush'};
 const s={round:3,difficulty,prep,oath:{round:2},units:{
  [id]:ally(id,0),neo:ally('neo',1),yeoni:ally('yeoni',2),foe:boss,
  near:enemy('near',2),edge:enemy('edge',6),far:enemy('far',7),
  down:{...enemy('down',4),hp:0},other:{...enemy('other',1),role:'boss'}
 }};
 const hand=[{id:'neo',kind:'flame'},{id,kind:leafLast?'tide':'leaf'},{id:repeat?'neo':'yeoni',kind:leafLast?'leaf':'tide'}];
 const pattern={slot:0,kind:matched?'flame':'leaf',rank:predicted?null:'rush'};
 if(predicted)s.oath.echo={order:'012'};
 const base={hit:9,shield:2,light:4,broken:true,rainbow:true};
 const before=structuredClone(s);
 const chain=readArts(s,{boss,hand,pattern,rest,distant:true},hand,base);
 assert.deepEqual(s,before);
 return chain;
}
test('잎새 발걸음 도입 전 원정은 당시의 모카 이동 규칙을 유지한다',()=>{
 assert.equal(preview('moka').march,2);
 assert.equal(preview('moka',{matched:false}).march,1);
 assert.equal(preview('moka',{matched:false,difficulty:1}).march,2);
 assert.equal(preview('moka',{matched:false,prep:{}}).march,2);
 assert.equal(preview('moka',{matched:false,prep:{relay:1,practice:1}}).march,2);
 assert.match(oathArt({prep:{relay:1},difficulty:2},'moka').text,/실패 시 \+1/);
});
const leaf={prep:{relay:1,leafStep:1},leafLast:true};
test('세 동료의 잎새 마무리는 모카 없이도 예고 대응 시 기존 기술과 이동 +1을 함께 준다',()=>{
 const chain=preview('bambi',leaf);
 assert.equal(chain.leafStep,true);
 assert.equal(chain.artLight,2);
 assert.equal(chain.march,1);
 assert.equal(marchEffect(chain),'잎새 발걸음 · 미행동 동료 이동 +1');
 for(const change of [{matched:false},{predicted:true},{repeat:true},{leafLast:false},{rest:'bambi'}]){
  const blocked=preview('bambi',{...leaf,...change});
  assert.equal(blocked.march,0);
  assert.equal(marchEffect(blocked),'');
 }
});
test('모카는 기본 +1에 잎새 발걸음 한 번만 더하며 기술 휴식 중에는 둘 다 비활성이다',()=>{
 const full=preview('moka',leaf);
 assert.equal(full.march,2);
 assert.equal(marchEffect(full),'잎새 발걸음 · 미행동 동료 이동 총 +2');
 assert.match(oathArt({prep:leaf.prep,difficulty:2},'moka').text,/이동 \+1 · 잎새 발걸음.*총 \+2/);
 for(const change of [{matched:false},{predicted:true},{repeat:true},{leafLast:false}]){
  const basic=preview('moka',{...leaf,...change});
  assert.equal(basic.march,1);
  assert.equal(marchEffect(basic),'미행동 동료 이동 +1');
 }
 assert.equal(preview('moka',{...leaf,rest:'moka'}).march,0);
});
test('이전 고난도 기록, 일반 난이도, 모의전은 잎새 마무리로 이동력이 추가되지 않는다',()=>{
 for(const change of [{prep:{relay:1}},{prep:{leafStep:1}},{difficulty:1},{difficulty:0},{prep:{...leaf.prep,practice:1}}]){
  assert.equal(preview('bambi',{...leaf,...change}).march,0);
  const old=preview('moka',{...leaf,...change});
  assert.equal(old.march,2);
  assert.equal(marchEffect(old),'미행동 동료 이동 +2');
 }
});
test('무성의 봉쇄는 표적 기준으로 3칸, 대응 실패 시 1칸 안의 살아 있는 호위병에만 적용된다',()=>{
 assert.deepEqual(preview('museong').boundTargets,['near','edge']);
 assert.deepEqual(preview('museong',{matched:false}).boundTargets,['near']);
 assert.deepEqual(preview('museong',{prep:{}}).boundTargets,['near','edge','far']);
 assert.deepEqual(preview('museong',{difficulty:0}).boundTargets,['near','edge','far']);
 assert.deepEqual(preview('museong',{rest:'museong'}).boundTargets,[]);
});
test('보조 기술이 실제로 주는 회복, 달빛, 거리 보정을 구분한다',()=>{
 assert.deepEqual(preview('luna_sis').heals.map(h=>h.amount),[2,2,2]);
 assert.equal(preview('bambi').artLight,2);
 assert.equal(preview('bambi').burst,true);
 assert.equal(preview('lune').reach,true);
 assert.equal(preview('lune',{rest:'lune'}).reach,false);
 assert.equal(preview('solv').artHit,0);
});
test('교체 비교가 순서를 보존하고 손패 교체·순서 맞바꾸기·취소를 구분한다',()=>{
 const picks=Object.freeze([2,1,4]);
 assert.deepEqual(pickOrder(picks,3,1),[2,3,4]);
 assert.deepEqual(pickOrder(picks,4,0),[4,1,2]);
 assert.deepEqual(pickOrder(picks,1,1),picks);
 assert.deepEqual(pickOrder(picks,1),[2,4]);
 assert.deepEqual(pickOrder([2,4],1),[2,4,1]);
});
test('보호 반올림 때문에 부대장전에서 강화 수치가 늘지 않는 단계도 공개한다',()=>{
 const book=deckBook({wins:{garden:1}});
 assert.match(oathAlbum(book,'porch'),/기본 \+0 \/ 윤달 근접 기술 \+1/);
 assert.match(oathAlbum(book,'bellcup'),/기본 \+1 \/ 윤달 근접 기술 \+0/);
 assert.doesNotMatch(oathAlbum(book,'wick'),/부대장전 보호 증가량/);
});
test('즉시 발동은 표적 변경·간파·반격·대응 실패·기술 휴식 때 확인을 기다린다',()=>{
 const ready=preview('moka');
 assert.equal(canQuickCast(ready),true);
 assert.equal(canQuickCast(ready,true),false);
 assert.equal(canQuickCast({...ready,predicted:true}),false);
 assert.equal(canQuickCast({...ready,recoil:{amount:8}}),false);
 assert.equal(canQuickCast(preview('moka',{matched:false})),false);
 assert.equal(canQuickCast(preview('moka',{rest:'moka'})),false);
 assert.equal(canQuickCast(null),false);
});
