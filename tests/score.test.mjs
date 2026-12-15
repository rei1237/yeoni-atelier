import test from 'node:test';
import assert from 'node:assert/strict';
import {themeFor,compose,interval} from '../src/audio/score-notes.js';
import {effects,battleSound,cafeEffect} from '../src/audio/score-fx.js';
import {mixSettings,scoreControls,scoreStatus} from '../src/audio/score.js';
import {ids} from '../src/rpg/fields.js';

test('8전장은 일반·강적·흑월 악보를 쓰며 재도전과 철수를 구분한다',()=>{
 assert.equal(ids.length,8);
 for(const id of ids){
  assert.equal(themeFor(id),id==='eclipse'?'eclipse':['hunt','mine','keep'].includes(id)?'boss':'battle');
  assert.equal(themeFor(id,'win'),'victory');
  assert.equal(themeFor(id,'lose'),'defeat');
  assert.equal(themeFor(id,'quit'),'defeat');
 }
 assert.equal(themeFor('preparation'),'journey');
 assert.equal(scoreStatus().context,'locked');
});
test('원정 소리는 예전 효과음 끄기와 독립적인 세 음량을 복원한다',()=>{
 assert.equal(mixSettings(null,true).sfx,0);
 assert.deepEqual(mixSettings({music:.3,air:-1,sfx:1.9,mute:true},true),{music:.3,air:0,sfx:1,mute:true});
 assert.deepEqual(mixSettings({music:null,air:NaN,sfx:'0',mute:'false'}),mixSettings());
 for(const key of ['music','air','sfx','mute'])assert.match(scoreControls(),new RegExp('data-score="'+key+'"'));
});
test('17개 장면마다 두 악절을 연주하며 음악용 난수나 프레임 타이밍에 의존하지 않는다',()=>{
 const arrangements=new Set();
 for(const id of ['title','prologue','anomaly','cafe','shift','farm','pursuit','pursuitBoss','siege','journey','camp','battle','boss','eclipse','victory','defeat','return']){
  const events=[];
  for(let step=0;step<128;step++)compose(id,step,step*interval(id),(...event)=>events.push(event));
  assert.ok(events.length>8,id);
  for(const [kind,hz,level,len,start] of events){
   assert.ok(kind&&hz>20&&hz<10000&&level>0&&level<=.24&&len>0&&len<12&&start>=0,id);
  }
  arrangements.add(JSON.stringify(events));
 }
 assert.equal(arrangements.size,17);
});
test('실제 농장 이벤트와 전투 명령의 음색은 결과에 따라 다르다',()=>{
 for(const [type,expected] of [['enter','door'],['cookStart','pour'],['served','cup'],['order','paper']])assert.equal(cafeEffect({type}),expected);
 for(const kind of ['plant','water','harvest'])assert.equal(cafeEffect({type:'farmAction',kind}),kind);
 for(const kind of ['move','hit','miss','shield','heal','enemy','gate','level','rewind'])assert.ok(effects[battleSound({kind})]);
 assert.equal(new Set(['yeoni','luna','neo','yun'].map(id=>battleSound({kind:'hit',id}))).size,4);
 assert.equal(battleSound({kind:'action',action:'attack',rank:1}),'ultimate');
 assert.equal(battleSound({kind:'action',action:'attack',rank:0}),'windup');
 assert.equal(battleSound({kind:'action',action:'wait'}),'guard');
 for(const rows of Object.values(effects))for(const [,hz,level,len,delay=0] of rows)
  assert.ok(hz>=30&&level>0&&level<=.25&&len>0&&delay>=0);
});
