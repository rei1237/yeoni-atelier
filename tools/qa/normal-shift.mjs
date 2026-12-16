import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {SAVE_KEYS} from '../../src/core/save.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const dir=process.env.ATELIER_QA_DIR,origin=process.env.ATELIER_PREVIEW||'http://127.0.0.1:5281';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const page=await browser.newPage({viewport:{width:1536,height:980}});
page.setDefaultTimeout(3200);
page.on('pageerror',e=>console.error('PAGE',e.message));
const shot=name=>page.screenshot({path:dir+'/'+name+'.png'});
const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),SAVE_KEYS.normal);
const click=async q=>page.locator(q).first().click({timeout:1400});
const dump=async()=>page.evaluate(()=>[document.body.dataset.mode,document.body.innerText.slice(-370),Array.from(document.querySelectorAll('button:not([disabled])')).filter(e=>e.offsetWidth&&!e.closest('[hidden],[inert]')).map(e=>[e.dataset.action||e.dataset.nv||e.dataset.tac,e.textContent.trim().slice(0,15)].join('/')).join(' ')]);
await page.goto(origin+'/');
await page.waitForSelector('#boot-screen',{state:'hidden',timeout:50000});
assert.equal(await read(),null);
const musicOnly=process.argv[2]==='--music',resume=musicOnly?null:process.argv[2];
if(resume){
 const seed=await readFile(dir+'/'+resume+'.json','utf8');
 assert.equal(JSON.parse(seed).meta.devData,false);
 await page.evaluate(([k,s])=>localStorage.setItem(k,s),[SAVE_KEYS.normal,seed]);
 await page.reload();await page.locator('[data-action="game.continue"]').click({timeout:45000});
}else await click('[data-action="game.new"]');
try{
 const stats={},until=Date.now()+560000;let last=0,ever=false;
 while(Date.now()<until){
  const act=await page.evaluate(()=>{
   const b=[...document.querySelectorAll('button:not(:disabled)')].filter(e=>e.offsetWidth&&!e.closest('[hidden],[inert]'));
   const pick=a=>b.find(e=>e.dataset.action===a);
   const quick=b.find(e=>e.matches('.cafe-todo button:not(.todo-more)'));
   const n=b.find(e=>e.dataset.nv==='end')||pick('guide.close')||pick('settlement.close')||
    pick('craft.single')||pick('craft.mix')||pick('craft.heat')||pick('delivery.order')||pick('craft.restock')||pick('craft.cancel')||pick('sheet.close')||
    pick('delivery.refill')||pick('shift.start')||((pick('play.cycle')&&!pick('play.cycle').textContent.includes('3배'))?pick('play.cycle'):null)||
    pick('counter.respond')||quick||pick('resume');
   return n?[n.dataset.action||'end',n.textContent.slice(0,18),...['x','y'].map((k,i)=>n.getBoundingClientRect()[k]+n.getBoundingClientRect()[i?'height':'width']/2)]:null;
  });
  if(act?.[0]==='delivery.refill'&&stats['delivery.refill']>35)throw Error('재고 보충 반복');
  if(act?.[0]==='settlement.close'||(await read())?.mode==='settlement')break;
  if(act){
   const [id,label,x,y]=act;
   stats[id]=(stats[id]||0)+1;
   if(id==='delivery.refill'&&stats[id]===1)await shot('supply');
   if(id==='craft.single'&&stats[id]===1)await shot('split-order');
   if(id==='delivery.order'&&stats[id]===1)await shot('restock');
   if(id==='craft.heat'&&!ever){await shot('first-order');ever=true}
   if(id.startsWith('delivery.')||x<0||y<0||y>=980||x>1536)await click('[data-action="'+id+'"]:visible').catch(()=>{});
   else await page.mouse.click(x,y);
   if(id==='delivery.refill'&&process.env.ATELIER_BULK){
    const bulk=page.locator('[data-action="delivery.bulk"]:visible:not([disabled])');
    if(await bulk.count()){await bulk.first().click();stats.bulk=(stats.bulk||0)+1}
   }
  }
  if(musicOnly&&stats.serve){
   await page.waitForFunction(async()=>{
    const s=(await import('/src/audio/score.js?cafe')).scoreStatus();
    return s.theme==='shift'&&s.source==='destinycafe-03';
   },null,{timeout:15000});
   const s=await read();
   assert.equal(s.mode,'shift');assert.equal(s.meta.devData,false);
   console.log('일반 영업',stats.serve,await page.evaluate(async()=>(await import('/src/audio/score.js?cafe')).scoreStatus().source));
   await shot('music');break;
  }
  if(Date.now()-last>18000){
    last=Date.now();const s=await read();
    console.log(s?.mode,s?.shift?.elapsedMs,s?.gold,s?.shift?.servedCount,act,JSON.stringify(stats));
    await shot('now');await writeFile(dir+'/visible.txt',JSON.stringify(await dump()));
  }
  await page.waitForTimeout(act?145:395);
 }
 if(musicOnly)assert.ok(stats.serve);
 else {
  await page.waitForTimeout(2200);await shot('settlement');const s=await read();
  await writeFile(dir+'/day'+s.lastSettlement.day+'.json',JSON.stringify(s));console.log(s.lastSettlement,stats);
  assert.equal(s.mode,'settlement');assert.equal(s.meta.devData,false);assert.ok(s.lastSettlement.servedCount);
 }
 assert.equal(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEYS.dev),null);
}finally{await browser.close()}
