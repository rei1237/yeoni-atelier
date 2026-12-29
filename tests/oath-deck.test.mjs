import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {memoryStorage} from '../src/core/save.js';
import {expeditionKey} from '../src/rpg/bookmark.js';
import {expedition,record,replay} from '../src/rpg/battle.js';
import {newCareer,progress} from '../src/rpg/career.js';
import {fieldOrder} from '../src/rpg/episodes.js';
import {oathPortrait} from '../src/rpg/oath-view.js';
import {readChain} from '../src/rpg/oath.js';
import {deckBook,deckReward,deckGain,battleDeck,starterDeck,cardFor,deckBonus} from '../src/rpg/oath-deck.js';

const slotOf=kind=>['flame','tide','leaf'].indexOf(kind);
const bookCard=(p,id)=>deckBook(p).cards.find(c=>c.id===id);
const swap=(p,id,slot)=>progress(p,{type:'deck.swap',id,slot});
const upgrade=(p,id,level)=>progress(p,{type:'deck.upgrade',id,level});
const restore=(p,id,level)=>progress(p,{type:'deck.restore',id,level});
const completeCareer=()=>({
 ...newCareer(),wins:Object.fromEntries(fieldOrder.map(id=>[id,3])),
 stars:Object.fromEntries(fieldOrder.map(id=>[id,{objective:true}]))
});

test('52개 전장의 승리와 별 기록으로만 서약을 복원하고 18장 각각에 실제 원화를 연결한다',()=>{
 const initial=newCareer(),p=completeCareer(),full=deckBook(p);
 assert.deepEqual(battleDeck(initial),starterDeck());
 assert.equal(deckBook(initial).cards.filter(c=>c.owned).length,3);
 assert.equal(deckBook(initial).ink,0);
 assert.equal(full.earned,110+52);
 assert.equal(full.ink,full.earned);
 assert.equal(full.cards.length,18);
 assert.equal(new Set(full.cards.map(c=>c.name)).size,18);
 assert.equal(new Set(full.cards.map(c=>c.id)).size,18);
 const art=new Set();
 for(const c of full.cards){
  assert.ok(c.owned);
  const src=oathPortrait(c.actor,c.kind);
  assert.ok(existsSync(new URL('../'+src,import.meta.url)),src);
  art.add(src);
  if(c.field)assert.equal(deckReward(c.field).card.id,c.id);
  const next=swap(p,c.id,slotOf(c.kind));
  assert.equal(cardFor(battleDeck(next),c.kind).id,c.id);
 }
 assert.equal(art.size,18);
 assert.equal(fieldOrder.filter(id=>deckReward(id).card).length,15);
 assert.deepEqual(deckReward('unknown'),{ink:0,card:null});
 assert.deepEqual([deckReward('river').ink,deckReward('hunt').ink,deckReward('eclipse').ink],[4,4,4]);
});

test('승전과 별 셋 보상은 각각 한 번이며 패배·모의전·재도전에는 쌓이지 않는다',()=>{
 const start=newCareer(),field='road03';
 const win={field,result:'win',round:4,difficulty:0,operation:{kind:'cargo',safe:true}};
 const finish=(p,options)=>progress(p,{type:'win',state:{...win,...options}});
 assert.equal(finish(start,{result:'wiped'}),start);
 assert.equal(finish(start,{prep:{practice:1}}),start);
 const first=finish(start),again=finish(first),hard=finish(again,{difficulty:1}),last=finish(hard,{difficulty:2});
 assert.deepEqual(deckGain(start,first,field),{...deckReward(field),star:false});
 assert.deepEqual(deckGain(first,again,field),{ink:0,card:null,star:false});
 assert.deepEqual(deckGain(again,hard,field),{ink:1,card:null,star:true});
 assert.deepEqual(deckGain(hard,last,field),{ink:0,card:null,star:false});
 assert.deepEqual(deckGain(start,hard,field),{ink:3,card:deckReward(field).card,star:true});
 assert.equal(deckBook(last).ink,3);
 assert.equal(deckBook(last).cards.filter(c=>c.owned).length,4);
 assert.equal(last.ore,0);
 assert.equal(last.spent,0);
});

