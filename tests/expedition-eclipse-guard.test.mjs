import test from 'node:test';
import assert from 'node:assert/strict';
import {actions,perform} from '../src/rpg/actions.js';
import {xy} from '../src/rpg/board.js';
import {buildField} from '../src/rpg/fields.js';
import {initGrowth} from '../src/rpg/growth.js';
import {openOath,playOath,readChain} from '../src/rpg/oath.js';
import {starterDeck} from '../src/rpg/oath-deck.js';
import {eclipseGuard,phaseInfo} from '../src/rpg/oath-phases.js';
import {objectiveTip,prepareOperation} from '../src/rpg/operation.js';
import {attackStyle} from '../src/rpg/raiders.js';

// 같은 위치와 기본 피해 9를 기준으로 두 보호 효과를 따로 확인한다.
function scene(hp=110,options={}){
 const prep={operation:1,front:1,difficulty:2,raid:1,growth:1,secret:1,deck:starterDeck(),oath:2,court:1,eclipseGuard:1,...options};
 const field='eclipse',seed=613;
 const s={...buildField(field,prep),field,prep,seed,rng:{seed,count:0},phase:'player',round:1,clear:true,
  objective:{holder:null},intents:[],boardChanges:{bridge:false,gate:false}};
 initGrowth(s);
 prepareOperation(s);
 openOath(s);
 const {yeoni,neo,luna,eclipse,hand}=s.units;
 s.units={yeoni,neo,luna,eclipse,hand};
 Object.assign(yeoni,xy('E8'),{level:5,atk:9});
 Object.assign(eclipse,xy('E7'),{maxHp:180,hp,def:0});
 Object.assign(hand,xy('F7'),{maxHp:60,hp:60,def:0});
 for(const p of ['E7','F7','E8'])s.board[p]='.';
 return s;
}
function attack(s,action='attack',target='eclipse'){
 return actions(s,s.units.yeoni).find(a=>a.action===action&&a.target===target);
}
function unward(s){
 Object.assign(s.oath,{broken:s.round,brokenPhase:phaseInfo(s,s.units.eclipse).number});
}

test('방패대장 호위는 새 고난도 흑월 2·3단계에만 적용하며 기존 편성과 모의전을 보존한다',()=>{
 for(const front of [0,1]){
  for(const hp of [180,121,120,61,60,1,0]){
   assert.equal(eclipseGuard(scene(hp,{front})),hp>=1&&hp<=120);
  }
 }
 for(const options of [{eclipseGuard:undefined},{eclipseGuard:true},{difficulty:0},{difficulty:1},
  {practice:1},{court:0},{oath:1},{deck:null},{deck:{version:2}}]){
  assert.equal(eclipseGuard(scene(110,options)),false);
 }
 const s=scene();
 s.field='hunt';
 assert.equal(eclipseGuard(s),false);
});

test('방패대장을 먼저 쓰러뜨려도 호위가 생기지 않고, 1단계 서약이나 대응 실패는 호위를 없애지 않는다',()=>{
 const early=scene(121);
 early.units.hand.hp=0;
 early.units.eclipse.hp=120;
 assert.equal(eclipseGuard(early),false);
 const first=scene(121);
 // 고정 손패의 달물·홍련·달물은 방패벽 대응, 달물·홍련·잎새는 그믐 분광 대응이다.
 const mirror=[0,2,1],rainbow=[0,2,4];
 assert.equal(readChain(first,mirror,'hand').countered,true);
 assert.ok(playOath(first,mirror,[],'hand'));
 first.units.eclipse.hp=120;
 assert.equal(eclipseGuard(first),true);
 const miss=scene();
 assert.equal(readChain(miss,rainbow,'hand').countered,false);
 assert.ok(playOath(miss,rainbow,[],'hand'));
 assert.equal(eclipseGuard(miss),true);
 miss.units.hand.hp=0;
 assert.equal(eclipseGuard(miss),false);
});

