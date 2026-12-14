import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const dir=process.env.ATELIER_QA_DIR||'tmp/battle04',origin=process.env.ATELIER_ORIGIN||'http://127.0.0.1:5281';
await mkdir(dir,{recursive:true});

try{
 for(const [width,height] of [[390,844],[844,390],[1366,768],[320,568]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<1000});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const op=id=>p.locator('[data-op="'+id+'"]').first().tap();
 const shot=async id=>{await p.waitForTimeout(300);await p.screenshot({path:dir+'/'+width+'-'+id+'.png',scale:'css'})};
 const key='yeoni-atelier.dev-expedition.v4';
 await p.goto(origin+'/lab.html?dev=1&stage=garden');await p.tap('[data-nv=end]');
 await op('dismiss');await op('unit:neo');
 const guide=p.locator('#coach');
 assert.match(await guide.innerText(),/회복진/);await shot('bloom');
 await op('terrainOff');await p.reload();await op('unit:neo');assert.equal(await guide.isVisible(),false);
 await op('cancel');await op('guide');await op('terrain');await op('terrainOn');
 await op('unit:yeoni');await p.locator('#board').focus();
 for(const k of ['ArrowUp','ArrowUp'])await p.keyboard.press(k);
 assert.match(await guide.innerText(),/사거리 2 → 3/);
 await p.keyboard.press('i');assert.match(await p.locator('#modal').innerText(),/고지/);
 await op('close');await p.locator('#board').focus();await p.keyboard.press('Enter');
 await shot('high');await op('cancel');await op('unit:neo');
 await p.locator('#board').focus();for(const k of ['ArrowLeft','ArrowLeft','ArrowUp','Enter'])await p.keyboard.press(k);
 assert.match(await guide.innerText(),/만피/);await shot('heal');
 await op('act:wait');await op('confirm');await p.locator('[data-op=skip]').waitFor({state:'hidden'});
 await p.reload();await p.locator('#turn').waitFor();await op('guide');await op('terrain');
 assert.match(await p.locator('#modal').innerText(),/회복진/);
 assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).run.commandLog.length,key),1);
 await shot('book');await op('close');await op('rewind');await op('do:rewind');
 await p.locator('[data-op=skip]').waitFor({state:'hidden'});
 assert.deepEqual(errors,[]);console.log(width,'회복진·건너뛰기·수첩·고지·저장·되감기 OK');await p.close();
 }
}finally{await browser.close()}
