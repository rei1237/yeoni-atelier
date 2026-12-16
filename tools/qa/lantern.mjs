import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const dir=process.env.ATELIER_QA_DIR||'tmp/battle04',origin=process.env.ATELIER_ORIGIN||process.env.ATELIER_PREVIEW||'http://127.0.0.1:5281';
await mkdir(dir,{recursive:true});

const errors=[];
try{
 for(const [stage,width,height,offline] of [['keep',868,898,false],['garden',1440,900,true],['garden',390,844,false],['garden',844,390,false]]){
  const p=await browser.newPage({viewport:{width,height}});
  p.setDefaultTimeout(10000);
  p.on('pageerror',e=>errors.push(e.message));
  if(offline)await p.route('**/moonlit-tea-house.mp3',r=>r.abort());
  await p.addInitScript(()=>{
   window.coordinates=[];
   const original=CanvasRenderingContext2D.prototype.fillText;
   CanvasRenderingContext2D.prototype.fillText=function(t,...a){
    if(/^[A-Z][0-9]+$/.test(t))window.coordinates.push(t);
    return original.call(this,t,...a);
   };
  });
  await p.goto(origin+'/lab.html?dev=1&stage='+stage);
  await p.locator('[data-nv=end]').click();
  await p.waitForSelector('#turn');await p.waitForTimeout(850);
  const status=()=>p.evaluate(async()=>(await import('/src/audio/score.js')).scoreStatus());
  const music=await status();console.log(stage,width,music.source,music.context);
  const snap=tag=>p.screenshot({path:dir+'/'+stage+width+'-'+tag+'.png'});
  await snap('field');
  if(stage==='keep'){
   for(let i=0;i<60&&!(await status()).streaming;i++)await p.waitForTimeout(150);
   console.log('keep stream',await status());
   assert.equal((await status()).source,'dest1nova-37');
  }else assert.equal(music.source,offline?'score':'destinycafe-05');
  await p.locator('[data-op="unit:neo"]').first().click();
  const cells=await p.evaluate(async stage=>{
    const {center,cam}=await import('/src/rpg/paint.js'),{cost,reachable}=await import('/src/rpg/board.js');
    const s=(await import('/src/rpg/save4.js')).current(stage);
    const box=document.getElementById('board').getBoundingClientRect(),steps=reachable(s,s.units.neo).stops;
    return Object.keys(s.board).map(k=>{
     const [cx,cy]=center(k),x=box.left+cam.left+cx*cam.size/100,y=box.top+cam.top+cy*cam.size/100;
     return {x,y,stop:steps[k]?.cost,blocked:!isFinite(cost(s,k))};
    }).filter(({x,y})=>document.elementFromPoint(x,y)?.id==='board');
  },stage);
  for(const type of ['stop','blocked']){
   const pt=cells.find(c=>c[type]);
   if(!pt){console.log('offscreen',type);continue}
   await p.mouse.move(pt.x,pt.y);
   const tip=await p.locator('#cellInfo').innerText();
   console.log(type,tip);
   assert.ok(tip.includes(type==='stop'?'잔여':'이동 불가'));
   await snap(type);
  }
  assert.doesNotMatch(await p.locator('#lab').innerText(),/\b[A-Z]\d+\b/);
  assert.deepEqual(await p.evaluate(()=>window.coordinates),[]);
  await p.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
