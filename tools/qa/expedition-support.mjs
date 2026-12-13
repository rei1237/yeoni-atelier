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
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});watch(p);
 p.on('pageerror',e=>console.log(e.message));p.on('dialog',async d=>{errors.push(d.message());await d.dismiss()});
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 const op=id=>p.locator('[data-op="'+id+'"]').first().tap(),m=id=>p.locator('dialog [data-op="'+id+'"]').tap();
 const url=origin+'/lab.html?dev=1&stage=';
 await p.goto(url+'world');
 const initial=await p.evaluate(async()=>{
  const {createGame}=await import('/src/game/state.js'),{serialize,SAVE_KEYS}=await import('/src/core/save.js');
  const a=createGame({dev:true,seed:613});a.stats.shiftsCompleted=3;a.hunter.kills=20;
  localStorage.setItem(SAVE_KEYS.dev,serialize(a));return localStorage.getItem(SAVE_KEYS.dev);
 });
 const data=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('yeoni-atelier.dev-expedition.v4')));
 await p.reload();await op('forge');await m('forgeItem:0');await shot(p,'smith');await m('close');
 assert.equal((await data()).career.gear.neo[0],1);
 await op('support');await m('lookout');await m('bless:1');await shot(p,'lookout');await m('close');
 await op('camp');await m('talk:0');await p.waitForTimeout(500);await shot(p,'duo');
 for(let i=0;i<8&&!await p.locator('[data-nv=choice]').count();i++){await p.locator('.nv-box').tap();await p.waitForTimeout(120)}
 await p.locator('[data-nv=choice]').tap();await m('close');
 assert.equal((await data()).career.ranks['neo.yeoni'],1);
 await op('fit');await m('goto:river');await op('prep');await op('swap:yun');await op('deploy');
 await p.locator('[data-nv=end]').tap();await op('lens');
 assert.ok(await p.locator('#mini').isVisible());
 await op('in');await op('out');await op('center');await op('lens');
 assert.equal(await p.locator('#mini').isVisible(),false);
 await op('unit:luna');await op('stay');await op('act:wait');await op('confirm');
 await p.locator('[data-op="skip"]').waitFor({state:'hidden'});
 await op('rewind');await m('do:rewind');await p.locator('[data-op="skip"]').waitFor({state:'hidden'});
 await p.reload();await p.waitForSelector('[data-op="unit:luna"]');
 assert.equal((await data()).run.commandLog.at(-1).type,'rewind');
 await op('end');await m('do:end');await p.waitForFunction(()=>!document.querySelector('[data-op="skip"]'),null,{timeout:20000});
 await shot(p,'river');
 await p.goto(url+'title');await p.locator('[data-op=resume]').waitFor();
 await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(img=>img.decode()))});
 await shot(p,'resume-title');await op('resume');await p.locator('#board').waitFor();
 await p.locator('#turn').filter({hasText:/턴/}).waitFor();
 await shot(p,'resumed');
 assert.equal(await p.locator('#turn').textContent(),'2 턴');
 assert.equal(await p.evaluate(async()=>localStorage.getItem((await import('/src/core/save.js')).SAVE_KEYS.dev)),initial);
 assert.deepEqual(errors,[]);console.log('지원, 장비, 축복, 인연, 출전 교체, 영냥이 미출전 되감기, 재개, 장부 보존 통과');
}finally{await browser.close()}
