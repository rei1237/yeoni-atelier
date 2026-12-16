import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {MENU_ORDER} from '../src/data/menus.js';
import {treats} from '../src/game/garden-life.js';
import {ASSETS} from '../src/render/assets.js';
import {questions} from '../src/rpg/standby.js';
import {pioneers,extraHeroes} from '../src/rpg/crew.js';
import {expedition,replay,record} from '../src/rpg/battle.js';
import {raidName,weakness} from '../src/rpg/raiders.js';
import {ids} from '../src/rpg/fields.js';

test('카페 메뉴, 공방, 창가의 찻잔은 각각 고유한 투명 일러스트를 쓴다',()=>{
 const art='assets/illustrated/pantry/';
 const paths=[...MENU_ORDER.map(id=>ASSETS.icons[id].path),...Object.values(treats).map(([,id])=>art+id+'.webp'),art+'teatime.webp'];
 const hashes=paths.map(path=>{
  assert.ok(path.startsWith(art));
  const bytes=readFileSync(new URL('../'+path,import.meta.url));
  assert.equal(bytes.toString('ascii',8,16),'WEBPVP8X');
  assert.ok(bytes[20]&16);
  return createHash('sha256').update(bytes).digest('hex');
 });
 assert.equal(new Set(hashes).size,paths.length);
});
test('모든 출전 동료에게 두 가지 다른 대답과 반응이 있다',()=>{
 for(const id of [...pioneers,...extraHeroes]){
  const [q,a,b]=questions[id];
  assert.ok(q&&a[0]&&b[0]&&a[1]&&b[1]);
  assert.notEqual(a[0],b[0]);assert.notEqual(a[1],b[1]);
 }
});
test('전장과 재생에서 청토끼 부하의 역할을 이름에 포함하고 검은 호랑이의 정체를 지킨다',()=>{
 const prep={raid:1,traits:1,operation:1,front:1,pace:1,growth:1};
 for(const id of ids){
  const s=expedition(id,prep),copy=replay(record(s));
  for(const u of Object.values(s.units).filter(u=>u.enemy)){
   if(u.form==='blue_rabbit')assert.match(u.name,/ 청토끼$/);
   if(u.form==='seohanbi_tiger')assert.equal(u.name,'검은 호랑이');
   assert.equal(u.name,copy.units[u.id].name);
   assert.equal(weakness(u),weakness(copy.units[u.id]));
   assert.ok(weakness(u));
  }
 }
 assert.equal(raidName('guard'),'방패 청토끼');
 assert.equal(raidName('lurker'),'매복 청토끼');
});
