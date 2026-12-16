// 격리된 개발 저장에서 카페 벽 포스터 → 음원 오류 → 재시도 → 실제 끝 시각과 결과 재접속을 확인한다.
import {chartFor} from '../../src/data/rhythm-charts.js';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const origin=process.env.ATELIER_PREVIEW||'http://127.0.0.1:5280',out=process.env.ATELIER_QA_DIR;
if(!out||!['localhost','127.0.0.1'].includes(new URL(origin).hostname))throw Error('로컬 프리뷰와 QA 폴더를 설정해 주세요.');
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true});
const page=await browser.newPage({viewport:{width:412,height:915},hasTouch:true});
const trace={errors:[]};page.on('pageerror',e=>trace.errors.push(e.message));
const rhythm=id=>page.locator('[data-rhythm="'+id+'"]');
try{
  await page.goto(origin+'/?dev=1');
  await page.evaluate(async()=>{
    const {createGame}=await import('/src/game/state.js'),{serialize,SAVE_KEYS}=await import('/src/core/save.js');
    const {pendingStory}=await import('/src/game/calendar.js'),{dispatch}=await import('/src/game/engine.js'),{GUIDES}=await import('/src/ui/tutorials.js');
    const state=createGame({dev:true,seed:48});
    state.tutorials=Object.fromEntries(Object.keys(GUIDES).map(k=>[k,true]));
    state.ledger.story.prologue=true;
    for(let i=0;i<30&&pendingStory(state);i++)dispatch(state,{type:'story.seen',id:pendingStory(state)});
    localStorage.setItem(SAVE_KEYS.dev,serialize(state));
  });
  const resume=async()=>{
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('[data-action="game.continue"]').click();
  };
  await resume();
  await page.locator('[data-sheet=outings]:visible').first().click();
  await page.locator('[data-action="activities.performance"]:visible').click();
  const initial=await page.evaluate(()=>window.__yeoni.state.gold);
  const url='**/Fate%20Rider.mp3';
  await page.route(url,r=>r.abort('failed'));
  await rhythm('start').click();await rhythm('retry-audio').waitFor();
  assert.equal(await page.locator('.rh-progress').getAttribute('value'),'0');
  assert.equal(await page.evaluate(()=>window.__yeoni.state.gold),initial);trace.audioFailure=true;
  await rhythm('abandon').click();await page.unroute(url);
  await page.locator('[data-song="yeoni-01"]').click();await page.locator('[data-level="easy"]').click();
  await rhythm('start').click();
  await page.waitForFunction(()=>Number(document.querySelector('.rh-progress')?.value)>2500);
  const chart=chartFor('yeoni-01','easy');
  for(const [i,note] of chart.notes.entries()){
    if(i===4||i===20)continue; // 두 마디를 놓친 경우에도 연습할 곳을 고를 수 있다.
    const pad=await page.locator('[data-lane="'+note.lane+'"]').boundingBox();
    const target=note.at-(i===1?125:85);
    await page.waitForFunction(t=>document.querySelector('.rh-progress').value>=t,target);
    if(note.end!==null){
      const key=['d','f','j','k'][note.lane];await page.keyboard.down(key);
      await page.waitForFunction(t=>document.querySelector('.rh-progress').value>=t,note.end-70);
      await page.keyboard.up(key);
    }else if(i%2)await page.touchscreen.tap(pad.x+pad.width/2,pad.y+pad.height/2);
    else await page.keyboard.press(['d','f','j','k'][note.lane]);
    if(i===1||i===6||i===32)await page.screenshot({path:path.join(out,'rhythm-'+i+'.png')});
  }
  // 마지막 입력 뒤에도 음원이 끝나야 정산한다.
  await page.locator('.rh-result').waitFor({timeout:100000});
  trace.receipt=await page.evaluate(()=>window.__yeoni.state.activity.receipt);
  assert.ok(trace.receipt.score>0);assert.equal(trace.receipt.songId,'yeoni-01');assert.ok(trace.receipt.gold>0);
  await page.screenshot({path:path.join(out,'integrated-completion.png')});
  assert.ok(trace.receipt.missedBars.length>=2);
  if(trace.receipt.missedBars.length){
    await page.locator('.rh-study summary').click();
    const second=page.locator('.rh-study button[aria-pressed]').nth(1);
    await second.click();
    assert.equal(await second.getAttribute('aria-pressed'),'true');
    for(let i=0;i<64;i++){
      const next=page.locator('.rh-study button.next').first();
      if(i%2)await next.click();else await page.keyboard.press((await next.innerText()).toLowerCase());
      if((await page.locator('.rh-study output').innerText()).includes('완주'))break;
    }
    assert.match(await page.locator('.rh-study output').innerText(),/완주/);
    await page.screenshot({path:path.join(out,'rehearsal.png')});
  }
  await page.setViewportSize({width:844,height:390});
  await resume();await page.locator('.rh-result').waitFor();
  await page.locator('.rh-study summary').click();
  await page.locator('.rh-study button.next').first().scrollIntoViewIfNeeded();
  await page.screenshot({path:path.join(out,'rehearsal-wide.png')});
  assert.deepEqual(await page.evaluate(()=>window.__yeoni.state.activity.receipt),trace.receipt);
  await page.locator('.rh-result [data-rhythm="exit"]').click();await page.locator('.activity-board').first().waitFor();
  assert.equal(await page.evaluate(()=>window.__yeoni.state.gold),initial+trace.receipt.gold);
  assert.deepEqual(trace.errors,[]);trace.reload=true;
}finally{
  await writeFile(path.join(out,'integrated-completion.json'),JSON.stringify(trace,null,2));
  await browser.close();
}
