import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const origin=process.env.ATELIER_PREVIEW,dir=process.env.ATELIER_QA_DIR;
assert.ok(['127.0.0.1','localhost'].includes(new URL(origin).hostname));
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
try{
 const p=await browser.newPage({viewport:{width:1280,height:1060}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(origin+'/');
 await p.waitForSelector('[data-action="game.new"]');
 await p.evaluate(async()=>{
  const assets=await import('/src/render/assets.js');
  const {huntAssets}=await import('/src/render/hunt-assets.js');
  const {ENEMIES}=await import('/src/data/hunt-kit.js');
  const {drawMoonCat,drawMoonEnemy}=await import('/src/render/hunt-classic.js');
  await assets.loadAssetImages(undefined,{keys:huntAssets('neo',assets.ASSETS.enemies)});
  const board=document.createElement('canvas');board.width=1280;board.height=1060;
  board.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#132734;width:1280px;height:1060px';
  const c=board.getContext('2d');document.body.appendChild(board);
  window.ready=()=>['neo_cat','neo_cat_attack','neo_cat_cast','blue_rabbit','boss_hand'].every(k=>assets.hdImageFor(k,2));
  window.paint=()=>{
   c.fillStyle='#132734';c.fillRect(0,0,1280,1060);
   for(let i=0;i<8;i++){
    const q=(i+.5)/8;
    for(let row=0;row<4;row++){
     c.save();c.translate(80+i*160,155+row*165);c.scale(1.7,1.7);
     const ok=drawMoonCat(c,0,0,['walk','walk','attack','special'][row],row===0?['down','down','left','left','up','up','right','right'][i]:'right',row===0?i%2*.51:q,i*95,false);
     if(!ok)throw Error('영냥이 그림 누락');c.restore();
    }
   }
   Object.entries(ENEMIES).filter(([type])=>type!=='boss_hanbi').forEach(([type,def],i)=>{
    const boss=def.boss;
    if(!drawMoonEnemy(c,type,def,'walk',.14,70+(i%10)*126,805+177*Math.floor(i/10),boss?130:116,false,540,false))throw Error(type);
    c.fillStyle='#ffe6be';c.textAlign='center';c.font='14px sans-serif';c.fillText(def.name,70+(i%10)*126,833+177*Math.floor(i/10));
   });
  };
  window.paint();
 });
 await p.waitForFunction(()=>ready());await p.waitForTimeout(500);await p.evaluate(()=>paint());
 await p.screenshot({path:dir+'/classic.png'});
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
