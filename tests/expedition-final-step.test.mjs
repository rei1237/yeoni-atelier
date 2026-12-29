import test from 'node:test';
import assert from 'node:assert/strict';
import {readArts,performArts} from '../src/rpg/oath-patterns.js';
import {marchEffect} from '../src/rpg/oath-view.js';

// 고정 손패의 미리보기와 이동 효과만 대조한다. 전투 명령이나 턴은 진행하지 않는다.
function finish(kind,{artist='bambi',first='neo',last='yeoni',acted=[],rest=null,failed=false,predicted=false,difficulty=2,prep={}}={}){
 const ally=id=>({id,hp:15,maxHp:15,move:4,acted:acted.includes(id)});
 const boss={id:'foe',enemy:true,hp:40,maxHp:40,commander:'rush'};
 const s={round:2,difficulty,prep:{relay:1,leafStep:1,finalStep:1,...prep},
  units:{neo:ally('neo'),[artist]:ally(artist),yeoni:ally('yeoni'),foe:boss},oath:{round:1}};
 const hand=[{id:first,kind:'leaf'},{id:artist,kind:kind==='tide'?'flame':'tide'},{id:last,kind}];
 const pattern={slot:0,kind:failed?'tide':'leaf',rank:predicted?null:'rush'};
 if(predicted)s.oath.echo={order:'012'};
 const before=structuredClone(s);
 const base={hit:10,shield:2,light:1,broken:true,rainbow:kind!=='leaf'};
 const chain=readArts(s,{boss,hand,pattern,rest},hand,base);
 assert.deepEqual(s,before);
 performArts(s,{...chain,target:boss.id},[]);
 const party=[s.units.neo,s.units[artist],s.units.yeoni];
 const movement=party.map(u=>u.move-4);
 assert.deepEqual(party.map(u=>u.extraMove||0),movement);
 return {chain,movement};
}

test('홍련과 달물은 마지막 동료에게만 이동 1칸을 주고 둘째 장의 고유 기술을 유지한다',()=>{
 for(const kind of ['flame','tide']){
  const {chain,movement}=finish(kind);
  assert.equal(chain.finalStep,'yeoni');
  assert.equal(chain.artLight,2);
  assert.deepEqual(movement,[0,0,1]);
  assert.deepEqual(finish(kind,{acted:['neo']}).movement,[0,0,1]);
 }
});

test('첫째와 셋째 동료 순서를 바꾸면 이동 미리보기와 실제 수혜자가 함께 바뀐다',()=>{
 const names={neo:{name:'영냥이'},yeoni:{name:'연이'}};
 const solo=finish('tide');
 assert.match(marchEffect(solo.chain,names),/연이 이동 \+1/);
 const swapped=finish('tide',{first:'yeoni',last:'neo',artist:'moka'});
 assert.equal(swapped.chain.finalStep,'neo');
 assert.match(marchEffect(swapped.chain,names),/영냥이 총 \+2/);
 assert.deepEqual(swapped.movement,[2,1,1]);
});

test('휴식·중복 동료·간파·대응 실패와 이미 행동한 마지막 동료는 개인 이동을 받지 않는다',()=>{
 for(const options of [{rest:'bambi'},{last:'neo'},{predicted:true},{failed:true},{acted:['yeoni']}]){
  const {chain,movement}=finish('tide',options);
  assert.equal(chain.finalStep??null,null);
  assert.deepEqual(movement,[0,0,0]);
 }
});

test('모카의 물길 급행은 미행동 동료에게 적용하며 마지막 동료만 총 2칸을 받는다',()=>{
 for(const kind of ['flame','tide']){
  const options={artist:'moka'};
  assert.deepEqual(finish(kind,options).movement,[1,1,2]);
  assert.deepEqual(finish(kind,{...options,acted:['neo']}).movement,[0,1,2]);
  assert.deepEqual(finish(kind,{...options,acted:['yeoni']}).movement,[1,1,0]);
  assert.deepEqual(finish(kind,{...options,failed:true}).movement,[1,1,1]);
  assert.deepEqual(finish(kind,{...options,rest:'moka'}).movement,[0,0,0]);
 }
});

test('잎새는 미행동 동료 전원에게 적용하고 마지막 동료에게 따로 중복되지 않는다',()=>{
 const {chain,movement}=finish('leaf');
 assert.equal(chain.leafStep,true);
 assert.equal(chain.finalStep??null,null);
 assert.deepEqual(movement,[1,1,1]);
 assert.deepEqual(finish('leaf',{artist:'moka'}).movement,[2,2,2]);
 assert.deepEqual(finish('leaf',{artist:'moka',acted:['yeoni']}).movement,[2,2,0]);
});

test('기존 저장, 낮은 난이도, 모의전은 홍련·달물 마무리 이동이 없다',()=>{
 for(const options of [{prep:{finalStep:undefined}},{prep:{finalStep:true}},{prep:{leafStep:undefined}},
  {prep:{practice:1}},{difficulty:0},{difficulty:1}]){
  const {chain,movement}=finish('flame',options);
  assert.equal(chain.finalStep??null,null);
  assert.deepEqual(movement,[0,0,0]);
 }
 assert.deepEqual(finish('tide',{artist:'moka',prep:{finalStep:undefined}}).movement,[1,1,1]);
});
