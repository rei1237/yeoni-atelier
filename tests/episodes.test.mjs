import test from 'node:test';
import assert from 'node:assert/strict';
import {fieldOrder,episode} from '../src/rpg/episodes.js';
import {fieldStory,openingLines,encounterEnding} from '../src/rpg/field-story.js';
import {exchange} from '../src/rpg/dialogue.js';
import {SPEAKERS} from '../src/story/prologue.js';
import {expedition} from '../src/rpg/battle.js';
import {extraHeroes,badgeId} from '../src/rpg/crew.js';
import {growthCard} from '../src/rpg/duel.js';
import {gain} from '../src/rpg/growth.js';

test('52개 출전의 두 인물 배치와 도입·전투 중·승리·퇴각 대사가 각각 독립적이다',()=>{
 assert.equal(fieldOrder.length,52);
 const unique=pick=>assert.equal(new Set(fieldOrder.map(pick)).size,52);
 unique(k=>episode(k).title);unique(k=>episode(k).summary);
 unique(k=>fieldStory(k).opening[0].text);unique(k=>fieldStory(k).action[0].text);
 unique(k=>fieldStory(k).win.text);unique(k=>fieldStory(k).lost.text);
 for(const [i,key] of fieldOrder.entries()){
  assert.equal(episode(key).number,i+1);
  const story=fieldStory(key),cast={wins:{hunt:1}};
  assert.ok(story.opening.length>=3);
  for(const b of openingLines(key,cast)){
   const who=SPEAKERS[b.s].portrait;
   const faces=[b.l,b.r].map(x=>x.split(':')[0]);
   assert.notEqual(faces[0],faces[1]);assert.ok(faces.includes(who));
   assert.ok(b.t.length>0&&b.t.length<=72);
  }
  assert.ok(encounterEnding(key,'win',cast,'다음').includes(story.win.text));
  assert.ok(encounterEnding(key,'wiped',cast,'다음').includes(story.lost.text));
  assert.equal(encounterEnding(key,'quit',cast,'다음'),'다음');
 }
});

test('수문장의 패배 후 공개와 재방문 대사를 구별한다',()=>{
 assert.equal(fieldOrder[17],'river');assert.equal(fieldOrder[31],'hunt');assert.equal(fieldOrder[51],'eclipse');
 assert.match(encounterEnding('river','win',{},''),/주인님/);
 assert.match(encounterEnding('river','win',{wins:{river:2}},''),/배는 묶어/);
 for(const id of ['road31','hunt','road33']){
  for(const {s,t} of openingLines(id,{}))assert.doesNotMatch(SPEAKERS[s].name+t,/서한비/);
 }
 assert.doesNotMatch(encounterEnding('hunt','wiped',{},''),/서한비/);
 assert.match(encounterEnding('hunt','win',{},''),/서한비/);
 assert.match(encounterEnding('hunt','win',{recruits:['seohanbi']},''),/함께 돌아가요/);
 assert.ok(openingLines('road33',{wins:{hunt:1}}).some(b=>b.s==='seohanbi'));
});

test('기본 편성에서 한 번만 말하며 소모된 체력과 난수·미출전 동료에 개입하지 않는다',()=>{
 for(const id of fieldOrder){
  const s=expedition(id),rng={...s.rng};
  const [a,b]=fieldStory(id).action;
  const turn=()=>{const events=[{kind:'round'}];exchange(s,events);return events.find(e=>e.kind==='talk')};
  assert.deepEqual(turn(),{kind:'talk',id:a.id,a:a.text,other:b.id,b:b.text});
  assert.notEqual(turn()?.a,a.text);
  const u=s.units[a.id];delete s.ledger['talk/'+id];u.hp=0;
  assert.notEqual(turn()?.a,a.text);
  assert.equal(u.hp,0);assert.deepEqual(s.rng,rng);
 }
});

test('초대장 동료 8명에게 레벨 대사와 습득 기술, 해당 초상만 배정한다',()=>{
 const quotes=new Set();
 for(const id of extraHeroes){
  const s=expedition('garden',{team:[id,'yeoni','luna'],recruits:[id]}),u=s.units[id];
  gain(s,u,200,[]);
  for(const e of s.levels){
   const html=growthCard(u,e);
   assert.ok(html.includes('portraits/'+badgeId(id)+'.webp'));
   assert.doesNotMatch(html,/undefined|NaN/);
   assert.equal(html.includes('습득'),e.level===3);
   quotes.add(html.split('</b>').at(-1));
  }
 }
 assert.equal(quotes.size,16);
});
