import test from 'node:test';
import assert from 'node:assert/strict';
import {lesson} from '../src/rpg/tutor.js';
import {expedition,preview,step,command} from '../src/rpg/battle.js';
import {reachable,pos} from '../src/rpg/board.js';
import {gestures} from '../src/rpg/gestures.js';

test('안내는 실제 공격 가능한 칸을 골라 주고 예측과 취소만으로 원정 기록을 바꾸지 않는다',()=>{
 for(const difficulty of [0,1,2]){
  const s=expedition('garden',{difficulty});
  const old=structuredClone(s);
  const first=lesson(s,{});
  assert.equal(first.op,'unit:neo');
  const ui={id:'neo',stops:reachable(s,s.units.neo).stops};
  const to=lesson(s,ui).p;
  if(!difficulty)assert.equal(to,'D10');
  assert.ok(ui.stops[to]);
  const pv=ui.preview=preview(s,'neo',to);
  assert.equal(lesson(s,ui).op,'act:attack');
  const a=pv.actions.find(a=>a.action==='attack');
  ui.targets=[pos(s.units[a.target])];ui.action='attack';
  assert.equal(lesson(s,ui).step,'aim');
  ui.choice=a;
  assert.equal(lesson(s,ui).op,'confirm');
  ui.choice=ui.action=null;
  assert.equal(lesson(s,ui).step,'act');
  assert.deepEqual(s,old);
  const result=step(s,command(s,'neo',to,'attack',a.target));
  assert.ok(result.ok);
  assert.equal(lesson(result.state,{}).op,'unit:yeoni');
  assert.equal(lesson(step(result.state,{type:'rewind',revision:result.state.revision}).state,{}).op,'unit:neo');
 }
});

test('영냥이 미편성, 대기 완료, 인연 이동과 종료에 맞춰 안내한다',()=>{
 const s=expedition('garden',{team:['luna','yeoni','yun']});
 assert.equal(lesson(s,{}).op,'unit:luna');
 const acted=step(s,command(s,'luna',pos(s.units.luna),'wait')).state;
 assert.equal(lesson(acted,{id:'luna'}).op,'unit:yeoni');
 assert.equal(lesson({...acted,pendingLink:{cells:['B9']}},{}).step,'link');
 assert.equal(lesson({...acted,result:'quit'},{}),null);
});

test('포인터 취소, 드래그, 두 손가락, 입력 잠금, 긴 누르기 뒤에는 한 번 더 선택하지 않는다',async()=>{
 let rev=0,taps=0,holds=0;
 const board={setPointerCapture(){}};
 gestures(board,()=>{},()=>{},()=>taps++,()=>rev,()=>holds++);
 const at=(x,id=1)=>({button:0,clientX:x,clientY:2,pointerId:id});
 board.onpointerdown(at(2));board.onpointercancel(at(2));board.onpointerup(at(2));
 board.onpointerdown(at(2));board.onlostpointercapture(at(2));board.onpointerup(at(2));
 board.onpointerdown(at(2));board.onpointermove(at(41));board.onpointerup(at(2));
 board.onpointerdown(at(2));board.onpointerdown(at(21,2));board.onpointerup(at(21,2));board.onpointerup(at(2));
 board.onpointerdown(at(2));rev++;board.onpointerup(at(2));
 rev=null;board.onpointerdown(at(2));board.onpointerup(at(2));
 rev=2;board.onpointerdown(at(2));await new Promise(resolve=>setTimeout(resolve,510));board.onpointerup(at(2));
 assert.equal(taps,0);assert.equal(holds,1);
 board.onpointerdown(at(2));board.onpointerup(at(3));
 assert.equal(taps,1);
});
