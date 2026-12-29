import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fieldOrder} from '../src/rpg/episodes.js';
import {deckBook} from '../src/rpg/oath-deck.js';
import {oathPortrait} from '../src/rpg/oath-view.js';
import {deckLoot,oathAlbum,oathSpoils} from '../src/rpg/oath-book.js';
import {newCareer,progress} from '../src/rpg/career.js';

test('카드 수첩은 미수집 카드의 획득처와 효과를 공개하고 동료 원화는 감춘다',()=>{
 const book=deckBook(newCareer());
 const locked=book.cards.find(c=>!c.owned&&c.actor==='seohanbi');
 const html=oathAlbum(book,locked.id);
 assert.ok(html.includes(locked.source)&&html.includes(locked.when)&&html.includes(locked.bonus));
 assert.ok(!html.includes(oathPortrait(locked.actor,locked.kind)));
 assert.doesNotMatch(html,/data-do="(upgrade|swap|restore)"/);
 assert.match(oathAlbum(book),/data-do="upgrade" disabled/);
 assert.equal(oathAlbum(book,'<script>'),oathAlbum(book));
 assert.match(oathAlbum(book,book.slots[0],{message:'<저장 실패>'}),/&lt;저장 실패&gt;/);
});

test('모든 문양의 카드 원화가 존재하고 편성, 강화 전후, 초기화 수치가 장부와 같다',()=>{
 let career={...newCareer(),wins:Object.fromEntries(fieldOrder.map(k=>[k,1]))};
 const book=deckBook(career);
 for(const c of book.cards){
  const image=oathPortrait(c.actor,c.kind);
  assert.ok(existsSync(new URL('../'+image,import.meta.url)),image);
  const html=oathAlbum(book,c.id);
  assert.ok(html.includes(image)&&html.includes(c.source));
  assert.ok(html.includes(c.bonus)&&html.includes(c.nextBonus));
  assert.match(html,/data-do="upgrade" >/);
  assert.equal(html.includes('data-do="swap" disabled'),book.slots.includes(c.id));
  assert.equal(html.match(/data-card=/g).length,book.cards.filter(v=>v.kind===c.kind).length);
 }
 const id=book.slots[0];
 for(let level=0;level<3;level++)career=progress(career,{type:'deck.upgrade',id,level});
 const upgraded=deckBook(career);
 assert.match(oathAlbum(upgraded,id),/data-do="upgrade" disabled>강화 완료/);
 assert.match(oathAlbum(upgraded,id,{confirm:true}),/data-do="restore">달잉크 12 돌려받기/);
 assert.match(oathAlbum(upgraded,id,{resume:true}),/새로 출전할 때/);
});

test('획득 링크는 새 카드로 이어지고 같은 승리나 별 셋을 두 번 표시하지 않는다',()=>{
 const before=newCareer(),first={...before,wins:{garden:1}};
 const three={...first,wins:{garden:2},stars:{garden:{objective:true}}};
 assert.match(deckLoot('garden'),/달잉크 \+2.*문간의 등불/);
 const reward=oathSpoils(first,'garden',before);
 assert.match(reward,/open=deck&amp;card=porch/);
 assert.match(reward,/문간의 등불.*달잉크 \+2/);
 assert.match(oathSpoils(three,'garden',before),/달잉크 \+3/);
 const late=oathSpoils(three,'garden',first);
 assert.match(late,/별 셋 보상 · 달잉크 \+1/);
 assert.doesNotMatch(late,/새 카드|card=porch/);
 assert.equal(oathSpoils(three,'garden',three),'');
});
