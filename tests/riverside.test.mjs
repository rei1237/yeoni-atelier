import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {serialize,deserialize} from '../src/core/save.js';
import {dispatch} from '../src/game/engine.js';
import {riverBudget,riverProjects,riverBonus} from '../src/game/riverside.js';
import {riverConfirmation,riverLink,riverSheet} from '../src/ui/riverside.js';
import {menuPrice,menuScale} from '../src/game/cafe-growth.js';
import {hostFeeQuote} from '../src/game/host-fees.js';
import {farmForecast} from '../src/game/farm.js';
import {changeStress} from '../src/game/stress.js';
import {TEMP} from '../src/config/balance.temp.js';

function spring(){
 const s=createGame({edition:'five'});
 s.day=37;s.ledger.story.m1=true;s.ledger.story.m12=true;s.gold=250_000_000;
 return s;
}
const restore=(s,id,level,confirmed=true)=>dispatch(s,{type:'river.restore',id,level,confirmed});

test('강마을 공사는 매년 봄 이야기를 본 뒤에만 다음 단계가 열리고 지난 단계를 마저 고칠 수 있다',()=>{
 const s=spring();delete s.ledger.story.m12;
 assert.deepEqual(riverProjects(s),[]);
 assert.equal(riverLink(s),'');
 assert.equal(restore(s,'inn',1).ok,false);
 s.ledger.story.m12=true;
 assert.match(riverLink(s),/3곳/);
 assert.equal(restore(s,'inn',1,false).ok,false);
 assert.equal(restore(s,'__proto__',1).ok,false);
 assert.equal(restore(s,'inn',2).ok,false);
 assert.ok(restore(s,'inn',1).ok);
 assert.equal(restore(s,'inn',2).ok,false);
 s.day=145;s.ledger.story.m48=true;s.repaidTotal=58_000_000;s.debt-=s.repaidTotal;
 for(const id of ['inn','canal','beacon']){
  for(let level=1;level<=4;level++)assert.ok(restore(s,id,level).ok);
  assert.equal(restore(s,id,5).ok,false);
 }
 assert.equal(s.gold,59_500_000);
 assert.ok(riverProjects(s).every(p=>p.rank===4&&!p.canBuy));
 assert.match(riverSheet(s),/복원 완료/);
 const legacy=createGame();legacy.day=60;legacy.ledger.story.m12=true;legacy.gold=s.gold;
 assert.deepEqual(riverProjects(legacy),[]);
 assert.equal(restore(legacy,'canal',1).ok,false);
});
test('공사비는 상환액·이자·급여·운영 대출과 재료비를 지키고, 확인 후 저장을 왕복해도 한 번만 차감한다',()=>{
 const s=spring(),base=riverBudget(s);
 s.payroll={months:{12:{due:1234,closed:false}},arrears:345};
 s.finance.balance=6000;
 const {reserve}=riverBudget(s),cost=riverProjects(s)[0].cost;
 assert.equal(reserve,base.reserve+1234+345+6000);
 s.gold=reserve+cost-1;
 assert.equal(riverConfirmation(s,'inn',1,()=>{}),null);
 assert.equal(restore(s,'inn',1).ok,false);
 s.gold++;
 assert.ok(riverConfirmation(s,'inn',1,()=>{}));
 s.paused=true;assert.equal(restore(s,'inn',1).ok,false);
 s.paused=false;s.mode='settlement';assert.equal(restore(s,'inn',1).ok,false);
 s.mode='prep';assert.ok(restore(s,'inn',1).ok);
 const copy=deserialize(serialize(s)).state;
 assert.ok(restore(copy,'inn',1).duplicate);
 assert.equal(copy.gold,reserve);
 assert.equal(riverBonus(copy,'inn'),3);
 assert.equal(riverBudget(copy).available,0);
});
test('복원한 쉼터는 마감에만 적용되고, 수로의 예상 수확과 실수확, 등대의 실제 사냥 체력이 일치한다',()=>{
 const s=spring(),base=spring();
 for(const p of riverProjects(s))assert.ok(restore(s,p.id,p.level).ok);
 for(const x of [s,base]){
  x.stress.neo=70;
  assert.ok(dispatch(x,{type:'farm.plant',cropId:'wheat',index:0}).ok);
  const p=x.farm.plots[0];p.growth=1;
  const forecast=farmForecast(x,p),r=dispatch(x,{type:'farm.harvest',index:0,cropInstanceId:p.id});
  assert.ok(r.ok);
  assert.equal(r.qty,forecast.qty);
  x.huntUnlocked=true;
  assert.ok(dispatch(x,{type:'hunt.start',depth:1}).ok);
 }
 assert.equal(s.stock.flour-base.stock.flour,1);
 assert.equal(s.hunt.hp-base.hunt.hp,24);
 assert.equal(s.hunt.hp,s.hunt.maxHp);
 assert.equal(changeStress(s,'talk'),changeStress(base,'talk'));
 assert.equal(changeStress(s,'settle'),changeStress(base,'settle')-3);
});
test('5년판 지명료와 고가 메뉴는 단골이 늘 때 계속 오르되 후기 성장 속도는 완만하다',()=>{
 const s=spring(),guest={wealthId:'frugal'},menu={price:500};
 s.interior.furniture=[];s.reputation=0;s.stats.regularService=0;
 assert.equal(menuPrice(s,menu),500);
 assert.equal(hostFeeQuote(s,guest),TEMP.HOST_FEE_BASE);
 let prev=[0,0];
 for(let n=0;n<=4320;n+=120){
  s.stats.regularService=n;
  const price=menuPrice(s,menu),fee=hostFeeQuote(s,guest);
  assert.ok(price>prev[0]&&fee>prev[1]);
  prev=[price,fee];
 }
 assert.ok(prev[0]<500*menuScale(s));
 assert.ok(prev[1]<TEMP.HOST_FEE_BASE*menuScale(s)/3);
 const weekly=createGame();weekly.stats.regularService=1500;
 weekly.interior.furniture=[];weekly.reputation=0;
 assert.equal(hostFeeQuote(weekly,guest),Math.round(menuScale(weekly)*TEMP.HOST_FEE_BASE));
 assert.equal(menuPrice(weekly,menu),Math.round(menuScale(weekly)*500));
});
