import test from 'node:test';
import assert from 'node:assert/strict';
import {campaignIds,ids,fields,areaOf} from '../src/rpg/fields.js';
import {canVisit,nextBattle,chapterOf,district} from '../src/rpg/road.js';
import {episode} from '../src/rpg/episodes.js';
import {expedition,record,replay} from '../src/rpg/battle.js';
import {themeFor} from '../src/audio/score-notes.js';

test('기존 전장 키 여덟 개를 포함한 52개 이야기를 3개 난이도로 재현한다',()=>{
 const maps=new Set(),wins={};
 assert.equal(ids.length,8);assert.equal(new Set(campaignIds).size,52);
 assert.deepEqual([18,32,52].map(n=>campaignIds[n-1]),['river','hunt','eclipse']);
 for(const id of campaignIds){
  const {number,title,summary}=episode(id);
  assert.ok(title&&summary);
  assert.equal(chapterOf(number),areaOf(id));
  assert.equal(nextBattle(wins),id);
  assert.ok(canVisit(id,wins));
  if(number<52)assert.equal(canVisit(campaignIds[number],wins),false);
  assert.ok(ids.includes(district(id)));
  if(id.startsWith('road'))assert.equal(themeFor(id),'battle');
  for(const difficulty of [0,1,2]){
   const s=expedition(id,{difficulty});
   assert.equal(Object.keys(s.board).length,fields[id][2]*fields[id][3]);
   assert.deepEqual(replay(record(s)),s);
   if(!difficulty)maps.add(JSON.stringify(s.board));
  }
  wins[id]=1;
 }
 assert.equal(maps.size,52);assert.equal(nextBattle(wins),undefined);
 assert.equal(nextBattle({garden:2,keep:1}),'road02');
});
