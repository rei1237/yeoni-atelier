import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {campaignIds} from '../src/rpg/fields.js';
import {extraHeroes,pioneers} from '../src/rpg/crew.js';
import {expedition,step,record,replay} from '../src/rpg/battle.js';
import {dealOath,readChain,signs} from '../src/rpg/oath.js';
import {oathArts} from '../src/rpg/oath-patterns.js';
import {oathPortrait} from '../src/rpg/oath-view.js';

const party=[...pioneers,...extraHeroes];
const prep={oath:2,court:1,operation:1,raid:1,growth:1,traits:1,pace:1,campaign:1,secret:1,front:1,retarget:1};
const indices=[0,1,2,3,4];
const options=indices.flatMap(a=>indices.flatMap(b=>indices.map(c=>[a,b,c]))).filter(p=>new Set(p).size===3);
const play=(s,picks,target)=>step(s,{type:'oath',picks,target,revision:s.revision});
const end=s=>step(s,{type:'end',revision:s.revision}).state;

test('52전 양쪽 표적을 전환해도 손패는 같고 퇴장·위조·이중 연계를 막는다',()=>{
 assert.equal(campaignIds.length,52);
 for(const field of campaignIds){
  const s=expedition(field,prep),before=structuredClone(s);
  const {targets,hand}=dealOath(s);
  assert.equal(new Set(targets).size,2);
  assert.equal(new Set(hand.map(c=>c.kind)).size,3);
  assert.equal(new Set(hand.map(c=>c.id)).size,3);
  assert.equal(new Set(hand.map(c=>c.id+c.kind)).size,5);
  for(const id of targets){
   const deal=dealOath(s,id),picks=options.find(p=>readChain(s,p,id).countered);
   assert.ok(picks,field+' '+id);
   assert.deepEqual(deal.hand.map(c=>[c.kind,c.id]),hand.map(c=>[c.kind,c.id]));
   const chain=readChain(s,picks,id);
   const {state,ok}=play(s,picks,id);
   assert.ok(ok);
   assert.equal(state.units[id].hp,chain.after);
   assert.equal(state.oath.light,chain.light);
   assert.equal(play(state,picks,targets.find(t=>t!==id)).ok,false);
   assert.deepEqual(replay(record(state)),state);
  }
  for(const bad of ['neo','__proto__',null,[],0])assert.equal(play(s,[0,1,2],bad).ok,false);
  assert.deepEqual(s,before);
  s.units[targets[0]].hp=0;
  assert.equal(dealOath(s).boss.id,targets[1]);
  assert.equal(play(s,[0,1,2],targets[0]).ok,false);
 }
});

test('고유 카드 12종은 둘째 장에서 발동하고 기술만 한 턴 쉬며 원화 36종을 연다',()=>{
 const files=new Set(),names=new Set();
 for(const id of party){
  const team=[id,...party.filter(k=>k!==id).slice(0,2)];
  const s=expedition('river',{...prep,team,recruits:party});
  const deal=dealOath(s),picks=options.find(p=>deal.hand[p[1]].id===id);
  const r=play(s,picks,deal.boss.id);
  const event=r.events.find(e=>e.kind==='oath');
  assert.equal(event.artist,id);
  assert.equal(event.art,oathArts[id].name);
  names.add(event.art);
  const t=end(r.state);
  assert.equal(dealOath(t).rest,id);
  const retry=options.find(p=>dealOath(t).hand[p[1]].id===id);
  assert.equal(readChain(t,retry).art,null);
  const back=step(r.state,{type:'rewind',revision:r.state.revision});
  assert.deepEqual(back.state.oath,s.oath);
  assert.deepEqual(back.state.units,s.units);
  for(const sign of Object.keys(signs)){
   const file=oathPortrait(id,sign);
   assert.ok(existsSync(new URL('../'+file,import.meta.url)),file);
   files.add(file);
  }
 }
 assert.equal(names.size,12);
 assert.equal(files.size,36);
});

test('세 수문장 모두 직전 번호와 문양 순서를 간파해도 다른 연계로 결계를 풀 수 있다',()=>{
 for(const field of ['river','hunt','eclipse']){
  const s=expedition(field,prep);
  const a=options.find(p=>readChain(s,p).rainbow);
  const first=readChain(s,a);
  const t=end(play(s,a).state);
  const same=options.find(p=>readChain(t,p).echo.signs===first.echo.signs);
  for(const p of [a,same]){
   const seen=readChain(t,p);
   assert.ok(seen.predicted);
   assert.equal(seen.amount,0);
   assert.equal(seen.countered,false);
  }
  const next=options.find(p=>readChain(t,p).countered);
  assert.ok(next);
  assert.equal(play(t,next).state.oath.broken,t.round);
 }
});

test('호랑이 반격은 보호막과 회복 후 체력으로 예측하며 지휘관 마무리는 전장에 맡긴다',()=>{
 const s=expedition('hunt',prep);
 const {pattern,targets}=dealOath(s);
 const mark=s.units[pattern.id];
 mark.hp=3;mark.shield=1;
 const p=options.find(p=>readChain(s,p).recoil?.amount>0);
 const c=readChain(s,p),after=play(s,p).state.units[mark.id];
 const heal=c.heals.find(v=>v.target===mark.id)?.amount||0;
 assert.equal(after.shield,mark.shield+c.shield-c.recoil.absorbed);
 assert.equal(after.hp,mark.hp+heal-c.recoil.amount);
 assert.ok(after.hp>0);
 s.units[targets[1]].hp=2;
 assert.equal(play(s,p,targets[1]).state.units[targets[1]].hp,1);
});

test('최종장 합동 훈련은 전투 한정이며 보유 레벨과 예전 원정 능력치를 보존한다',()=>{
 for(const n of [48,49,52]){
  const id=campaignIds[n-1];
  const make=court=>expedition(id,{...prep,court,recruits:['raven'],team:['neo','luna','raven']}).units.raven;
  const prev=make(0),next=make(1);
  assert.equal(next.level,prev.level);
  assert.deepEqual(next.statGains,prev.statGains);
  assert.equal(next.atk>prev.atk,n>=49);
  assert.equal(next.hp-prev.hp,(next.mentoring||0)*2);
 }
});
