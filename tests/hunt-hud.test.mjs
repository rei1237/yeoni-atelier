import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {dispatch} from '../src/game/engine.js';
import {topbarHtml,panelHtml,huntFullscreenEnds} from '../src/ui/hud.js';

test('사냥 상단은 실제 체력·원정 경험치·획득량을 읽고 상태를 변경하지 않는다',()=>{
 const s=createGame();s.huntUnlocked=true;assert.ok(dispatch(s,{type:'hunt.start',depth:1}).ok);
 Object.assign(s.hunt,{hp:21,maxHp:100,xp:9,xpNext:18,level:3,elapsedMs:65000});s.hunt.bag.moonstone=1234;
 const before=JSON.stringify(s),html=topbarHtml(s,{dev:false});
 assert.match(html,/달빛 사냥터/);assert.match(html,/체력 낮음/);assert.match(html,/체력 21 \/ 100/);
 assert.match(html,/원정 경험치 9 \/ 18/);assert.match(html,/01:05/);assert.match(html,/1,234/);
 assert.equal(JSON.stringify(s),before);
 s.paused=true;assert.match(topbarHtml(s,{}),/사냥 계속하기/);
});

test('전체화면 단추는 지원하는 브라우저에서만 보이고, 켜진 상태를 알린다',()=>{
 const s=createGame();s.huntUnlocked=true;assert.ok(dispatch(s,{type:'hunt.start',depth:1}).ok);
 assert.doesNotMatch(topbarHtml(s,{}),/hunt\.fullscreen/);
 assert.match(topbarHtml(s,{canFullscreen:true}),/data-action="hunt\.fullscreen"[^>]*aria-label="전체화면으로 보기" aria-pressed="false"/);
 assert.match(topbarHtml(s,{canFullscreen:true,fullscreen:true}),/aria-label="전체화면 끝내기" aria-pressed="true"/);
});

test('사냥 보조 메뉴를 접어도 귀환·소모품·꽃잎포는 바로 쓸 수 있고 렌더는 저장을 바꾸지 않는다',()=>{
 for(const hunterId of ['neo','seohanbi','yeoni_pig']){
  const s=createGame();s.huntUnlocked=true;
  s.roster.seohanbi={usableFrom:1};s.people.seohanbi={activity:'idle'};
  s.ledger.rewards['stage:neo:100']=true;s.ledger.story['ev:bloom']=true;
  assert.ok(dispatch(s,{type:'hunt.start',depth:1,hunterId}).ok);
  const before=JSON.stringify(s),html=panelHtml(s,{huntMap:true});
  const menuStart=html.indexOf('<details class="hunt-menu">'),menuEnd=html.indexOf('</small></div></details>',menuStart);
  assert.ok(menuStart>0&&menuEnd>menuStart);
  const menu=html.slice(menuStart,menuEnd),outside=html.slice(0,menuStart)+html.slice(menuEnd);
  assert.match(menu,/aria-label="사냥 메뉴"/);assert.match(menu,/hunt\.map/);assert.match(menu,/audio\.change/);
  assert.match(menu,/hunt-kit-details/);assert.match(outside,/hunt\.retreat/);
  assert.equal((outside.match(/data-action="hunt\.supply"/g)||[]).length,5);
  if(hunterId==='yeoni_pig'){assert.match(outside,/hunt\.petal/);assert.match(menu,/data-sheet="kfp"/);}
  assert.equal(JSON.stringify(s),before);
 }
});

test('사냥터 단추로 켠 전체화면은 사냥을 마치고 나오면 끄고, 그 밖의 전체화면은 그대로 둔다',()=>{
 const s=createGame();s.huntUnlocked=true;assert.ok(dispatch(s,{type:'hunt.start',depth:1}).ok);
 assert.equal(huntFullscreenEnds(s,{huntFullscreen:true},true),false);
 assert.ok(dispatch(s,{type:'hunt.retreat'}).ok);if(s.mode==='hunt')dispatch(s,{type:'hunt.finish'});assert.notEqual(s.mode,'hunt');
 assert.equal(huntFullscreenEnds(s,{huntFullscreen:true},true),true);
 assert.equal(huntFullscreenEnds(s,{huntFullscreen:false},true),false);
 assert.equal(huntFullscreenEnds(s,{huntFullscreen:true},false),false);
});
