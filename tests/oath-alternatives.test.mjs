import test from 'node:test';
import assert from 'node:assert/strict';
import {fieldOrder} from '../src/rpg/episodes.js';
import {deckBook} from '../src/rpg/oath-deck.js';
import {deckAlternative,oathAlbum} from '../src/rpg/oath-book.js';

// 수첩의 보유 목록과 마크업만 비교하며 전투·저장 명령은 실행하지 않는다.
const careerBefore=n=>({wins:Object.fromEntries(fieldOrder.slice(0,n-1).map(field=>[field,3]))});
const lateDeck={version:1,slots:['beat','mist','wheat'],levels:{beat:3,mist:3,wheat:3}};

test('52곳 모두 현재 문양의 보유 카드만 비교하고 대안이 없으면 비교를 숨긴다',()=>{
 for(const [i,field] of fieldOrder.entries()){
  const book=deckBook(careerBefore(i+1));
  for(const id of book.slots){
   const {kind}=book.cards.find(c=>c.id===id);
   const plan=deckAlternative(book,kind,field);
   const html=oathAlbum(book,id,{field});
   const other=book.cards.filter(c=>c.owned&&c.kind===kind&&c.id!==id);
   if(!other.length){
    assert.equal(plan,null);
    assert.doesNotMatch(html,/data-compare=/);
    continue;
   }
   assert.ok(other.includes(plan.card));
   assert.ok(plan.mission.startsWith(i+1+'전 '));
   assert.ok(html.includes(plan.reason));
   assert.ok(html.includes('data-compare="'+plan.card.id+'"'));
   assert.equal(html.match(/data-card=/g).length,6);
  }
 }
});

test('33~44전 수송·구출·방어에서 같은 덱을 고정해도 문양별 대안은 바뀐다',()=>{
 const choices={flame:new Set(),tide:new Set(),leaf:new Set()};
 for(let n=33;n<=44;n++){
  const field=fieldOrder[n-1],book=deckBook({...careerBefore(n),deck:lateDeck});
  for(const kind of Object.keys(choices))choices[kind].add(deckAlternative(book,kind,field).card.id);
 }
 for(const set of Object.values(choices))assert.ok(set.size>=3);
});

test('비교는 원래 덱을 유지하고 직접 바꾼 다음에도 수첩을 닫기 전까지 비교 대상을 유지한다',()=>{
 const field='road44',career=careerBefore(44),book=deckBook({...career,deck:lateDeck});
 const before=structuredClone(book),opening=book.slots;
 const active=book.cards.find(c=>c.id===opening[0]);
 const {card}=deckAlternative(book,'flame',field);
 assert.equal(card.id,'seal');
 const viewed=oathAlbum(book,card.id,{field,opening});
 assert.ok(viewed.includes(active.text)&&viewed.includes(card.bonus));
 assert.match(viewed,/data-compare="beat".*\n.*현재 카드/);
 assert.match(viewed,/data-do="swap" >홍련에 편성/);
 assert.deepEqual(book,before);
 const changed=deckBook({...career,deck:{...lateDeck,slots:['seal','mist','wheat']}});
 const after=oathAlbum(changed,'seal',{field,opening});
 assert.match(after,/data-compare="beat".*\n.*이전 카드/);
 assert.match(after,/data-do="swap" disabled/);
 assert.doesNotMatch(oathAlbum(changed,'seal',{field:'unknown'}),/data-compare=/);
});
