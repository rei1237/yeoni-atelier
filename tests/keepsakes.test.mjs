import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {starPanel} from '../src/rpg/stars-view.js';
import {keepsakes,keepsakePages} from '../src/rpg/keepsakes.js';
import {fieldOrder} from '../src/rpg/episodes.js';
import {cafeCareer,receiptKey} from '../src/rpg/requests.js';

test('새 카페의 앨범은 내용을 미리 공개하지 않고 마친 영업만 읽는다',()=>{
 const career={wins:{}};
 const empty=keepsakes(null,career);
 assert.equal(empty.count,0);
 assert.equal(empty.cards.length,8);
 assert.ok(!keepsakePages(empty).includes(empty.cards[0].line));
 const state={stats:{shiftsCompleted:1},guestStamps:{friends:4,warm:0}};
 const snapshot=structuredClone(state);
 const book=keepsakes(state,career);
 assert.equal(book.count,1);
 assert.equal(book.cards[1].goals[0].value,1);
 assert.ok(keepsakePages(book).includes(empty.cards[0].line));
 assert.deepEqual(state,snapshot);
 for(const card of book.cards)assert.ok(existsSync(new URL('../'+card.art+'.webp',import.meta.url)),card.art);
});

test('농장과 사냥, 공연, 카페의 영수증과 원정 별을 조합해 추억 여덟 장을 연다',()=>{
 const rewards=Object.fromEntries(fieldOrder.map(id=>[receiptKey(id),{gold:1}]));
 rewards['moonwalk:neo:1']={day:1};
 const state={stats:{shiftsCompleted:4},ledger:{rewards},guestStamps:{friends:1,shelf:1,warm:1},
  farm:{journal:{found:{a:1,b:1,c:1},cards:{a:1}}},encores:{concert:{marks:[true]}}};
 const career={wins:Object.fromEntries(fieldOrder.map(id=>[id,3])),stars:Object.fromEntries(fieldOrder.map(id=>[id,{objective:true,best:5}]))};
 const snapshot=structuredClone({state,career});
 assert.equal(keepsakes(state,career).count,8);
 assert.deepEqual({state,career},snapshot);
 delete rewards[receiptKey('garden')];
 const missing=keepsakes(state,career);
 assert.equal(missing.count,7);
 assert.equal(missing.cards[6].open,false);
 delete career.stars.garden;
 assert.equal(keepsakes(state,career).cards[7].open,false);
});

test('이전 승리 기록은 난이도만 소급하며 읽을 수 없는 저장에 점수를 만들지 않는다',()=>{
 const career={wins:{garden:2}};
 const old=starPanel(career,'garden',{result:'win',field:'garden',difficulty:1});
 assert.ok(old.includes('별 세 개 중 2개'));
 assert.doesNotMatch(old,/이번 전투|신기록|최단/);
 assert.deepEqual(cafeCareer({getItem:()=>'{'}),{wins:{}});
 assert.deepEqual(cafeCareer({getItem:()=>JSON.stringify({career})}),career);
});
