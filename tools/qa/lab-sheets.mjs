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
import {writeFile} from 'node:fs/promises';
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});watch(p);
 await p.goto(origin+'/lab.html?dev=1');
 await p.locator('#party button').first().waitFor({timeout:10000});
 const pngs=await p.evaluate(async()=>{
  const {start}=await import('/src/rpg/battle.js'),{sheet}=await import('/src/rpg/motion.js');
  const seen=new Set(),out={};
  for(const u of Object.values(start(613,null,0,true).units)){
   if(seen.has(u.form))continue;
   seen.add(u.form);const src=sheet(u);
   const c=document.createElement('canvas');c.width=1280;c.height=480;
   const g=c.getContext('2d');
   g.drawImage(src,0,0,1280,160,0,0,1280,160);
   g.drawImage(src,0,640,1280,320,0,160,1280,320);
   out[u.form]=c.toDataURL('image/webp',.92).split(',')[1];
  }
  return out;
 });
 for(const [k,data] of Object.entries(pngs))await writeFile(dir+'/'+k+'.webp',Buffer.from(data,'base64'));
 const key='yeoni-atelier.dev-lab.v3.garden';
 await p.evaluate(k=>localStorage.setItem(k,'{broken'),key);await p.reload();
 await p.locator('[data-op="repair"]').tap();
 await p.reload();await p.locator('[data-op="unit:neo"]').waitFor();
 assert.equal(await p.locator('dialog[open]').count(),0);
 await p.goto(origin+'/lab.html');await p.waitForURL(origin+'/');
 await p.goto(origin+'/?dev=1');await p.locator('#boot-screen').waitFor({state:'hidden'});
 await shot(p,'title');assert.deepEqual(errors,[]);
 console.log('시트',Object.keys(pngs),'복구 및 일반 모드 차단 통과');
}finally{await browser.close()}
