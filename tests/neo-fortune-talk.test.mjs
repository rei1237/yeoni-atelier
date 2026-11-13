import test from 'node:test';
import assert from 'node:assert/strict';
import { quietShift, seat } from './helpers.mjs';
import { dispatch, tick } from '../src/game/engine.js';
import { serialize, deserialize } from '../src/core/save.js';
import { neoFortuneLine } from '../src/data/neo-fortunes.js';
import { sheetHtml } from '../src/ui/sheets.js';
import { hostActivity } from '../src/ui/table-ui.js';
import { newTalk, sayTalk, stepTalk } from '../src/ui/cafe-talk.js';

test('네오가 지명석에 도착한 뒤 세 마디를 순서대로 한다. 도중에 이어해도 반복하지 않는다',()=>{
  let s=quietShift();
  const {vid,tableNo}=seat(s), v=s.visits[vid], heard=[];
  assert.ok(dispatch(s,{type:'nomination.accept',tableNo}).ok);
  assert.equal(hostActivity(s,v),'네오 기다리는 중');
  let restored=false;
  while(s.shift.elapsedMs<v.endAt){
    for(const ev of tick(s,100).filter(e=>e.type==='neoFortune')){
      assert.equal(hostActivity(s,s.visits[vid]),'네오 접대 중');
      assert.equal(ev.visitId,vid);
      assert.equal(ev.line,neoFortuneLine(v,heard.length));
      assert.ok(sheetHtml(s,{sheet:{kind:'table',no:tableNo}}).includes(ev.line));
      heard.push(s.shift.elapsedMs);
    }
    if(heard.length===1&&!restored){
      const saved=deserialize(serialize(s));assert.ok(saved.ok);s=saved.state;
      assert.deepEqual(tick(s,30000),[]);assert.ok(dispatch(s,{type:'resume'}).ok);restored=true;
    }
  }
  assert.equal(heard.length,3);
  assert.deepEqual(heard.slice(1).map((t,i)=>t-heard[i]),[20000,20000]);
  assert.ok(s.visits[vid].settled);
  assert.equal(tick(s,4000).some(e=>e.type==='neoFortune'),false);
});

test('상담 여섯 주제는 서로 다른 열여덟 마디이며, 지난 방문 말풍선은 다음 손님에게 따라가지 않는다',()=>{
  const lines=Array.from({length:6},(_,i)=>[0,1,2].map(part=>neoFortuneLine({id:'visit-9-'+i},part))).flat();
  assert.equal(new Set(lines).size,18);assert.ok(lines.every(line=>typeof line==='string'&&line.length>0));
  const s=quietShift(),{vid,tableNo}=seat(s);assert.ok(dispatch(s,{type:'nomination.accept',tableNo}).ok);
  tick(s,10000);
  const talk=newTalk();sayTalk(talk,s,'neo',lines[0],0,vid);
  assert.equal(stepTalk(talk,s,4000)[0].line,lines[0]);
  tick(s,55000);
  assert.deepEqual(stepTalk(talk,s,4001),[]);
});
