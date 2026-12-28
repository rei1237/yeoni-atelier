import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {dispatch} from '../src/game/engine.js';
import {serialize,deserialize} from '../src/core/save.js';
import {newCareer,progress} from '../src/rpg/career.js';
import {availableHeroes} from '../src/rpg/crew.js';
import {hiddenGuestQuest} from '../src/game/hidden-guest.js';
import {YUN_COMMISSION} from '../src/game/yun-quest.js';
import {invitationCount,invitationRows,invitationBook,canJoinExpedition} from '../src/ui/invitations.js';

const fresh=()=>createGame({dev:true,seed:613});
const row=(s,id)=>invitationRows(s).find(r=>r.id===id);
const sync=(cafe,career={...newCareer(),storyCrew:true})=>progress(career,{type:'story',cafe});
const html=(s,id)=>invitationBook(s,id,()=>'');

test('초대 시기, 놓친 편지와 인연 조건을 저장별 달력으로 계산하고 영업 중에는 읽기 버튼을 숨긴다',()=>{
 for(const turns of [3,4]){
  const s=fresh();s.calendar.turnsPerMonth=turns;
  assert.equal(invitationCount(s),0);
  assert.equal(row(s,'dev_temp_01'),undefined);
  assert.equal(row(s,'seohanbi'),undefined);
  assert.doesNotMatch(html(s),/서한비|붉은 봉인|DEV/);
  assert.equal(row(s,'moka').when.next,3);
  assert.equal(row(s,'raven').when.next,10);
  s.day=3*turns+1;
  assert.equal(row(s,'moka').status,'available');
  s.day+=turns;
  assert.equal(row(s,'moka').stamp,'다시 온 초대장');
  assert.equal(invitationCount(s),1);
  assert.match(row(s,'solv').note,/개업/);
  s.hostbar.open=true;s.affinity.neo=19;
  assert.match(row(s,'solv').note,/19 \/ 20/);
  assert.equal(row(s,'solv').status,'locked');
  s.affinity.neo++;
  assert.equal(invitationCount(s),2);
  assert.match(html(s),/data-action="recruit.event"/);
  s.mode='shift';
  assert.doesNotMatch(html(s),/data-action="recruit.event"/);
 }
});

test('퀘스트 초대는 달력보다 실제 의뢰와 만남 플래그를 따르고 봉인 전에는 정체를 드러내지 않는다',()=>{
 const s=fresh();s.day=66;
 for(const id of ['yun','museong'])assert.equal(row(s,id).status,'locked');
 s.yunQuest={gold:YUN_COMMISSION.gold,moonstone:0,status:'active'};
 assert.match(row(s,'yun').note,/보스/);
 s.ledger.story['hanbi:30']=true;
 assert.match(html(s),/붉은 봉인의 손님/);
 assert.doesNotMatch(html(s),/서한비/);
 assert.match(row(s,'seohanbi').note,/달그늘/);
 assert.equal(hiddenGuestQuest(s).ready,false);
 assert.equal(canJoinExpedition('cheongtokki'),false);
});

test('초대장 확인만으로는 합류하지 않고 완료한 만남만 저장과 다음 원정에 한 번 반영된다',()=>{
 const s=fresh(),first=sync(s);
 assert.deepEqual(availableHeroes(first),['yeoni','neo','luna','luna_sis']);
 // 초대 조건을 달성한 준비 화면. 가입·이벤트 보상은 실제 명령으로 검증한다.
 s.day=41;s.hostbar.open=true;s.affinity.neo=80;
 s.yunQuest={gold:YUN_COMMISSION.gold,moonstone:0,status:'complete'};s.museongEncounter=true;
 for(const n of [30,40,50,70,100])s.ledger.story['hanbi:'+n]=true;
 const before=serialize(s);
 assert.equal(invitationCount(s),8);
 assert.equal((html(s).match(/data-action="recruit.event"/g)||[]).length,8);
 assert.equal(serialize(s),before);
 assert.equal(availableHeroes(sync(s,first)).length,4);
 let team=first;
 for(const r of invitationRows(s).filter(r=>r.status==='available')){
  assert.ok(r.meetEvent.lines.length);
  assert.ok(dispatch(s,{type:'recruit.complete',id:r.id}).ok);
  assert.match(html(s,r.id),/다음 원정/);
  assert.equal(dispatch(s,{type:'recruit.complete',id:r.id}).ok,false);
  const saved=deserialize(serialize(s)).state;
  team=sync(saved,team);
  assert.ok(availableHeroes(team).includes(r.id));
 }
 assert.equal(invitationCount(s),0);
 assert.equal(availableHeroes(team).length,12);
});
