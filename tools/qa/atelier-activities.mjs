// 실행 중인 로컬 개발판에만 연결한다. 각 화면 크기는 독립 브라우저 저장소를 사용한다.
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const origin=process.env.ATELIER_PREVIEW||'http://127.0.0.1:5280';
if(!['127.0.0.1','localhost'].includes(new URL(origin).hostname))throw Error('로컬 서버만 검사합니다.');
const out=process.env.ATELIER_QA_DIR;if(!out)throw Error('캡처 경로 ATELIER_QA_DIR를 지정해 주세요.');
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined});
const results=[];
async function inspect(w,h){
 const context=await browser.newContext({viewport:{width:w,height:h},screen:{width:w,height:h},hasTouch:w<=1024,isMobile:w<768});
 const page=await context.newPage(),errors=[];
 page.setDefaultTimeout(25000);
 page.on('pageerror',e=>errors.push(e.message));
 const row={w,h,errors};results.push(row);
 const shot=name=>page.screenshot({path:path.join(out,name+'-'+w+'x'+h+'.png')});
 try{
  await page.goto(origin+'/?dev=1',{waitUntil:'domcontentloaded'});
  await page.locator('#boot-screen').waitFor({state:'hidden'});
  await page.evaluate(async()=>{
    const {createGame}=await import('/src/game/state.js'),{serialize,SAVE_KEYS}=await import('/src/core/save.js');
    const {GUIDES}=await import('/src/ui/tutorials.js'),{dispatch}=await import('/src/game/engine.js'),{pendingStory}=await import('/src/game/calendar.js');
    const s=createGame({dev:true,seed:381});s.tutorials=Object.fromEntries(Object.keys(GUIDES).map(k=>[k,true]));
    s.ledger.story.prologue=true;s.ledger.story['ev:obstruction']=true;s.ledger.story['visit:moka']=true;
    for(let i=0;i<30&&pendingStory(s);i++)dispatch(s,{type:'story.seen',id:pendingStory(s)});
    localStorage.setItem(SAVE_KEYS.dev,serialize(s));
  });
  await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-action="game.continue"]').click();
  const outings=page.locator('[data-sheet="outings"]:visible').first();await outings.waitFor();
  const board=page.locator('button[data-action="activities.defense"]').first();
  await shot('cafe');row.cafe=true;
  const wall=page.locator('#hits [data-action="activities.wall"][data-kind="defense"]');
  row.wallBoard=await wall.isVisible();assert.equal(row.wallBoard,false);
  const play=page.locator('button[data-action="activities.performance"]').first();
  await outings.click();await board.click();await page.locator('button[data-tac="prepare"]').waitFor();await page.locator('button[data-tac="prepare"]').click();await page.locator('[data-tac="launch"]').waitFor();await shot('tactics');
  if(w===390){
    await page.locator('button[data-tac="exit"]').click();await page.locator('button[data-tac="stay"]').click();
    assert.equal(await page.evaluate(()=>window.__yeoni.state.activity.battle.paused),false);
  }
  await page.locator('button[data-tac="exit"]').click();if(await page.locator('button[data-tac="leave"]').count())await page.locator('button[data-tac="leave"]').click();
  row.defense=true;if(!await play.isVisible())await outings.click();
  await play.click();await page.locator('[data-rhythm="exit"]').waitFor();await shot('songs');
  await page.locator('[data-rhythm="exit"]').click();if(await play.isVisible())await page.locator('#sheet-wrap [data-action="sheet.close"]').first().click();await outings.waitFor();row.performance=true;
  await page.locator('[data-action="sheet.open"][data-sheet="town"]').first().click();
  const moka=page.locator('.world-node[data-id="moka"]'),enterButton=page.locator('.island-actions [data-action="world.enter"]');
  if(w===390){
    const picture='**/guides/shop.webp';
    await page.route(picture,route=>route.abort('failed'));
    await moka.click();await enterButton.click();
    await page.waitForFunction(()=>document.querySelector('#toasts')?.textContent.includes('장소 그림을 불러오지 못했어요'));
    assert.equal(await page.evaluate(()=>window.__yeoni.state.worldLocation||'atelier'),'atelier');
    await page.unroute(picture);await page.locator('[data-action="world.card.close"].world-card-close').click();
    let release;
    const delayed=new Promise(resolve=>release=resolve);
    await page.route(picture,async route=>{await delayed;await route.continue().catch(()=>{});});
    await moka.click();await enterButton.click();await page.locator('[data-action="world.travel.cancel"]').click();
    await page.locator('.world-node[data-id="luna"]').click();release();await page.unroute(picture);
    assert.equal(await page.evaluate(()=>window.__yeoni.ui.worldPlace),'luna');
    assert.equal(await page.evaluate(()=>window.__yeoni.state.worldLocation||'atelier'),'atelier');
    await page.locator('[data-action="world.card.close"].world-card-close').click();
    row.failedAndStaleTravel=true;
  }
  if(w===390)await page.waitForFunction(()=>!document.querySelector('#toasts')?.textContent.includes('장소 그림을 불러오지 못했어요'));
  await moka.click();await page.locator('.island-postcard').waitFor();
  await page.waitForFunction(()=>{const card=document.querySelector('.island-postcard');return card&&Number(getComputedStyle(card).opacity)>.99&&card.querySelector('img')?.naturalWidth>0;});
  await shot('location');
  const enter=page.locator('.island-actions [data-action="world.enter"]');await enter.click();
  await page.locator('[data-action="world.travel.cancel"]').evaluate(el=>el.click());
  assert.equal(await page.evaluate(()=>window.__yeoni.state.worldLocation||'atelier'),'atelier');
  await page.locator('.world-node[data-id="moka"]').click();await enter.click();
  if(w===390){
    await page.waitForFunction(()=>{const card=document.querySelector('.travel-postcard .island-postcard');return card&&Number(getComputedStyle(card).opacity)>.99;});
    await shot('travel');
  }
  await page.waitForFunction(()=>window.__yeoni.state.worldLocation==='moka');row.travel=true;
  if(w===390){
    await page.goBack({waitUntil:'commit'});
    await page.waitForFunction(()=>window.__yeoni.state.worldLocation==='atelier');
    row.backTravel=true;
    // 브라우저마다 분리한 개발 저장으로 해금 전·후의 실제 목적지 로드를 점검한다.
    const openMap=page.locator('[data-action="sheet.open"][data-sheet="town"]').first();
    await openMap.click();
    const node=id=>page.locator('.world-node[data-id="'+id+'"]');
    await node('gear').click();
    assert.equal(await enterButton.getAttribute('aria-disabled'),'true');
    await page.locator('.world-card-close').click();
    await page.evaluate(()=>{
      const s=window.__yeoni.state;s.calendar.freePlay=true;
      for(const id of ['expand','luna','finance','gear','farm','hunt'])s.ledger.story['visit:'+id]=true;
    });
    row.visited=['atelier','moka'];
    for(const id of ['expand','luna','finance','gear','farm','hunt']){
      await node(id).click();await enterButton.click();
      await page.waitForFunction(dest=>window.__yeoni.state.worldLocation===dest,id);
      row.visited.push(id);
      await page.goBack({waitUntil:'commit'});
      await page.waitForFunction(()=>window.__yeoni.state.worldLocation==='atelier');
      if(id!=='hunt')await openMap.click();
    }
  }
  row.overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  assert.ok(row.overflow<=1,'가로 넘침 '+row.overflow);
  assert.deepEqual(errors,[]);
 }catch(e){row.failure=e.message;await shot('failure').catch(()=>{});}
 finally{console.log(JSON.stringify(row));await writeFile(path.join(out,'responsive.json'),JSON.stringify(results,null,2));await context.close();}
}
try{
 for(const [w,h] of [[390,844],[360,800],[412,915],[800,360],[844,390],[915,412],[820,1180],[1280,800]])if(!process.env.ATELIER_QA_WIDTH||w===Number(process.env.ATELIER_QA_WIDTH))await inspect(w,h);
}finally{await browser.close();await writeFile(path.join(out,'responsive.json'),JSON.stringify(results,null,2));}
console.log(JSON.stringify(results));if(results.some(r=>r.failure))process.exitCode=1;
