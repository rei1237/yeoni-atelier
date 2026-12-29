import test from 'node:test';
import assert from 'node:assert/strict';
import {equipment,forgeQuote,forgeSteps,newCareer,price,progress} from '../src/rpg/career.js';
import {forgeRows,forgeConfirm,saveForge} from '../src/rpg/forge-view.js';

const career=(ore=50)=>({...newCareer(),ore});
test('모든 장비와 시작 단계에서 목표 강화와 한 단계씩 강화한 원가와 수치가 같다',()=>{
 for(const slot of [0,1,2])for(const target of forgeSteps)for(let level=0;level<target;level++){
  const p=career();p.gear.yeoni[slot]=level;p.spent=2;
  const quote=forgeQuote(p,'yeoni',slot,level,target);
  let expected=p,total=0;
  for(let i=level;i<target;i++){
   expected=progress(expected,{type:'forge',id:'yeoni',slot,level:i});
   total+=price(i);
  }
  const next=progress(p,{type:'forge',id:'yeoni',slot,level,target});
  assert.equal(quote.cost,total);
  assert.equal(quote.remaining,p.ore-expected.spent);
  assert.deepEqual(equipment(quote.after),equipment(expected.gear.yeoni));
  assert.deepEqual(next,expected);
  assert.equal(p.gear.yeoni[slot],level);
 }
});

test('미합류 동료·없는 슬롯·잘못된 목표·광석 부족은 부분 강화 없이 거절한다',()=>{
 const p=career(39),valid={type:'forge',id:'neo',slot:0,level:0,target:10};
 for(const change of [{},{id:'moka',target:3},{slot:4,target:3},{level:1,target:3},{target:0},{target:4},{target:3.5},{target:11}]){
  assert.equal(progress(p,{...valid,...change}),p);
 }
 assert.equal(p.spent,0);assert.deepEqual(p.gear.neo,[0,0,0]);
 const rows=forgeRows(p,'neo');
 assert.match(rows,/data-target="10" disabled/);
 assert.match(rows,/data-target="6" aria-label=/);
});

test('확인 전에는 광석을 쓰지 않고 확인 후 한 번만 저장한다',()=>{
 let p=career(40),writes=0;
 const q=forgeQuote(p,'luna',2,0,10);
 const preview=forgeConfirm(p,q,'루나');
 assert.match(preview,/루나 · 별빛 리본 \+0 → \+10/);
 assert.match(preview,/행운 \+0 · 회심 \+0%p → 행운 \+10 · 회심 \+6%p/);
 assert.match(preview,/광석 40개 사용 · 남는 광석 0개/);
 assert.match(preview,/data-confirm/);assert.equal(p.spent,0);
 const submit=()=>saveForge(q,()=>p,cmd=>{writes++;p=progress(p,cmd)});
 assert.ok(submit());assert.equal(submit(),false);
 assert.equal(writes,1);assert.equal(p.spent,40);
 assert.deepEqual(p.gear.luna,[0,0,10]);
 assert.match(forgeRows(p,'luna'),/class="forge-complete">최고 단계/);
 assert.doesNotMatch(forgeRows(p,'luna'),/data-target="11"/);
});

test('저장 실패, 갱신 거절 또는 잔액 변경 시 성공으로 표시하지 않는다',()=>{
 const p=career(),before=structuredClone(p),q=forgeQuote(p,'neo',1,0,6);
 assert.throws(()=>saveForge(q,()=>p,()=>{throw Error('저장 공간 부족')}),/저장 공간/);
 assert.equal(saveForge(q,()=>p,()=>{}),false);
 assert.equal(saveForge(q,()=>({...p,spent:1}),()=>assert.fail('갱신 불가')),false);
 assert.deepEqual(p,before);
});
