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

// 초기 화면과 표정 전환, 동작 생략과 지도 왕복을 검사한다.
async function check(width,height){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<1000});watch(p);
 p.setDefaultTimeout(12000);
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 const tap=id=>p.locator('[data-op="'+id+'"]').first().tap();
 try{
  await p.goto(origin+'/lab.html?dev=1&stage=title');
  await p.locator('.night-cast').waitFor();
  await p.evaluate(async()=>{
   await document.fonts.ready;await Promise.all([...document.images].map(img=>img.decode()));
   await Promise.all([...document.querySelectorAll('.lead i')].map(async el=>{
    const image=new Image();image.src=getComputedStyle(el).backgroundImage.split('"')[1];
    await image.decode();if(image.width/image.height!==10/3)throw Error('대화 시트 규격');
   }));
  });
  const state=await p.evaluate(()=>{
   const lab=document.querySelector('#lab');
   const art=lab.querySelector('.night-plate img');
   if(art.naturalWidth!==828||art.naturalHeight!==462||lab.querySelectorAll('.night-cast img').length!==1)throw Error('창가 원화와 잔 중복 확인');
   return [lab.scrollWidth,lab.scrollHeight,...[...document.querySelectorAll('.title-actions :is(button,a)')].map(b=>b.getBoundingClientRect().height)];
  });
  assert.equal(await p.evaluate(()=>performance.getEntriesByType('resource').some(e=>e.name.includes('/enemies/'))),false);
  assert.equal(state[0],width);assert.equal(state[1],height);
  assert.ok(state.slice(2).every(h=>h>=44),JSON.stringify({width,height,state}));
  const cue=async t=>p.evaluate(t=>{
   for(const a of document.getAnimations()){a.pause();a.currentTime=t}
   return getComputedStyle(document.querySelector('.pig-lids')).opacity;
  },t);
  const start=await cue(900);await shot(p,width+'-title');
  assert.notEqual(await cue(5000),start);
  if([390,1366].includes(width))await shot(p,width+'-smile');
  await p.keyboard.press('ArrowDown');
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.op),'new');
  await p.keyboard.press('ArrowDown');
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.op),'log');
  await p.keyboard.press('ArrowRight');await p.keyboard.press('Enter');
  await p.locator('[data-setting=reduce]').check();await tap('close');
  assert.equal(await p.locator('.night-cast').evaluate(el=>el.getAnimations({subtree:true}).length),0);
  await tap('map');await tap('title');
  assert.equal(await p.locator('.drift').evaluate(el=>el.getAnimations({subtree:true}).length),0);
  await tap('log');await tap('close');
  await p.emulateMedia({reducedMotion:'reduce'});
  await tap('settings');await p.locator('[data-setting=reduce]').uncheck();await tap('close');
  assert.equal(await p.locator('.night-cast').evaluate(el=>el.getAnimations({subtree:true}).length),0);
  console.log(width,height,'OK');
 }finally{await p.close()}
}
try{
 const sizes=[[1366,768],[390,844],[844,390],[360,740],[1920,1080],[430,932],[320,568],[768,1024]];
 while(sizes.length)await Promise.all(sizes.splice(0,2).map(size=>check(...size)));
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