test('미보유 카드와 다른 문양은 거부하고 장착을 바꿔도 카드별 강화가 유지된다',()=>{
 const start=newCareer(),p={...start,wins:{garden:1}};
 assert.equal(swap(start,'porch',1),start);
 assert.equal(swap(p,'porch',0),p);
 assert.equal(swap(p,'__proto__',2),p);
 assert.equal(upgrade(p,'ember',0),p);
 assert.equal(upgrade(start,'wick',0),start);
 const q=upgrade(swap(p,'porch',1),'porch',0);
 assert.equal(deckBook(q).ink,0);
 assert.equal(upgrade(q,'porch',1),q);
 assert.equal(upgrade(q,'porch',0),q);
 const snapshot=battleDeck(q);
 const other=swap(q,'bellcup',1);
 assert.equal(cardFor(battleDeck(other),'tide').level,0);
 const back=swap(other,'porch',1);
 assert.equal(cardFor(battleDeck(back),'tide').level,1);
 assert.equal(deckBook(restore(back,'porch',1)).ink,2);
 assert.equal(cardFor(snapshot,'tide').level,1);
 assert.equal(bookCard(p,'porch').level,0);
 assert.equal(cardFor({version:0},'leaf'),null);
 assert.equal(cardFor(snapshot,'unknown'),null);
});

test('최대 +3, 비용 2·4·6과 재료 반환량이 일치하고 지난 명령으로 중복 강화·반환하지 않는다',()=>{
 let p=completeCareer();
 for(const [level,cost] of [2,4,6].entries()){
  const before=bookCard(p,'claw');
  assert.equal(before.cost,cost);
  const next=upgrade(p,'claw',level);
  assert.equal(deckBook(next).ink,deckBook(p).ink-cost);
  assert.equal(bookCard(next,'claw').text,before.next);
  assert.equal(upgrade(next,'claw',level),next);
  p=next;
 }
 assert.equal(bookCard(p,'claw').cost,0);
 assert.equal(bookCard(p,'claw').refund,12);
 assert.equal(upgrade(p,'claw',3),p);
 assert.equal(restore(p,'claw',2),p);
 const restored=restore(p,'claw',3);
 assert.equal(restore(restored,'claw',3),restored);
 assert.equal(restore(restored,'claw',0),restored);
 assert.equal(deckBook(restored).ink,162);
});

test('잘못 저장된 문양·미수집 카드·과다 강화는 출전 덱에 들어가지 않는다',()=>{
 const p={...newCareer(),wins:{garden:1},deck:{
  version:1,slots:['porch','mist','wick'],levels:{wick:3,bellcup:10,crescent:-1,mist:1}
 }};
 assert.equal(deckBook(p).ink,2);
 assert.deepEqual(battleDeck(p),starterDeck());
 const deck=starterDeck();
 deck.slots[1].level=4;
 assert.equal(cardFor(deck,'tide'),null);
 deck.slots[1]=deck.slots[0];
 assert.equal(cardFor(deck,'tide'),null);
});

test('청토끼 전투의 달물·홍련·잎새 미리보기는 강화한 달물의 보호만 한 번 더한다',()=>{
 const p={...newCareer(),wins:{garden:1}};
 const preview=career=>{
  const s=expedition('river',{oath:2,court:1,operation:1,raid:1,deck:battleDeck(career)});
  const before=structuredClone(s),chain=readChain(s,[1,3,2]);
  assert.deepEqual(s,before);
  assert.deepEqual(chain.cards.map(c=>c.kind),['tide','flame','leaf']);
  return chain;
 };
 const base=preview(p),boost=preview(upgrade(p,'bellcup',0)),other=preview(upgrade(p,'crescent',0));
 assert.equal(base.imprint.shield,2);
 assert.equal(boost.imprint.shield,3);
 assert.equal(boost.shield,base.shield+1);
 assert.deepEqual(base,other);
});

