import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {dispatch} from '../src/game/engine.js';
import {dailyCard} from '../src/game/fortune.js';
import {charmFor,charmDay} from '../src/game/fortune-charm.js';
import {fortuneSheet} from '../src/ui/fortune-sheet.js';

const date=new Date(2026,11,18,12),day=charmDay(date);
const ui={expeditionVisit:'fortune',fortuneFlip:'0',fortuneBirth:'1990-01-01'};
const card=dailyCard(day,ui.fortuneBirth);
function notebook(){
 const s=createGame({dev:true});
 s.ledger.story['ev:fortune']=true;
 return s;
}
test('출전 부적은 원정 카페 준비 중에 뒤집은 한 장에서만 등록할 수 있다',()=>{
 const s=notebook();
 const view=(changes={})=>fortuneSheet({...ui,...changes},date,s);
 for(const changes of [{fortuneFlip:false},{expeditionVisit:null},{fortuneBirth:'2099-12-31'}]){
  assert.doesNotMatch(view(changes),/data-action="fortune.charm"/);
 }
 assert.match(view(),/data-action="fortune.charm"/);
 assert.match(view(),/첫 출전 조건/);
 assert.doesNotMatch(view(),/open=lookout|data-sheet="requests"/);
 assert.ok(view().includes(charmFor(card.index).label));
 assert.ok(view({fortuneBirth:''}).includes(charmFor(dailyCard(day).index).label));
 s.mode='shift';
 assert.doesNotMatch(view(),/data-action="fortune.charm"/);
});

test('생일·선택 위치가 바뀌어도 당일 사용 중인 효과를 표시하고 지난 영업과 의뢰판을 잇는다',()=>{
 const s=notebook();
 s.ledger.story['ev:obstruction']=true;s.stats.shiftsCompleted=6;s.yeoniGrowth.xp=240;
 s.lastSettlement={shiftId:'shift-6',servedCount:21,growth:{delivered:18}};
 assert.equal(dispatch(s,{type:'fortune.charm',day,index:card.index}).ok,true);
 const before=structuredClone(s);
 const changed={...ui,fortuneBirth:'',fortuneFlip:'2'};
 for(const fortuneFlip of ['2',false]){
  const html=fortuneSheet({...changed,fortuneFlip},date,s);
  assert.match(html,/출전 부적 등록 완료/);
  assert.ok(html.includes('길운 · '+charmFor(card.index).label));
  assert.ok(!html.includes(charmFor(dailyCard(day).index).label));
  assert.doesNotMatch(html,/data-action="fortune.charm"/);
  assert.match(html,/data-sheet="requests"/);
  assert.match(html,/open=lookout/);
  assert.match(html,/주문 18건/);
 }
 assert.deepEqual(s,before);
 s.ledger.rewards['defense-request:garden']={used:'shift-6'};
 assert.match(fortuneSheet(changed,date,s),/지난번 보급 상자/);
 const tomorrow=fortuneSheet(changed,new Date(2026,11,19,12),s);
 assert.match(tomorrow,/data-action="fortune.charm"/);
 assert.doesNotMatch(tomorrow,/출전 부적 등록 완료/);
});
