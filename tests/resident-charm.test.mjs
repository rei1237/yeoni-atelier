import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {TAROT} from '../src/data/fortune.js';
import {createGame} from '../src/game/state.js';
import {dispatch} from '../src/game/engine.js';
import {charmToday,charmFor} from '../src/game/fortune-charm.js';
import {deserialize,serialize} from '../src/core/save.js';
import {expedition,replay,record,step} from '../src/rpg/battle.js';
import {fieldOrder} from '../src/rpg/episodes.js';
import {request,lettersFor,receiptKey} from '../src/rpg/requests.js';
import {portraitSource} from '../src/rpg/residents.js';
import {conversation} from '../src/rpg/standby.js';
import {roadTalk} from '../src/rpg/road-talk.js';
import {residentPost} from '../src/ui/resident-post.js';
import * as board from '../src/rpg/requests.js';

const day='2026-12-18',choose={type:'fortune.charm',day,index:19};
test('의뢰마다 다른 첫 대사와 편성 확인, 지역별 후일담은 정산한 편지에서만 열린다',()=>{
 const s=createGame({dev:true}),opening=new Set();
 assert.equal(residentPost(s,board),'');
 for(const [i,id] of fieldOrder.entries()){
  const team=['luna','neo','yeoni'];
  const lines=roadTalk(i+1,team);
  assert.equal(lines.length,2);
  const [[a,question],[b,answer]]=lines;
  assert.ok(a!==b&&question&&answer);
  opening.add(question);
  assert.deepEqual(roadTalk(i+1,team.filter(k=>k!==a)),[]);
  s.ledger.rewards[receiptKey(id)]={gold:request(id).gold};
 }
 assert.equal(opening.size,52);
 const before=structuredClone(s),html=residentPost(s,board);
 assert.equal(html.match(/class="district-mail"/g).length,4);
 assert.equal(html.match(/class="afterword"/g).length,24);
 assert.deepEqual(s,before);
});
test('운세 수첩 해금과 준비 시간, 하루 한 번, 날짜 경계 및 저장 범위를 지킨다',()=>{
 const s=createGame({dev:true});
 assert.equal(dispatch(s,choose).ok,false);
 s.ledger.story['ev:fortune']=true;
 for(const extra of [{paused:true},{activity:{}},{mode:'shift'},{meta:{devData:false}},{interior:{draft:{}}}]){
  assert.equal(dispatch({...s,...extra},choose).ok,false);
 }
 for(const bad of [{day:'2026-02-30'},{index:-1},{index:22},{index:1.1}])assert.equal(dispatch(s,{...choose,...bad}).ok,false);
 assert.equal(s.fortuneCharm,undefined);
 assert.ok(dispatch(s,choose).ok);
 const saved=deserialize(serialize(s)).state;
 assert.deepEqual(saved.fortuneCharm,{day,id:'light'});
 assert.equal(dispatch(saved,{...choose,index:17}).ok,false);
 assert.equal(dispatch(saved,{...choose,day:'2026-12-17'}).ok,false);
 assert.equal(charmToday(saved,day).atk,1);
 assert.equal(charmToday(saved,'2026-12-19'),null);
 assert.ok(dispatch(saved,{...choose,day:'2026-12-19',index:17}).ok);
 assert.equal(charmToday(saved,'2026-12-19').crit,5);
});

const prep={front:1,operation:1,raid:1,growth:1,traits:1,storyCrew:true,pace:1,campaign:1,pincer:1,pressure:1,moonRank:2,blessing:2};
test('대아르카나 22장 모두 아군에만 적용되고 첫 턴 이동은 축복과 함께 만료된다',()=>{
 const base=expedition('garden',prep),ids=new Set();
 assert.equal(TAROT.length,22);
 for(const index of TAROT.keys()){
  const s=createGame({dev:true});s.ledger.story['ev:fortune']=true;
  assert.ok(dispatch(s,{...choose,index}).ok);
  const charm=s.fortuneCharm.id,effect=charmFor(index);
  if(ids.has(charm))continue;
  ids.add(charm);
  const battle=expedition('garden',{...prep,charm});
  for(const u of Object.values(battle.units)){
   const prior=base.units[u.id];
   if(u.enemy){assert.deepEqual(u,prior);continue}
   for(const k of ['hp','atk','crit','move'])assert.equal(u[k],prior[k]+(effect[k]||0));
   assert.equal(u.hp,u.maxHp);
  }
  const next=step(battle,{type:'end',revision:battle.revision}).state;
  for(const u of Object.values(next.units).filter(u=>!u.enemy))assert.equal(u.move,base.units[u.id].move-1);
  assert.deepEqual(replay(record(next)),next);
 }
 assert.equal(ids.size,6);
});

test('52개 의뢰의 목표·초상·답장이 갖춰지고 실제 정산된 의뢰만 다시 보인다',()=>{
 const s=createGame({dev:true}),letters=new Set();
 assert.deepEqual(lettersFor(s),[]);
 for(const [i,id] of fieldOrder.entries()){
  const q=request(id);
  assert.ok(q.client&&q.reason&&q.thanks&&q.goal);
  assert.doesNotMatch(q.goal,/undefined|null/);
  assert.equal(i+1,q.number);
  assert.ok(existsSync(new URL('../assets/illustrated/'+portraitSource(q.face)+'.webp',import.meta.url)),id);
  letters.add(q.thanks);
 }
 assert.equal(letters.size,52);
 for(const id of ['garden','road02'])s.ledger.rewards[receiptKey(id)]={gold:request(id).gold};
 assert.deepEqual(lettersFor(s).map(q=>q.id),['road02','garden']);
 for(const id of ['neo','luna','yeoni']){
  const qs=[1,13,25,39].map(n=>conversation(id,n));
  assert.equal(new Set(qs.map(([line])=>line)).size,4);
  for(const [,a,b] of qs)assert.ok(a[0]&&a[1]&&b[0]&&b[1]);
 }
});
