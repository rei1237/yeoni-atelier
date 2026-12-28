// 임시 브라우저에서만 저장 충돌과 용량 부족을 재현한다.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {createGame} from '../../src/game/state.js';
import {dispatch} from '../../src/game/engine.js';
import {serialize,SAVE_KEYS} from '../../src/core/save.js';
import {bookmarkKey,expeditionKey} from '../../src/rpg/bookmark.js';
import {newCareer} from '../../src/rpg/career.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const origin=process.env.ATELIER_ORIGIN||'http://127.0.0.1:5281';
if(!['localhost','127.0.0.1'].includes(new URL(origin).hostname))throw Error('로컬 전용');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const base=origin+'/?dev=1',title=origin+'/lab.html?dev=1&stage=title',key=SAVE_KEYS.dev;
const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});
await context.route('**/*',r=>r.request().url().startsWith(origin+'/')&&!r.request().url().includes('/__atelier-music/')?r.continue():r.abort());
const exceptions=[];
context.on('page',p=>p.on('pageerror',e=>exceptions.push(e.message)));
const page=await context.newPage(),other=await context.newPage();
const write=(key,value)=>other.evaluate(([k,v])=>localStorage.setItem(k,v),[key,value]);
const read=()=>other.evaluate(k=>localStorage.getItem(k),key);
const click=action=>page.locator('[data-action="'+action+'"]:visible').first().click();
const notice=part=>page.waitForFunction(v=>document.querySelector('#toasts')?.textContent.includes(v),part);
const ready=()=>page.waitForFunction(()=>window.__yeoni&&!document.querySelector('#boot-screen'));
try{
  await other.goto(origin+'/release.json');
  await page.goto(base);
  await ready();
  const shift=createGame({dev:true});
  assert.ok(dispatch(shift,{type:'shift.start'}).ok);
  await write(key,serialize(shift));
  await click('game.new');
  const next=serialize({...shift,gold:shift.gold+1});
  await write(key,next);
  await click('confirm.yes');
  await notice('다른 탭');
  assert.equal(await read(),next);
  assert.equal(await page.evaluate(()=>window.__yeoni.state),null);
  console.log('두 탭 사이에 확인 중 변경된 저장 보존');

  await click('game.continue');
  await page.waitForFunction(()=>window.__yeoni.state?.paused);
  const previous=await read();
  const restoreStorage=await page.evaluateHandle(k=>{
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(name,value){
      if(name===k)throw new DOMException('full','QuotaExceededError');
      return write.call(this,name,value);
    };
    return ()=>{Storage.prototype.setItem=write};
  },key);
  await page.locator('#overlay [data-action="game.title"]').click();
  await notice('이 화면에 머물러요');
  assert.ok(await page.evaluate(()=>window.__yeoni.state?.paused));
  assert.equal(await read(),previous);
  await restoreStorage.evaluate(restore=>restore());
  await page.locator('#overlay [data-action="game.title"]').click();
  await page.waitForFunction(()=>window.__yeoni.state===null);
  assert.equal(JSON.parse(await read()).gold,shift.gold+1);
  console.log('저장 실패 시 타이틀 이동 차단 및 저장 공간 복구 후 재시도');

  const hunt=createGame({dev:true});
  hunt.huntUnlocked=true;hunt.hostbar.open=true;
  assert.ok(dispatch(hunt,{type:'hunt.start'}).ok);
  await write(key,serialize(hunt));
  await page.route('**/enemies/**',route=>route.abort());
  await page.goto(base);
  await ready();
  await click('game.continue');
  await notice('사냥터 그림을 불러오지 못했어요');
  await other.waitForFunction(async k=>!(await navigator.locks.query()).held.some(l=>l.name==='atelier:'+k),key);
  assert.equal(await read(),serialize(hunt));
  console.log('사냥 화면 로드 실패 시 잠금 해제 및 원본 보존');

  await write(key,'{');
  await page.goto(title);
  await page.locator('a.serve-first[href="/?dev=1"]').click();
  await ready();
  await click('game.continue');
  await notice('그대로 남겼어요');
  assert.equal(await page.evaluate(()=>window.__yeoni.state),null);
  assert.equal(await read(),'{');
  console.log('손상된 카페 저장이 있어도 타이틀 접근 및 기록 보존');

  const broken=JSON.stringify({career:newCareer(),run:{mapId:'EXP/garden',commandLog:null}});
  await write(expeditionKey,broken);
  await page.goto(title);
  await page.locator('#lab [role=alert]').waitFor();
  assert.equal(await other.evaluate(k=>localStorage.getItem(k),expeditionKey),broken);
  console.log('복원할 수 없는 원정 기록의 덮어쓰기 차단');

  await other.evaluate(k=>localStorage.removeItem(k),expeditionKey);
  await other.evaluate(k=>localStorage.removeItem(k),key);
  await write(bookmarkKey,JSON.stringify({part:'arrival',index:0}));
  await page.goto(title);
  await page.locator('[data-op=cafe]').click();
  await page.waitForURL('**/*story=arrival');
  await ready();
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k))?.part==='cafe',bookmarkKey);
  assert.equal(JSON.parse(await read()).day,1);
  console.log('프롤로그 완료 직후 재접속 시 첫 카페로 이동');
  assert.deepEqual(exceptions,[]);
}finally{await browser.close()}
