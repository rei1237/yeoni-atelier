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
import {center,side,link,garden,boss,hunt} from '../../tests/lab-routes.mjs';
import {run} from '../lab.mjs';
import {record} from '../../src/rpg/battle.js';
import {writeFile} from 'node:fs/promises';
const river='/lab.html?dev=1&stage=river',main='/lab.html?dev=1';
const results=[];
async function play(width,height){
 const tag=width+'x'+height;
 const p=await browser.newPage({viewport:{width,height},isMobile:width<1000,hasTouch:true,deviceScaleFactor:width<1000?2:1,reducedMotion:'reduce'});
 watch(p);
 const capture=name=>shot(p,tag+'-'+name);
 const op=id=>p.locator('dialog[open] [data-op="'+id+'"],body:not(:has(dialog[open])) [data-op="'+id+'"]');
 const tap=async id=>{await op(id).tap({timeout:6500})};
 const tile=async q=>{
  const b=await p.locator('canvas').boundingBox();
  await p.touchscreen.tap(b.x+b.width*(q.charCodeAt(0)-64.5)/7,b.y+b.height*(Number(q[1])-.5)/9);
 };
 const go=async url=>{await p.goto(origin+url);await op('unit:neo').waitFor({state:'attached',timeout:12000});
  if(await p.locator('#novel').isVisible()){
   await p.waitForTimeout(1250);await capture(url.includes('hunt')?'hunt-intro':url===river?'river-event':url.includes('eclipse')?'boss-intro':'intro');
   if(width===360){
    await p.locator('.nv-box').tap();await p.locator('[data-nv="back"]').tap();
    await p.locator('[data-nv="log"]').first().tap();await p.locator('.nv-log [data-nv="log"]').tap();
   }
   await p.locator('[data-nv="end"]').tap();await p.locator('#novel').waitFor({state:'hidden'});
  }};
 const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('yeoni-atelier.dev-lab.v3.'+(location.search.includes('hunt')?'hunt':location.search.includes('eclipse')?'eclipse':location.search.includes('river')?'river':'garden')))?.current);
 async function route(lines,stage,fx=false){
  for(const [i,line] of lines.entries()){
   const [id,pos,action='wait',target]=line.split(' ');
   if(id==='end'){await tap('end');await tap('do:end');continue}
   await tap('unit:'+id);await tile(pos);
   if(i===0)await capture(stage+'-path');
   const cut=await p.evaluate(()=>document.querySelector('#opts').getBoundingClientRect().bottom-innerHeight);
   assert.ok(cut<2,'행동판 잘림 '+cut);
   if(action==='return')await tap('home');
   else{
    if(['bridge','cut','bind','pull','heal','break'].includes(action))await tap('skills');
    await tap('act:'+action);
    if(!await op('confirm').count()){
     const label={eclipse:'흑월',west:'서쪽',east:'동쪽',bell:'종지기',left:'왼쪽 잉크',right:'오른쪽 잉크',hand:'먹빛 손',bat:'그늘박쥐',yeoni:'연이',luna:'루나'}[target];
     await p.locator('#opts button').filter({hasText:label}).first().tap();
    }
    if(action==='attack'&&i===5)await capture(stage+'-risk');
    if(action==='attack'&&i<3)await capture(stage+'-duel');
    if(action==='pass'||action==='cut')await capture(stage+'-'+action);
    await tap('confirm');
   }
   if(fx){
    if(i===3){await p.waitForTimeout(1480);await capture('down')}
    if(i===5){await p.locator('#flash b').first().waitFor();await capture('finisher')}
    await op('skip').waitFor({state:'detached',timeout:14000});
   }
   const expected=record(run(lines.slice(0,i+1),613,false,false,stage==='hunt'?'hunt':stage==='boss'?'eclipse':stage==='garden').s);
   assert.deepEqual(await saved(),expected);
   if(i===2&&stage==='river'){
    const before=await saved();
    await p.setViewportSize({width:height,height:width});
    await p.bringToFront();await p.reload();await op('unit:neo').waitFor();assert.deepEqual(await saved(),before);
    await p.setViewportSize({width,height});
   }
  }
 }
 try{
  await go(main);await capture('garden');
  await p.evaluate(()=>localStorage.setItem('yeoni-atelier.save.v1','keep'));
  if(width===390){
   await tap('menu');await p.locator('[data-pref=reduce]').uncheck();await tap('close');
  }
  await route(garden,'garden',width===390);await capture('cleared');
  await tap('retry');await p.reload();await op('unit:neo').waitFor();
  assert.ok((await saved()).profile.neo.rewardIds.length===1);
  await tap('menu');await p.locator('dialog .switch a[href*="river"]').tap();await p.waitForURL('**/*stage=river');
  await go(river);await capture('opening');
  await tap('forecast');await capture('forecast');await tap('close');
  await tile('D8');await tap('cancel');
  assert.equal(await saved(),undefined);
  await route(width===844?side:center,'river');await capture('win');
  await tap('retry');
  for(let i=0;i<5;i++){await tap('end');await tap('do:end')}
  assert.match(await p.locator('dialog').innerText(),/패배/);await capture('loss');await tap('retry');
  assert.equal((await saved()).commandLog.length,0);
  assert.equal(await p.evaluate(()=>localStorage.getItem('yeoni-atelier.save.v1')),'keep');
  if(width===360){
   await p.evaluate(()=>localStorage.removeItem('yeoni-atelier.dev-lab.v3.river'));await go(river);
   await route(link,'bond');await capture('link');await tap('link');
   await p.reload();await op('unit:neo').waitFor();
   await p.locator('canvas').focus();await p.keyboard.press('ArrowUp');await p.keyboard.press('Enter');await p.keyboard.press('Escape');
   await op('end').focus();await p.keyboard.press('Enter');await op('do:end').focus();await p.keyboard.press('Enter');
   await tap('menu');await tap('quit');await tap('do:quit');await op('retry').focus();await p.keyboard.press('Enter');
   assert.equal((await saved()).commandLog.length,0);
  }
  await go(main+'&stage=eclipse');await capture('boss');await route(boss,'boss');await capture('boss-win');
  assert.match(await p.locator('dialog').innerText(),/승리/);
  await go(main+'&stage=hunt');await capture('hunt');await route(hunt,'hunt');await capture('hunt-win');
  assert.match(await p.locator('dialog').innerText(),/승리/);
  results.push({tag,passed:true});console.log(tag,'OK');
 }catch(e){
  console.log(tag,(await p.locator('body').innerText()).slice(-450),e.message.slice(0,430),errors);
  await capture('error');results.push({tag,failed:e.message.slice(0,200)});process.exitCode=1;
 }finally{await p.close()}
}
try{
 const sizes=[[360,740],[390,844],[844,390],[1366,768]];
 await Promise.all(sizes.filter(([w])=>!process.argv[2]||w===Number(process.argv[2])).map(size=>play(...size)));
 assert.deepEqual(errors,[]);
}finally{
 await writeFile(dir+'/browser.json',JSON.stringify({results,errors},null,2));await browser.close();
}
