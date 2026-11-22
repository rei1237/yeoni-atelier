import {legacyShiftShow} from './fixtures/legacy-shift-show.mjs';
import test from 'node:test';import assert from 'node:assert/strict';
import {createLocalRoom} from '../src/game/local-room.js';import {dispatch,tick} from '../src/game/engine.js';
import {stagePerformers} from '../src/game/fans.js';import {serialize,deserialize} from '../src/core/save.js';
import {bambiCarryKey} from '../src/render/sprite-renderer.js';import {ASSETS} from '../src/render/assets.js';
import {addFever} from '../src/game/nomination.js';
test('서빙 중 밤비는 공연으로 사라지지 않고 복원 뒤 음식 전달을 마친다',()=>{
 let s=createLocalRoom('host');s.gold=100000;s.fever.gauge=100;
 for(const cmd of [{type:'automation.toggle',ability:'hall',on:false},{type:'staffing.select',id:'neo',on:false},{type:'staffing.select',id:'solv',on:false},{type:'staff.dayOff',id:'luna',on:true},{type:'terrace.expand',level:1,confirmed:true},{type:'shift.start'}])assert.ok(dispatch(s,cmd).ok);
 addFever(s,100,'test');
 let item;for(let i=0;i<600&&!item;i++){tick(s,100);item=s.tray.find(Boolean);}assert.ok(item);
 const order=Object.values(s.orders).find(o=>o.status==='waiting'&&o.menuId===item.menuId);assert.ok(order);
 assert.ok(dispatch(s,{type:'serve',itemId:item.id,tableNo:order.tableNo}).ok);
 for(let i=0;i<200&&!s.staff.bambi.carry;i++)tick(s,100);assert.ok(s.staff.bambi.carry);
 assert.equal(stagePerformers(s).includes('bambi'),false);
 s=deserialize(serialize(s)).state;dispatch(s,{type:'resume'});assert.equal(stagePerformers(s).includes('bambi'),false);
 legacyShiftShow(s);assert.equal(s.stage.performers.includes('bambi'),false);
 for(let i=0;i<250&&s.orders[order.id].status!=='served';i++)tick(s,100);
 assert.equal(s.orders[order.id].status,'served');assert.equal(s.staff.bambi.carry,null);
 tick(s,2000);assert.ok(stagePerformers(s).includes('bambi'));
});
test('밤비 의상별 쟁반 시트는 같은 의상을 유지하고 동적 음식만 올린다',()=>{
 for(const style of ['formal','moon','garden','swim']){
  const key=bambiCarryKey('bambi',{outfitId:'bambi_'+style});assert.equal(key,'bambi_carry_'+style);
  assert.equal(bambiCarryKey('bambi@bambi_'+style,{}),key);const d=ASSETS.actors[key];assert.ok(d.embeddedWorkProp);assert.equal(d.states.walk.frames,4);assert.deepEqual(d.directions,['down','left','right','up']);assert.equal(d.traySockets.up,undefined);
 }
 assert.equal(bambiCarryKey('neo',{}),null);
});

for(const style of ['formal','moon','garden','swim'])test(`밤비 ${style}: 놓기 중 복원·공연 종료 후 같은 의상으로 두 번째 서빙`,()=>{
 let s=createLocalRoom('host');s.gold=1e6;
 const run=cmd=>assert.ok(dispatch(s,cmd).ok,cmd.type);
 if(style!=='formal')run({type:'outfit.unlock',id:'bambi_'+style});run({type:'outfit.equip',who:'bambi',slot:'outfit',itemId:'bambi_'+style});
 for(const cmd of [{type:'automation.toggle',ability:'hall',on:false},{type:'staffing.select',id:'neo',on:false},{type:'staffing.select',id:'solv',on:false},{type:'staff.dayOff',id:'luna',on:true},{type:'terrace.expand',level:1,confirmed:true},{type:'shift.start'}])run(cmd);
 const deliver=()=>{let item;for(let i=0;i<1000&&!item;i++){tick(s,100);item=s.tray.find(it=>it&&!it.reservedFor);}assert.ok(item);const order=Object.values(s.orders).find(o=>o.status==='waiting'&&o.menuId===item.menuId&&(!item.orderId||item.orderId===o.id));assert.ok(order);run({type:'serve',itemId:item.id,tableNo:order.tableNo});for(let i=0;i<500&&!s.staff.bambi.servicePose;i++)tick(s,50);assert.ok(s.staff.bambi.servicePose);return order.id;};
 const first=deliver(),bill=s.visits[s.orders[first].visitId].bill,xy=[s.staff.bambi.x,s.staff.bambi.y];s=deserialize(serialize(s)).state;run({type:'resume'});tick(s,100);assert.deepEqual([s.staff.bambi.x,s.staff.bambi.y],xy);assert.equal(s.visits[s.orders[first].visitId].bill,bill);tick(s,1000);
 addFever(s,100,'test');legacyShiftShow(s);assert.ok(s.stage.performers.includes('bambi'));for(let i=0;i<310&&s.stage.activeUntil!=null;i++)tick(s,100);assert.equal(s.people.bambi.activity,'idle');
 const second=deliver();assert.notEqual(first,second);assert.equal(s.orders[second].status,'served');assert.equal(s.outfits.equipped.bambi.outfit,'bambi_'+style);
});
