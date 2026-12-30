// 격리된 Chrome에 실제로 출전한 전투를 이어서 조작한다. 저장은 게임 화면만 쓴다.
import assert from 'node:assert/strict';
import {choose} from '../expedition.mjs';
import {courtOrder} from './campaign-court.mjs';
import {replay,step,preview} from '../../src/rpg/battle.js';
import {pos,xy} from '../../src/rpg/board.js';

function controls(s,c){
 if(c.type==='oath')return {oath:c};
 if(c.type!=='turn')return {ops:c.type==='link'?['link']:['end','do:end']};
 const start=pos(s.units[c.id]),keys=[];
 let at=xy(start);
 for(const p of c.path){
  const q=xy(p);
  keys.push(q.x<at.x?'ArrowLeft':q.x>at.x?'ArrowRight':q.y<at.y?'ArrowUp':'ArrowDown');
  at=q;
 }
 const styled=['aim','smash'].includes(c.action),k=styled?'attack':c.action;
 const ops=[];
 if(!['attack','wait','return','secret','pass'].includes(k))ops.push('skills');
 ops.push(k==='secret'?'invoke':'act:'+k);
 if(styled)ops.push('style:'+c.action);
 if(c.target){
  const pv=preview(s,c.id,c.path.at(-1)??start);
  const i=pv.actions.findIndex(a=>a.action===k&&a.target===c.target&&a.to===c.to);
  assert.ok(i>=0,'전장 대상 확인');
  ops.push('choice:'+i);
 }
 return {id:c.id,keys,ops};
}

export async function fight(p,avoidRisk=true,onGrowth=null){
 await p.waitForSelector('#party [data-op]',{state:'attached',timeout:60000});
 await p.evaluate(()=>{
  if(document.querySelector('#lab').inert)document.querySelector('[data-nv=end]')?.click();
  document.querySelector('dialog.skip-letter[open] button:last-child')?.click();
 });
 await p.waitForSelector('#lab:not([inert]) #party',{state:'attached'});
 const initial=await p.evaluate(async()=>{
  const {data,pref}=await import('./src/rpg/save4.js');
  if(!pref.reduce&&!document.querySelector('#modal[open]')){
   document.querySelector('[data-op=menu]').click();
   document.querySelector('[data-pref=reduce]').click();
   document.querySelector('#modal [data-op=close]').click();
  }
  return data.run;
 });
 let s=replay(initial);
 const court=process.argv.includes('--counter-run')&&s.operation?.n>=18;
 while(!s.result){
  const cmd=court?courtOrder(s,avoidRisk):choose(s,avoidRisk);
  const actual=await p.evaluate(async({id,keys,ops,oath})=>{
   const store=await import('./src/rpg/save4.js');
   const click=op=>{
    const b=document.querySelector('[data-op="'+op+'"]:enabled');
    if(!b||!b.getClientRects().length)throw Error(op+' 조작 불가 · '+document.querySelector('#hint').innerText);
    b.click();
   };
   if(oath){
    click('oath');
    const card=selector=>{
     const b=document.querySelector('#moonbook[open] '+selector);
     if(!b||b.disabled||!b.getClientRects().length)throw Error('월정서약 선택 불가 '+selector);
     b.click();
    };
    if(oath.target)card('[data-foe="'+oath.target+'"]');
    for(const k of oath.picks)card('[data-slot="'+k+'"]');
    if(document.querySelector('#moonbook[open]'))card('[data-go]');
    return store.data.run.commandLog.at(-1);
   }
   if(id){
    click('unit:'+id);
    if(keys.length){
     const board=document.querySelector('#board');
     board.focus();
     for(const key of [...keys,'Enter'])board.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
    }else click('stay');
   }
   for(const op of ops)click(op);
   if(document.querySelector('#opts [data-op="confirm"]:enabled'))click('confirm');
   return store.data.run.commandLog.at(-1);
  },controls(s,cmd));
  assert.deepEqual(actual,cmd,'화면 입력과 게임에 기록된 명령이 달라요.');
  // 화면에서 저장한 수만 반영한다. 결과는 전체 기록으로 다시 대조한다.
  const r=step(s,actual);
  assert.ok(r.ok);
  s=r.state;
  if(onGrowth&&!s.result&&!s.pendingLink&&s.levels.length){
   await onGrowth();
   onGrowth=null;
  }
 }
 await p.waitForSelector('#modal[open] .outcome');
 const run=await p.evaluate(async()=>(await import('./src/rpg/save4.js')).data.run);
 assert.deepEqual(replay(run),s);
 return s;
}
