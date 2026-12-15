// 기존 저장에 접근하지 않는 달빛 사냥터 통합 방문 검수.
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createGame} from '../../src/game/state.js';
import {dispatch} from '../../src/game/engine.js';
import {pendingStory} from '../../src/game/calendar.js';
import {serialize,SAVE_KEYS} from '../../src/core/save.js';
import {GUIDES} from '../../src/ui/tutorials.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const dir=process.env.ATELIER_QA_DIR||'tmp/moonhunt',before=process.argv.includes('--before');
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const boss=process.argv.includes('--boss');
const errors=[],roster=process.argv.includes('--roster');
async function check(width,height){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<1000,reducedMotion:boss?'no-preference':'reduce'});
 const s=createGame({dev:true,seed:613});
 s.ledger.story.prologue=true;s.day=12;s.stats.shiftsCompleted=2;
 if(boss)s.armory.upgrades.neo={power:30,vitality:30};
 if(roster){
  s.roster.seohanbi={usableFrom:1};s.people.seohanbi={activity:'idle'};
  s.ledger.rewards['stage:neo:30']={};s.ledger.story['ev:bloom']=true;s.hunter.maxStage=31;
 }
 s.tutorials=Object.fromEntries(Object.keys(GUIDES).map(id=>[id,true]));
 for(let i=0;i<30&&pendingStory(s);i++)dispatch(s,{type:'story.seen',id:pendingStory(s)});
 await p.addInitScript(({raw,keys})=>{localStorage.setItem(keys.dev,raw);localStorage.setItem(keys.normal,'유지')},{raw:serialize(s),keys:SAVE_KEYS});
 p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push([width,e.message]));
 const shot=async id=>{await p.waitForTimeout(225);await p.screenshot({path:dir+'/'+(before?'before-':'')+width+'-'+id+'.png'})};
 const tap=selector=>p.locator(selector).first().tap();
 try{
  await p.goto('http://127.0.0.1:5281/?dev=1&visit=hunt');
  await p.locator('#boot-screen').waitFor({state:'hidden'});await p.locator('.hh-menu .primary').waitFor();
  await p.evaluate(()=>document.fonts.ready);await shot('home');
  if(!before){
   const bad=await p.locator('.moon-lodge button').evaluateAll(els=>els.filter(el=>{const r=el.getBoundingClientRect();return r.width<43.9||r.height<43.9||r.x<-.1||r.y<-.1||r.right>innerWidth+.1||r.bottom>innerHeight+.1}).map(el=>el.outerHTML.slice(0,98)));
   assert.deepEqual(bad,[]);
   assert.equal(await p.locator('.hunter-locked canvas,.hunter-locked img').count(),0);
   if(roster){
    assert.equal(await p.locator('.hunter-locked').count(),0);
    for(const id of ['seohanbi','yeoni_pig','neo']){
     await tap('.hunter-select button[data-id="'+id+'"]');
     const hero=p.locator('.moon-hero img');
     await hero.evaluate(img=>img.decode());
     assert.ok((await hero.getAttribute('src')).endsWith('/'+(id==='neo'?'neo_cat':id)+'.webp'));
     await shot(id);
    }
    await tap('.moon-step button:last-child');
    await p.locator('.moon-step b').filter({hasText:'2단계'}).waitFor();
    await tap('.moon-step button:first-child');
    await p.locator('.moon-step b').filter({hasText:'1단계'}).waitFor();
   }else assert.equal(await p.locator('.hunter-locked').count(),2);
   if(width===390||width===1366)for(const menu of ['codex','achieve','gear','growth']){
    await tap('[data-menu="'+menu+'"]');await shot(menu);await tap('.hh-back');
   }
  }
  await tap('.hh-menu .primary');await shot('depart');await tap('[data-action="hunt.depart"]');
  await p.waitForFunction(()=>window.__yeoni.state.hunt?.status==='running');
  await p.keyboard.down('ArrowRight');await p.waitForTimeout(950);await p.keyboard.up('ArrowRight');
  await shot('live');
  if(boss){
   for(const action of ['ArrowUp','ArrowDown']){
    await p.keyboard.down(action);await p.waitForTimeout(520);await shot(action);
    await p.keyboard.up(action);
   }
   const until=Date.now()+210000;let seen=false,moving='',used=false;
   while(Date.now()<until){
    const h=await p.evaluate(()=>{const h=__yeoni.state.hunt;return [h.status,h.cleared,h.bossKills,h.elapsedMs,h.hp,h.picks?.length,!!h.boss,h.maxHp]});
    if(h[0]!=='running'||h[1]){console.log('결과',h);break}
    if(h[5]){await tap('[data-action="hunt.pick"]');continue}
    if(!used&&h[4]<h[7]*.64){
     const soup=p.locator('[data-action="hunt.supply"][data-id=tonic][aria-disabled=false]');
     if(await soup.count()){
      const amount=soup.locator('span:not(.supply-art,.supply-tooltip)').first();
      await p.locator('[data-action="hunt.supply"][data-recover="ready"]').waitFor({timeout:1800});
      assert.equal(await amount.innerText(),'+'+Math.ceil(h[7]*.35));
      await p.screenshot({path:dir+'/'+width+'-soup.png'});
      await soup.tap();used=true;console.log('수프',h[3]);
     }
    }
    const next=['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'][Math.floor(h[3]/1250)%4];
    if(next!==moving){
     if(moving)await p.keyboard.up(moving);
     await p.keyboard.down(next);moving=next;
    }
    if(h[6]&&!seen){seen=true;await shot('boss')}
    await p.waitForTimeout(240);
   }
   if(moving)await p.keyboard.up(moving);
   await shot('chest');
   for(let i=0;i<10;i++){
    const choice=p.locator('#overlay [data-action="hunt.chest"],#overlay [data-action="hunt.pick"]').first();
    if(!await choice.isVisible())break;
    await choice.tap();await p.waitForTimeout(350);
   }
   await shot('clear');
   assert.ok(await p.evaluate(()=>__yeoni.state.hunt.cleared===1&&__yeoni.state.ledger.rewards['stage:neo:1']));
   await tap('#overlay [data-action="hunt.retreat"]');
  }else await tap('[data-action="hunt.retreat"]');await shot('result');await tap('[data-action="hunt.finish"]');
  await p.waitForFunction(()=>window.__yeoni.state.stats.huntsCompleted===1);
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),SAVE_KEYS.normal),'유지');
  console.log(width+' OK');
 }catch(e){await shot('error');console.error(width,e.message.slice(0,550));errors.push([width,e.message.slice(0,180)])}finally{await p.close()}
}
try{
 const sizes=[[1366,768],[390,844],[844,390],[320,568],[360,740],[430,932],[768,1024],[1920,1080]];
 if(boss)sizes.splice(1);
 if(before||process.argv.includes('--quick'))sizes.length=4;
 while(sizes.length)await Promise.all(sizes.splice(0,2).map(args=>check(...args)));
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