test('2단계 이후 방패대장에게 대응하면 다음 턴과 다음 단계에도 호위가 없고 흑월 결계는 남는다',()=>{
 for(const [hp,guardHp,picks] of [[110,60,[0,2,1]],[50,28,[2,0,1]]]){
  const s=scene(hp);
  s.units.hand.hp=guardHp;
  const events=[];
  assert.equal(eclipseGuard(s),true);
  assert.match(objectiveTip(s),/방패대장/);
  assert.ok(playOath(s,picks,events,'hand'));
  assert.ok(s.units.hand.hp>0);
  assert.equal(eclipseGuard(s),false);
  assert.doesNotMatch(objectiveTip(s),/방패대장/);
  assert.ok(events.some(e=>e.kind==='incident'&&e.text.includes('호위 해제')));
  assert.equal(phaseInfo(s,s.units.eclipse).locked,true);
  assert.equal(attack(s).chance.amount[0],5);
  s.round++;
  s.units.eclipse.hp=50;
  assert.equal(eclipseGuard(s),false);
 }
});

test('호위가 끝나기 전에도 반감한 공격이 단계 경계에 닿고 마지막 봉인은 건너뛰지 않는다',()=>{
 const s=scene(63);
 unward(s);
 assert.deepEqual(attack(s).chance.amount,[3,3]);
 assert.deepEqual(attack(s,'secret').chance.amount,[3,3]);
 s.units.eclipse.hp=2;
 unward(s);
 assert.deepEqual(attack(s).chance.amount,[1,1]);
 s.operation.unsealed=true;
 assert.deepEqual(attack(s).chance.amount,[2,2]);
});

test('흑월 서약의 피해량은 보존하고 흑월에게 대응해도 방패대장의 호위는 유지한다',()=>{
 const s=scene(),old=scene(110,{eclipseGuard:undefined});
 const picks=[0,2,4],chain=readChain(s,picks,'eclipse');
 assert.equal(chain.countered,true);
 assert.ok(chain.amount>0);
 assert.equal(chain.amount,readChain(old,picks,'eclipse').amount);
 assert.equal(attack(s).chance.amount[0],3);
 assert.ok(playOath(s,picks,[],'eclipse'));
 assert.equal(s.units.eclipse.hp,110-chain.amount);
 assert.equal(phaseInfo(s,s.units.eclipse).locked,false);
 assert.equal(eclipseGuard(s),true);
 assert.equal(attack(s).chance.amount[0],5);
});

test('일반 공격, 회심, 기술, 강타와 조준의 가감 후 흑월 피해만 절반 올림한다',()=>{
 const s=scene();
 unward(s);
 const base=attack(s);
 assert.deepEqual(base.chance.amount,[5,9]);
 assert.deepEqual(attack(s,'yeoni2').chance.amount,[6,11]);
 assert.equal(attackStyle(base,s.units.eclipse,'smash').chance.amount[0],6);
 assert.equal(attackStyle(base,s.units.eclipse,'aim').chance.amount[0],4);
 assert.deepEqual(attack(s,'attack','hand').chance.amount,[9,18]);
});

test('필살기와 범위 기술은 주 대상과 주변 피해를 따로 계산하고 흑월에게만 호위를 적용한다',()=>{
 for(const target of ['eclipse','hand'])for(const action of ['secret','yeoni5']){
  const s=scene(),{yeoni,eclipse,hand}=s.units;
  unward(s);
  const a=attack(s,action,target),direct=target==='eclipse';
  const expected=action==='secret'?(direct?[9,9]:[5,18]):(direct?[5,4]:[2,9]);
  assert.equal(a.chance.amount[0],expected[direct?0:1]);
  perform(s,yeoni,a,[],null,()=>9999);
  assert.deepEqual([110-eclipse.hp,60-hand.hp],expected,action+' → '+target);
 }
});
