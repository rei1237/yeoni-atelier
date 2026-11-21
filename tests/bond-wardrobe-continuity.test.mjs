import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/game/state.js';
import { dispatch } from '../src/game/engine.js';
import { serialize, deserialize } from '../src/core/save.js';
import { BOND_IDS } from '../src/data/bonds.js';
import { bondQuestion } from '../src/data/bond-dialogues.js';
import { OUTFITS } from '../src/data/outfits.js';
import { BOND_STORIES } from '../src/story/bonds.js';
import { authoredCastBondStory } from '../src/story/cast-bond-scenes.js';
import { sheetHtml } from '../src/ui/sheets.js';
import { dressroomSheet } from '../src/ui/dressroom.js';

test('11명에게 각기 다른 네 장이 순서대로 있고 마지막 장을 읽은 동료만 후일담을 말한다', () => {
  const state = createGame(), seenNotes = new Set();
  for (const who of BOND_IDS) {
    state.roster[who] ??= {usableFrom:1};
    state.bondRank[who] = 10;
    const before = bondQuestion(state, who);
    for (let tier = 1; tier <= 4; tier++) {
      const chapter = BOND_STORIES[who]?.[tier - 1] ?? authoredCastBondStory(who, tier);
      assert.equal(chapter.at(-1).s, 'sys');
      const note = chapter.at(-2);
      assert.equal(note.s, 'nar');
      assert.ok(note.t && !seenNotes.has(note.t));
      seenNotes.add(note.t);
    }
    state.ledger.story[`bond:${who}:4`] = true;
    const after = bondQuestion(deserialize(serialize(state)).state, who);
    assert.notEqual(before.question, after.question, who);
    assert.deepEqual(after.answers.map(a=>a.gain).sort((a,b)=>a-b), [2,6,12]);
  }
  assert.equal(seenNotes.size, 44);
});

test('영입 전 서한비는 옛 저장에 마지막 장 기록이 있어도 후일담과 다시 읽기를 노출하지 않는다', () => {
  const s=createGame();
  s.huntUnlocked=true; s.ledger.story['hanbi:30']=true;
  s.bondRank.seohanbi=10; s.ledger.story['bond:seohanbi:4']=true;
  const q=bondQuestion(s,'seohanbi');
  assert.doesNotMatch([q.title,q.intro,q.question,...q.answers.map(a=>a.response)].join(' '), /서한비|돌아온 우산/);
  const card=sheetHtml(s,{sheet:{kind:'companions'},companionId:'seohanbi'});
  assert.doesNotMatch(card,/이야기 다시 읽기/);
});

test('꿀벌 재킷은 준비 중 미리 보고 한 번만 사며, 복원 후 기존 옷과 새 옷을 번갈아 입는다', () => {
  const id='honey_velvet', cost=OUTFITS[id].unlock.cost;
  let s=createGame(); s.hostbar.open=true; s.gold=cost-1;
  const buy=()=>dispatch(s,{type:'outfit.unlock',id});
  const wear=(itemId,who='neo')=>dispatch(s,{type:'outfit.equip',who,slot:'outfit',itemId});
  const ui=dressroomSheet(s,{dressPreview:id});
  assert.match(ui,/neo@honey_velvet.webp/);
  assert.match(ui,/꿀벌 벨벳 재킷/);
  assert.ok(!buy().ok && !wear(id).ok);
  assert.equal(s.gold,cost-1);
  s.gold=cost+5;
  assert.ok(buy().ok && wear(id).ok);
  assert.ok(!wear(id,'yeoni').ok);
  s=deserialize(serialize(s)).state;
  assert.equal(s.outfits.equipped.neo.outfit,id);
  assert.ok(!buy().ok);
  assert.equal(s.gold,5);
  assert.equal(s.outfits.owned.filter(x=>x===id).length,1);
  assert.ok(wear('vest_night').ok && wear(id).ok);
});
