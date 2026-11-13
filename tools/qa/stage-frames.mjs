// ego-browser nodejs에서 호출한다. 개발 저장 전용 localhost 포트 두 개를 사용한다.
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {installFrameProbe} from './cafe-frame-probe.js';

function watchStage() {
  const markers = [], longFrames = [];
  const state = () => window.__yeoni.state;
  let last = null;
  const sizes=[], floaters=[];
  window.__stageLog = {markers, longFrames, sizes, floaters};
  new ResizeObserver(entries=>{
    const {width,height}=entries[0].contentRect;
    sizes.push([performance.now(),width,height]);
  }).observe(document.querySelector('#stage'));
  new MutationObserver(entries=>{
    let count=0;
    for(const entry of entries)for(const node of entry.addedNodes) {
      if(node.nodeType===1 && node.textContent.startsWith('✿ +'))count++;
    }
    if(count)floaters.push([performance.now(),count]);
  }).observe(document.querySelector('#floaters'),{childList:true});
  document.addEventListener('click', e => {
    if (e.target.closest('[data-action="stage.perform"]')) {
      markers.push({kind:'click', time:performance.now(), sim:state().shift.elapsedMs});
    }
  }, true);
  if (PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')) {
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) {
        longFrames.push({at:entry.startTime, ms:entry.duration, render:entry.renderStart,
          style:entry.styleAndLayoutStart, blocking:entry.blockingDuration,
          scripts:entry.scripts.map(s => [s.sourceFunctionName,s.duration,s.forcedStyleAndLayoutDuration])});
      }
    }).observe({type:'long-animation-frame'});
  }
  function sample() {
    const s=state(), st=s.stage, active=st?.activeUntil!=null, gold=st?.gold||0;
    const now=performance.now(), sim=s.shift.elapsedMs;
    const record=kind=>markers.push({kind,time:now,sim,gold,next:st?.nextThrowAt,
      fans:s.shift.stageFans||0,performers:st?.performers?.length||0});
    if(active&&!last?.active)record('on');
    if(last&&gold>last.gold)record('throw');
    if(last?.active&&!active)record('off');
    last={active,gold};
    requestAnimationFrame(sample);
  }
  requestAnimationFrame(sample);
}

export async function measure({dir, version, port, round, mode}) {
  assert.ok(['before','after'].includes(version) && ['stage','cafe','defense'].includes(mode));
  assert.ok(Number.isInteger(port)&&port>=1024&&port<=65535);
  const task=await taskSpace('Atelier concert phases 20261113'), page=task.page('p1');
  const dest=join(dir,'raw',version+'-'+round+'-'+mode+'.json');
  await mkdir(join(dir,'raw'),{recursive:true});
  await page.cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await page.cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await page.goto('http://127.0.0.1:'+port+'/?dev=1');
  const data=await readFile(join(dir,'cafe.json'),'utf8');
  await page.evaluate(d=>localStorage.setItem('yeoni-atelier.dev-save.v1',d),data);
  await page.reload();
  // 탐색 후 다른 CDP 세션의 정리로 에뮬레이션이 풀렸으면 측정 전에 복구한다.
  if(!await page.evaluate(()=>innerWidth===390 && innerHeight===844 && devicePixelRatio===2 && matchMedia('(pointer:coarse)').matches)){
    await page.cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
    await page.cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
    await page.waitForFunction(()=>innerWidth===390 && innerHeight===844 && devicePixelRatio===2 && matchMedia('(pointer:coarse)').matches);
  }
  await page.click('[data-action="game.continue"]');
  await page.waitForFunction(()=>window.__yeoni.state?.paused);
  await page.evaluate('('+installFrameProbe.toString()+')();');
  await page.evaluate('('+watchStage.toString()+')();');
  await page.click('loc=role:button[name="▶ 계속하기"]');
  await page.waitForFunction(()=>window.__yeoni.state?.paused===false);
  if(mode==='defense'){
    await page.evaluate(()=>{
      const button=document.querySelector('[data-action="sheet.open"][data-sheet="defense"]');
      if(!button || button.disabled)throw Error('방어전 입장 불가');
      button.click();
    });
    await page.waitForSelector('.defense-grid');
  }
  const duration=mode==='stage'?37000:16000;
  await page.evaluate(ms=>{
    window.__perfMeasure(ms).then(result=>{window.__stageResult={...result,...window.__stageLog};});
  },duration);
  if(mode==='stage')await page.evaluate(()=>{
    const button=document.querySelector('.host-stage[data-action="stage.perform"]');
    if(!button || button.disabled || !button.getClientRects().length)throw Error('공연 입장 불가');
    button.click();
    if(!window.__yeoni.state.stage?.activeUntil)throw Error('공연 시작 실패');
  });
  await new Promise(resolve=>setTimeout(resolve,duration+100));
  const result=await page.evaluate(()=>window.__stageResult);
  assert.ok(result?.focus && !result.changes.length && result.coarse && result.rows.length>50);
  assert.deepEqual(result.view,[390,844,2]);
  assert.ok(result.elapsed-result.initial>duration*.85,'영업 시계가 정지하거나 지연됨');
  if(mode==='defense')assert.equal(result.sheet,'defense');
  if(mode==='stage'){
    for(const kind of ['click','on','off'])assert.equal(result.markers.filter(m=>m.kind===kind).length,1,kind);
    assert.equal(result.markers.filter(m=>m.kind==='throw').length,10);
    assert.ok(result.markers.at(-1).time<result.to-1800);
  }
  await writeFile(dest,JSON.stringify(result));
  console.log(round,version,mode,result.rows.length,result.markers.map(m=>m.kind).join(' '));
}
