import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../src/game/state.js';
import {computeView} from '../src/render/cafe-view.js';
import {hitsHtml,panelHtml} from '../src/ui/hud.js';
import {sheetHtml} from '../src/ui/sheets.js';
import {VISIT_LINES,GUIDES,journeyHtml,tutorialSheet} from '../src/ui/tutorials.js';
import {dispatch} from '../src/game/engine.js';

test('개발 방문의 배우·출입구와 동선은 준비 중에만 열고 일반 게임의 메뉴를 유지한다',()=>{
 const s=createGame({seed:613,dev:true}),v=computeView(390,550),ui={dev:true,expeditionVisit:'home'};
 assert.doesNotMatch(hitsHtml(s,v,{dev:true}),/visit-pin/);
 const html=hitsHtml(s,v,ui);
 assert.match(html,/visit-entrance/);
 assert.match(html,/data-action="world.companion" data-id="luna"/);
 assert.match(panelHtml(s,ui),/visit-stops/);
 const sheet=sheetHtml(s,{...ui,sheet:{kind:'visit-door'}});
 assert.match(sheet,/원정 일지/);
 assert.match(sheet,/4월에 강가에 꽃이 피면/);
 assert.match(sheet,/첫 영업을 마치면/);
 assert.ok(dispatch(s,{type:'shift.start'}).ok);
 assert.doesNotMatch(hitsHtml(s,v,ui),/visit-pin/);
 assert.doesNotMatch(panelHtml(s,ui),/visit-stops/);
 assert.match(journeyHtml(s,ui),/첫 영업/);
});
test('아틀리에 안내 장수와 완료 명령은 기존 카페와 일치하고 일반 연습과 방어전의 목표를 구분한다',()=>{
 for(const [id,lines] of Object.entries(VISIT_LINES)){
  assert.equal(lines.length,GUIDES[id].steps.length);
  for(const [guideStep,line] of lines.entries()){
   const ui={guideStep,guideId:id,guideReturn:{kind:null}};
   const markup=tutorialSheet({...ui,expeditionVisit:'home'});
   assert.ok(markup.includes(line));assert.match(markup,/data-action="guide.next"/);
   assert.doesNotMatch(tutorialSheet(ui),/visit-instruction/);
  }
 }
 assert.match(GUIDES.lab.steps.join(''),/턴 제한은 없/);
 assert.match(GUIDES.lab.steps.join(''),/입구를 지킬 턴 수/);
});