test('카드 18장의 조건 경계에서 첫 문양 한 장만 발동하고 각 강화가 미리보기와 일치한다',()=>{
 const p=completeCareer();
 function read(deck,kind,overrides={}){
  const {weak=true,last='tide',same=false,close=true,light=6,hp=5,bossHp=5}=overrides;
  const chain=[{id:'a',kind,close},{id:'b',kind:'flame'},{id:same?'a':'c',kind:last}];
  const s={prep:{deck},units:{a:{hp,maxHp:10}}};
  const deal={boss:{hp:bossHp,maxHp:10},distant:!close};
  return deckBonus(s,deal,chain,{light,broken:weak,rainbow:new Set(chain.map(c=>c.kind)).size===3});
 }
 const cases={
  wick:[{},{weak:false}],bellcup:[{last:'leaf'},{}],crescent:[{},{last:'flame'}],porch:[{},{close:false}],
  ember:[{},{close:false}],wheat:[{},{last:'flame'}],current:[{close:false},{}],beat:[{last:'flame'},{}],
  reed:[{last:'flame'},{}],mist:[{},{light:5}],ribbon:[{close:false},{}],lamp:[{hp:9},{hp:10}],
  rest:[{same:true},{}],claw:[{},{bossHp:6}],seed:[{same:true},{}],home:[{weak:false},{}],
  seal:[{},{same:true}],curtain:[{},{hp:6}]
 };
 const none={damage:0,shield:0,light:0,note:''};
 assert.deepEqual(read(undefined,'flame'),none);
 for(const {id,kind} of deckBook(p).cards){
  const [yes,no]=cases[id];
  let career=swap(p,id,slotOf(kind));
  for(let level=0;level<=3;level++){
   const deck=battleDeck(career),item=cardFor(deck,kind);
   const active=read(deck,kind,yes);
   assert.equal(item.level,level);
   assert.ok(active.damage+active.shield+active.light>0,id);
   assert.ok(active.note.includes(item.name)&&active.note.includes(item.bonus),id);
   assert.deepEqual(read(deck,kind,no),none,id);
   if(level<3)career=upgrade(career,id,level);
  }
 }
});

test('진행 중이던 전투는 그대로 열고 새 출전부터 서약 덱을 고정한다',async t=>{
 const storage=memoryStorage();
 for(const [key,value] of Object.entries({localStorage:storage,matchMedia:()=>({matches:false})})){
  const original=Object.getOwnPropertyDescriptor(globalThis,key);
  t.after(()=>{if(original)Object.defineProperty(globalThis,key,original);else delete globalThis[key]});
  Object.defineProperty(globalThis,key,{configurable:true,value});
 }
 const old=expedition('river',{oath:2,court:1,operation:1,raid:1});
 const career={...newCareer(),wins:{garden:1}};
 const previous=JSON.stringify({career,profile:null,run:record(old)});
 storage.setItem(expeditionKey,previous);
 const session=await import('../src/rpg/save4.js');
 assert.equal(session.unavailable,false);
 assert.deepEqual(session.savedRun(),old);
 assert.equal(storage.getItem(expeditionKey),previous);
 const s=session.make('road02');
 assert.equal(s.prep.oath,2);
 assert.equal(s.prep.court,1);
 assert.equal(s.prep.deck.version,1);
 session.save(s);
 session.update({type:'deck.swap',id:'porch',slot:1});
 session.update({type:'deck.upgrade',id:'porch',level:0});
 const saved=JSON.parse(storage.getItem(expeditionKey));
 assert.deepEqual(replay(saved.run),s);
 assert.deepEqual(saved.run.prep.deck,starterDeck());
 assert.equal(cardFor(battleDeck(saved.career),'tide').level,1);
 assert.equal(cardFor(session.make('road02').prep.deck,'tide').id,'porch');
});
