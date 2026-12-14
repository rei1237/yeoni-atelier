import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createGame} from '../../src/game/state.js';
import {serialize,deserialize,SAVE_KEYS} from '../../src/core/save.js';
import {GUIDES} from '../../src/ui/tutorials.js';
import {dispatch} from '../../src/game/engine.js';
import {pendingStory} from '../../src/game/calendar.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const origin=process.env.ATELIER_ORIGIN||'http://127.0.0.1:5281', dir=process.env.ATELIER_QA_DIR||'tmp/art04';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const errors=[],results=[];
const state=createGame({dev:true,seed:613});
state.ledger.story.prologue=true;
state.tutorials=Object.fromEntries(Object.keys(GUIDES).map(id=>[id,true]));
state.day=12;state.stats.shiftsCompleted=2;
for(let i=0;i<30&&pendingStory(state);i++)dispatch(state,{type:'story.seen',id:pendingStory(state)});
const fixture=serialize(deserialize(serialize(state)).state);
async function sample(width,height){
 let p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<1000,reducedMotion:'reduce'});
 p.setDefaultTimeout(9000);
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(origin+'/lab.html?dev=1&stage=title');
 const shot=async name=>{
  await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(img=>img.decode().catch(()=>{})))});
  await p.screenshot({path:dir+'/'+width+'-'+name+'.png'});
 };
 if(width===1366){
  const data=await p.evaluate(async()=>{
   const {sheet}=await import('/src/rpg/motion.js'),{loadAssetImages}=await import('/src/render/assets.js');
   const {spawnUnits}=await import('/src/rpg/board.js');
   const {bell,left,bat,hand}=spawnUnits(true);
   const units=[left,bat,hand,bell,spawnUnits(false,true).eclipse,spawnUnits().right];
   await loadAssetImages(undefined,{keys:[...units.map(u=>'enemies/'+u.form),'actors/cheongtokki']});
   const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
   canvas.width=1280;canvas.height=768;
   c.fillStyle='#b5c5cb';c.fillRect(0,0,1280,768);
   units.forEach((u,y)=>{
    const atlas=sheet(u);
    const ac=atlas.getContext('2d');
    const sample=(row,i)=>ac.getImageData(i*128,row*128,128,128).data;
    const visible=data=>data.some((v,j)=>j%4===3&&v>10);
    for(let row=0;row<20;row++){
     const start=sample(row,0),mid=sample(row,3);
     if(!visible(start)||!visible(mid))throw Error(u.form+' 비어 있는 동작 '+row);
     if(row>=8&&row<12&&visible(sample(row,7)))throw Error(u.form+' 소멸 잔상');
     if(row<16&&start.every((v,j)=>v===mid[j]))throw Error(u.form+' 동작 정지 '+row);
    }
    for(const [x,[row,i]] of [[16,0],[17,0],[18,0],[19,0],[13,1],[3,4],[2,4],[5,2],[9,3],[11,5]].entries())
     c.drawImage(atlas,i*128,row*128,128,128,x*128,y*128,128,128);
   });
   return canvas.toDataURL().split(',')[1];
  });
  await writeFile(dir+'/poses.png',Buffer.from(data,'base64'));
 }
 if(process.argv.includes('--poses')){await p.close();return}
 for(const [id,sel] of Object.entries({performance:'[data-rhythm="start"]',defense:'[data-tac="prepare"]',hunt:'.moon-lodge[data-screen="title"]',farm:'.farm-playfield',fortune:'.fortune-cover',host:'.staffing-list',home:'.cafe-commandbar'})){
  await p.close();
  p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<1000,reducedMotion:'reduce'});
  p.setDefaultTimeout(12000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(({key,fixture})=>localStorage.setItem(key,fixture),{key:SAVE_KEYS.dev,fixture});
  await p.goto(origin+'/?dev=1&visit='+id);
  await p.locator('#boot-screen').waitFor({state:'hidden'});
  await p.locator(sel).first().waitFor();
  if(id==='farm'){
   await p.locator('.farm-cell').last().tap();
   await p.waitForFunction(()=>document.querySelector('#farm-yeoni')?.dataset.phase==='idle'&&document.querySelector('#farm-yeoni')?.dataset.plot==='3');
   const clear=await p.evaluate(()=>{
    const actor=document.querySelector('#farm-yeoni').getBoundingClientRect();
    const sign=document.querySelector('.farm-cell:last-child .plot-sign').getBoundingClientRect();
    return actor.bottom<=sign.top+2;
   });
   assert.ok(clear,'농장 이름표와 연이 겹침');
  }
  await shot(id);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  if(id==='performance'||id==='defense'){
   const box=await p.locator(sel).boundingBox();
   if(box.height<44||box.y+box.height>height)errors.push([width,id,box]);
  }
  results.push([width,id,await p.evaluate(()=>[document.documentElement.scrollWidth,...[...document.querySelectorAll('.expedition-link,[data-rhythm=start],[data-tac=prepare]')].map(el=>[el.innerText,...['x','y','width','height'].map(k=>Math.round(el.getBoundingClientRect()[k]))])])]);
  if(id==='performance'){
   await p.locator('[data-level]').last().tap();
   await p.locator('[data-song]').last().tap();
   assert.equal(await p.locator('[data-song]').last().getAttribute('aria-pressed'),'true');
   assert.equal(await p.locator('[data-level]').last().getAttribute('aria-pressed'),'true');
   await shot('track');
   await p.locator('.rh-settings summary').tap();
   await p.locator('.rh-settings input').first().waitFor();
   await p.locator('.rh-settings summary').tap();
  }else if(id==='hunt'){
   await p.locator('.hh-menu .primary').tap();
   await p.locator('.moon-lodge[data-screen="depart"] [data-action="hunt.depart"]').waitFor();
   await p.locator('.hunter-select button[aria-pressed="true"] img').waitFor();
   await shot('depart');
   await p.locator('.hh-back').tap();
   await p.locator(sel+' .hh-logo').waitFor();
  }else if(id==='fortune'){
   const cards=p.locator('[data-action="fortune.flip"]'), slot=width%3;
   assert.equal(await cards.count(),3);
   await cards.nth(slot).tap();
   await p.locator('.fortune-card.is-open').waitFor();
   assert.equal(await p.locator('.fortune-card.is-open').count(),1);
   assert.ok(await p.locator('.fortune-card').nth(slot).evaluate(e=>e.classList.contains('is-open')));
   assert.equal(await cards.count(),0);
   await shot('tarot');
  }else if(id==='defense'){
   await p.locator(sel).tap();
   await p.locator('[data-tac=launch]').waitFor();
   await shot('deploy');
   await p.locator('[data-tac=piece]').last().tap();
   assert.equal(await p.locator('[data-tac=piece]').last().getAttribute('aria-pressed'),'true');
  }
 }
 await p.close();
}
try{
 const cases=process.argv.includes('--poses')?[[1366,768]]:[[1366,768],[844,390],[360,740],[390,844],[430,932],[1920,1080]];
 while(cases.length)await Promise.all(cases.splice(0,2).map(args=>sample(...args)));
 assert.deepEqual(errors,[]);
}finally{
 await writeFile(dir+'/layout.json',JSON.stringify({results,errors},null,1));
 await browser.close();
}
