import test from 'node:test';
import assert from 'node:assert/strict';
import {actions} from '../src/rpg/actions.js';
import {actors,xy,pos} from '../src/rpg/board.js';
import {jobOf,mobileLevel} from '../src/rpg/crew.js';
import {activity,combatLevel,fieldLevel,strengthen,trainMobile} from '../src/rpg/growth.js';
import {canRelay,relayCarrier,onSite,onFall,outcome} from '../src/rpg/operation.js';

// 명령·자동 진행 없이, 전장 규칙을 고정된 인접 칸과 소수의 인물로 확인한다.
function ally(id,p){
 const [name,,,maxHp,atk,def,move,range,skill,speed,luck]=actors[jobOf(id)];
 return {id,name,...xy(p),hp:maxHp,maxHp,atk,def,move,range,skill,speed,luck,level:1,xp:0,statGains:[0,0,0,0,0,0],
  learnedPassives:[],activity:0,roundXP:{},acted:false,miss:0,rest:0,aura:0};
}
function scene(kind='cargo'){
 const units={yeoni:ally('yeoni','C8'),luna:ally('luna','D8'),neo:ally('neo','E8'),
  foe:{id:'foe',enemy:true,hp:12,maxHp:12,def:2,speed:1,luck:1,aura:0,...xy('D7')}};
 return {field:'road03',round:2,units,ledger:{},objective:{holder:null,trail:[]},prep:{relay:1,growth:1,pace:1},
  board:{C8:'.',D8:'.',E8:'.',D7:'.'},boardChanges:{},clear:true,
  operation:{kind,n:3,carrier:'yeoni',thing:kind==='cargo'?'밀가루':'배달부',site:'C8',exit:'E8',waves:[]}};
}
test('인계는 인접한 미행동 동료에게 턴당 한 번만 가능하고 구형 열쇠 귀환과 분리된다',()=>{
 for(const kind of ['rescue','cargo']){
  const s=scene(kind),{yeoni,luna,neo,foe}=s.units;
  const targets=()=>actions(s,yeoni).filter(a=>a.action==='pass').map(a=>a.target);
  assert.deepEqual(targets(),['luna']);
  assert.equal(canRelay(s,yeoni,neo),false);
  assert.equal(canRelay(s,luna,foe),false);
  luna.acted=true;assert.deepEqual(targets(),[]);
  luna.acted=false;luna.hp=0;assert.deepEqual(targets(),[]);
  luna.hp=luna.maxHp;
  relayCarrier(s,yeoni,luna,[]);
  assert.equal(s.operation.carrier,'luna');
  assert.equal(luna.acted,false);
  assert.equal(pos(luna),'D8');
  assert.deepEqual(s.objective,{holder:null,trail:[]});
  assert.equal(outcome(s,[]),null);
  assert.equal(canRelay(s,luna,neo),false);
  s.round++;
  assert.equal(canRelay(s,luna,neo),true);
  relayCarrier(s,luna,neo,[]);
  assert.equal(s.operation.safe,true);
  assert.equal(outcome(s,[]),'win');
 }
});

test('봉쇄 중 귀환 칸의 인계·이탈·낙하는 귀환 판정을 남기지 않는다',()=>{
 const s=scene('rescue'),{yeoni,luna}=s.units,o=s.operation;
 Object.assign(o,{exit:'D8',blockade:true,answers:{foe:1}});
 s.oath={targets:['foe']};
 relayCarrier(s,yeoni,luna,[]);
 assert.equal(o.safe,true);assert.equal(outcome(s,[]),null);
 o.answers.foe=2;assert.equal(outcome(s,[]),'win');
 o.answers.foe=1;
 Object.assign(luna,xy('D9'));onSite(s,luna,[]);
 assert.equal(o.safe,false);
 o.answers.foe=2;assert.equal(outcome(s,[]),null);
 Object.assign(luna,xy('D8'));onSite(s,luna,[]);
 luna.hp=0;onFall(s,luna,[]);
 assert.equal(o.safe,false);assert.equal(o.carrier,null);assert.equal(o.site,'D8');
 assert.equal(outcome(s,[]),null);
});

test('운반 보너스는 한 동료마다 한 번이고 기존 저장의 전달·경험치 규칙을 바꾸지 않는다',()=>{
 const s=scene(),{yeoni,luna}=s.units;
 const old=structuredClone(s);delete old.prep.relay;
 activity(s,yeoni,0,false,[]);relayCarrier(s,yeoni,luna,[]);activity(s,luna,0,false,[]);
 assert.deepEqual([yeoni.xp,luna.xp],[18,18]);
 s.round++;activity(s,luna,0,false,[]);assert.equal(luna.xp,18);
 assert.equal(canRelay(old,old.units.yeoni,old.units.luna),false);
 activity(old,old.units.yeoni,0,false,[]);assert.equal(old.units.yeoni.xp,0);
 old.objective.holder='yeoni';
 assert.ok(actions(old,old.units.yeoni).some(a=>a.action==='pass'&&a.target==='luna'));
});

test('합동 훈련은 직군 성장과 기술·회복에만 임시 적용하고 개인 레벨·저장 성장량은 보존한다',()=>{
 const s=scene();
 s.operation.n=44;
 delete s.units.luna;
 const healer=s.units.bambi=ally('bambi','D8');
 const trained=fieldLevel(44)-3;
 strengthen(s,healer);
 assert.equal(combatLevel(healer),trained);
 assert.equal(healer.level,1);assert.equal(healer.xp,0);
 assert.deepEqual(healer.learnedPassives,[]);assert.deepEqual(healer.statGains,[0,0,0,0,0,0]);
 assert.equal(healer.maxHp,14+2*Math.floor((trained-1)*.6));
 assert.equal(healer.atk,4+Math.floor((trained-1)*.3));
 s.units.yeoni.maxHp=50;s.units.yeoni.hp=1;
 const list=actions(s,healer);
 assert.ok(list.some(a=>a.action==='luna5'));
 assert.equal(list.find(a=>a.action==='heal').chance.amount[0],7+Math.floor((trained-1)/2));
 const veteran={...ally('luna','D8'),level:29};strengthen(s,veteran);
 assert.equal(veteran.training,undefined);assert.equal(combatLevel(veteran),29);
 const old=ally('luna','D8');delete s.prep.relay;strengthen(s,old);
 assert.equal(combatLevel(old),1);
});

test('기동 직군은 가장 높은 영구 레벨과 사냥 전직을 공유하고 예전 편성은 영냥이만 보정한다',()=>{
 assert.equal(mobileLevel({neo:{level:1},raven:{level:8},seohanbi:{level:3,training:{level:24}},yeoni:{level:30}}),8);
 assert.equal(mobileLevel(null),1);
 for(const rank of [0,1,2]){
  const s=scene();s.prep.moonRank=rank;
  s.units.raven=ally('raven','B8');s.units.seohanbi=ally('seohanbi','A8');
  const old=structuredClone(s);delete old.prep.relay;
  trainMobile(s);trainMobile(old);
  for(const id of ['neo','raven','seohanbi']){
   assert.equal(s.units[id].atk,8+rank);assert.equal(s.units[id].range,1+rank);
   assert.equal(old.units[id].atk,id==='neo'?10:8);
   assert.equal(old.units[id].range,id==='neo'?1+rank:1);
  }
  assert.equal(s.units.luna.atk,4);assert.equal(s.units.luna.range,2);
 }
});
