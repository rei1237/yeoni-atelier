import {legacyShiftShow} from './fixtures/legacy-shift-show.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {deserialize,serialize} from '../src/core/save.js';
import {dispatch,tick} from '../src/game/engine.js';
import {createHostDemo} from '../src/game/host-demo.js';
import {buildGrid,tableGeometry,validateLayout} from '../src/game/space.js';
import {AREAS,cafeLayout} from '../src/data/layout.js';
import {stagePositions} from '../src/render/stage-positions.js';
import {tightSeating} from '../src/render/seat-spacing.js';
import {customerPose} from '../src/render/customer-pose.js';
import {anchorCell} from '../src/ui/cafe-talk.js';
import {cellToPx} from '../src/render/cafe-view.js';
import {tableAtTap,tableBadgesHtml} from '../src/ui/table-ui.js';

const fixture=readFileSync(new URL('./fixtures/crowded-seats.json',import.meta.url),'utf8');
const cmd=(s,type,data={})=>{const r=dispatch(s,{type,...data});assert.ok(r.ok,r.reason);return r;};

test('혼잡 카페의 22명은 각자 의자 중심에 앉고 주문·터치·복원이 그 테이블에 연결된다',()=>{
  const s=deserialize(fixture).state,tables=s.tables,guests=Object.values(s.customers);
  assert.equal(tables.length,24);
  assert.equal(new Set(tables.map(t=>t.table.y)).size,6);
  assert.equal(guests.length,22);
  assert.equal(new Set(tables.map(t=>t.chairUid)).size,24);
  assert.ok(validateLayout(s.interior.furniture,s.interior.areas,cafeLayout(s)).ok);
  const view={w:800,h:1000,ox:30,oy:70,tile:36};
  for(const c of guests){
    const t=tables.find(t=>t.no===c.tableNo);
    assert.equal(t.customerId,c.id);
    assert.equal(s.visits[c.visitId].tableNo,t.no);
    assert.deepEqual([c.x,c.y],[t.chair.x+.5,t.chair.y+.5]);
    assert.ok(customerPose(s,c,true).seated);
    assert.equal(anchorCell(s,'c:'+c.id).seated,true);
    const away={...c,x:c.x+1,checkoutWaiting:true,state:'checkout'};
    assert.ok(!customerPose(s,away).seated);
    const p=cellToPx(view,t.table.x+.5,t.table.y+.5);
    assert.equal(tableAtTap(tables,view,p.x,p.y,24),t.no);
  }
  const html=tableBadgesHtml(s,view);
  const badges=[...html.matchAll(/data-key="badge-(\d+)"[^>]+data-no="(\d+)"[^>]+left:([\d.]+)px/g)];
  assert.ok(badges.length>5);
  for(const [,key,no,left] of badges){
    assert.equal(key,no);
    assert.equal(+left,cellToPx(view,tables.find(t=>t.no===+no).table.x+.5,0).x);
  }
  assert.deepEqual(deserialize(serialize(s)).state.tables,tables);
});

test('옆 상판을 가린 터치 영역·의자 폭은 바로 이웃한 두 좌석만 보정한다',()=>{
  const furniture=['table','chair'].flatMap((defId,y)=>[1,2,6].map(x=>({uid:defId+x,defId,x,y,rot:0})));
  const tight=tightSeating(furniture);
  assert.deepEqual([...tight.chairs],['chair1','chair2']);
  assert.deepEqual([...tight.tables],['table1','table2']);
  const tables=[1,2,6].map(x=>({no:x,table:{x,y:0}})),v={ox:0,oy:0,tile:18};
  assert.equal(tableAtTap(tables,v,27,9,2),1);
  assert.equal(tableAtTap(tables,v,44,9,1),2);
  furniture[1].x=4;
  assert.equal(tightSeating(furniture,true).tables.size,0);
});

test('혼잡한 실내 가구는 그대로 두고 공연자와 말풍선은 외부로 분리한다',()=>{
 const s=deserialize(fixture).state;s.outdoor.terraceLevel=1;
 const before=structuredClone(s.interior.furniture);
 cmd(s,'resume');legacyShiftShow(s);
 const lineup=stagePositions(s);assert.equal(Object.keys(lineup).length,5);
 for(const [id,p]of Object.entries(lineup)){assert.ok(p.x>0&&p.x<1&&p.y>0&&p.y<1);assert.equal(anchorCell(s,id),null);}
 assert.deepEqual(s.interior.furniture,before);
 const restored=deserialize(serialize(s)).state;assert.deepEqual(stagePositions(restored),lineup);
 cmd(restored,'resume');tick(restored,30000);assert.equal(stagePositions(restored),null);
 assert.equal(anchorCell(restored,'neo').x,restored.staff.neo.x);
});

test('붙어 있는 상판·의자 사본에서 추천·선택 취소·전체 취소·적용을 거쳐 실제 좌석을 바꾼다',()=>{
  const s=createHostDemo();s.gold=1e8;s.interior.areas=AREAS.filter(a=>!a.branchMin).map(a=>a.id);
  const table=cmd(s,'expand.table').uid;
  const chair=cmd(s,'expand.decor',{defId:'chair'}).uid;
  cmd(s,'interior.begin');
  cmd(s,'interior.place',{uid:table,x:3,y:4});
  cmd(s,'interior.place',{uid:chair,x:3,y:5});
  cmd(s,'interior.apply');
  const before=structuredClone(s.interior.furniture);
  function rearrange(){
    cmd(s,'interior.begin');
    cmd(s,'interior.pick',{uid:table});
    const spot=cmd(s,'interior.suggest',{uid:table});
    assert.ok(before.filter(f=>f.tableNo&&f.uid!==table&&f.x!=null).every(f=>Math.abs(f.x-spot.x)>=3||Math.abs(f.y-spot.y)>=3));
    cmd(s,'interior.confirmItem');
    cmd(s,'interior.pick',{uid:chair});
    cmd(s,'interior.suggest',{uid:chair});
    cmd(s,'interior.cancelItem');
    assert.equal(s.interior.draft.furniture.find(f=>f.uid===chair).x,3);
    cmd(s,'interior.suggest',{uid:chair});
    cmd(s,'interior.confirmItem');
    assert.deepEqual(s.interior.furniture,before);
  }
  rearrange();cmd(s,'interior.cancel');assert.deepEqual(s.interior.furniture,before);
  rearrange();cmd(s,'interior.apply');
  const r=deserialize(serialize(s)).state,list=r.interior.furniture,t=list.find(f=>f.uid===table);
  assert.equal(tableGeometry(buildGrid(list,r.interior.areas,cafeLayout(r)),t).chairUid,chair);
  assert.deepEqual(list.filter(f=>![table,chair].includes(f.uid)),before.filter(f=>![table,chair].includes(f.uid)));
});
