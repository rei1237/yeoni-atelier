import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/game/state.js';
import { dispatch, tick } from '../src/game/engine.js';
import { overlayHtml } from '../src/ui/sheets.js';
import { cafeIdlePose, cafeIdleFrame, drawActor } from '../src/render/sprite-renderer.js';
import { loadAssetImages } from '../src/render/assets.js';
import { counter } from '../src/render/ensemble.js';

const staff=['neo','luna','luna_sis'];

test('대기 중 세 동료의 눈 깜빡임은 서로 다른 박자이고, 카메라를 바꿔도 호흡의 위상이 같다',()=>{
  const profiles=staff.map(key=>Array.from({length:90},(_,i)=>cafeIdleFrame(key,i*50)));
  for(const frames of profiles){
    assert.deepEqual([...new Set(frames)].sort(),[0,1,2,3]);
    assert.ok(frames.filter(frame=>frame===2).length<=6);
  }
  assert.equal(new Set(profiles.map(f=>f.indexOf(2))).size,staff.length);
  const idle={state:'idle',t:1473,idleMotion:true};
  assert.deepEqual(cafeIdlePose('neo',{...idle,x:85,y:230}),cafeIdlePose('neo',{...idle,x:542,y:320}));
});

test('동작 줄이기는 실제 대기 시트와 계산대 연이에 모두 적용한다',async()=>{
  const originalImage=globalThis.Image,originalFetch=globalThis.fetch;
  try{
    const keys=staff.map(id=>'actors/'+id+'_idle');
    globalThis.fetch=async()=>({ok:true,json:async()=>({ready:keys})});
    globalThis.Image=class {
      set src(path){this.width=512;this.height=512;queueMicrotask(()=>this.onload());}
    };
    await loadAssetImages('assets/manifest.json',{keys});
    const frames=[],ctx={save(){},restore(){},translate(){},drawImage(img,x,y){frames.push([x,y]);}};
    for(const id of staff){
      frames.length=0;
      for(const t of [0,470,990,1400])drawActor(ctx,id,{state:'idle',facing:'down',x:66,y:80,size:90,t,reducedMotion:true});
      assert.deepEqual(frames,[[0,0],[0,0],[0,0],[0,0]]);
    }
    frames.length=0;
    for(const t of [0,620,14500]){
      assert.ok(counter(ctx,{width:1254,height:1254},{state:'idle',facing:'down'},t,Infinity,66,80,90,true));
    }
    assert.deepEqual(frames,[[54,2],[54,2],[54,2]]);
  }finally{globalThis.Image=originalImage;globalThis.fetch=originalFetch;}
});

test('이전 장부가 없는 마지막 결산은 누적 영업 횟수와 납부액을 확인한다',()=>{
  const s=createGame({edition:'five',dev:true});
  s.day=s.calendar.totalTurns;s.stats.shiftsCompleted=s.day-1;
  assert.ok(dispatch(s,{type:'shift.start'}).ok);
  s.shift.nextSpawnAt=Number.MAX_SAFE_INTEGER;s.shift.scriptIndex=99;
  tick(s,s.shift.durationMs);
  const html=overlayHtml(s,{expeditionVisit:'home'});
  assert.match(html,/마지막 결산 닫고 결말 보기/);
  assert.match(html,/자세한 장부 보기/);
  assert.match(html,/결산 요약으로/);
  assert.doesNotMatch(html,/첫 영업|−0G/);
});

test('각 결말에서 친밀도는 이름과 수치를 함께 묶고 후일담·다시 보기·크레딧·메인 진입을 제공한다',()=>{
  const s=createGame({edition:'five'});
  s.affinity.moka=112;
  for(const ending of ['grand','clear','close','extend','bad']){
    const html=overlayHtml(s,{ending,expeditionVisit:'home'});
    assert.match(html,/<span>모카 112<\/span>/);
    assert.doesNotMatch(html,/임시 기준/);
    for(const action of ['credits.open','story.replay','ending.close','game.title'])assert.ok(html.includes('data-action="'+action+'"'));
  }
});
