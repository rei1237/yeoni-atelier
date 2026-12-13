import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const origin='http://127.0.0.1:5281', dir=process.env.ATELIER_QA_DIR||'tmp/lab';
await mkdir(dir,{recursive:true});
const errors=[];
function watch(p){p.setDefaultTimeout(4000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,120))});}
const shot=(p,name)=>p.screenshot({path:dir+'/'+name+'.png',scale:'css'});

try{
 const p=await browser.newPage({viewport:{width:1366,height:768}});watch(p);
 const click=op=>p.locator('[data-op="'+op+'"]:visible').first().click();
 const go=stage=>p.goto(origin+'/lab.html?dev=1&stage='+stage);
 await go('title');await click('settings');await p.locator('[data-setting=reduce]').check();
 await click('close');await click('map');await click('prep');await click('deploy');
 await p.locator('[data-nv=end]').click();
 for(let i=0;i<10;i++){await click('end');await click('do:end')}
 assert.match(await p.locator('dialog').innerText(),/패배/);await shot(p,'defeat');
 await p.locator('dialog [data-op=retry]').click();
 assert.equal(await p.locator('#novel').isVisible(),false);
 await click('menu');await click('intro');await p.locator('[data-nv=end]').click();
 assert.match(await p.locator('#turn').innerText(),/1 턴/);
 await p.locator('header a').click();
 for(let i=0;i<4;i++){
  await click('region:'+i);await p.waitForTimeout(470);
  assert.equal(await p.locator('.point').count(),4);
  await shot(p,'area'+i);
 }
 await click('fit');await click('goto:river');await click('prep');
 await p.setViewportSize({width:360,height:740});await click('tab:detail');await shot(p,'detail');
 await click('tab:survey');await shot(p,'survey');
 await click('tab:lineup');await click('diff:1');await click('deploy');
 await p.locator('dialog [data-op=depart]').click();await p.locator('[data-nv=end]').click();
 assert.match(await p.locator('header h1').innerText(),/나루/);
 assert.deepEqual(errors,[]);console.log('전멸, 재도전, 권역 전환, 준비 탭, 기록 교체 통과');
}finally{await browser.close()}
