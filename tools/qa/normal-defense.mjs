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
const dump=async()=>page.evaluate(()=>[document.body.dataset.mode,document.body.innerText.slice(-370),Array.from(document.querySelectorAll('button:not([disabled])')).filter(e=>e.offsetWidth&&!e.closest('[hidden],[inert]')).map(e=>[e.dataset.action||e.dataset.nv||e.dataset.tac,e.textContent.trim().slice(0,15)].join('/')).join(' ')]);
// 직전 정상 플레이에서 저장한 일반 슬롯을 빈 브라우저에 한 번만 복원한다.
const start=process.argv[2]||'after-obstruction';
const seed=await readFile(dir+'/'+start+'.json','utf8');
assert.equal(JSON.parse(seed).meta.devData,false);
const q=(a,more='')=>page.locator('[data-tac="'+a+'"]'+more).first();
const timed=ms=>page.waitForTimeout(ms);
const go=async(a,m='')=>q(a,m).click({timeout:3500});
const wait=async a=>q(a).waitFor({timeout:25000});
const save=async name=>{
 const raw=await page.evaluate(k=>localStorage.getItem(k),SAVE_KEYS.normal);
 await writeFile(dir+'/'+name+'.json',raw);
 return JSON.parse(raw);
};
const paths={
 cafe:[[3,1,'south'],[4,4],[5,4,'west'],[3,4],[3,2],[4,3]],
 forest:[[4,1,'south'],[3,4],[4,4,'west'],[2,4],[5,3],[3,3]],
 garden:[[4,5],[5,4],[3,5],[5,3],[5,5],[3,4],[3,2],[4,4],[6,3],[2,4],[1,3]]
};
const pieces=['neo','barrier','luna','lantern','lantern','barrier','lantern','barrier','lantern','barrier','lantern'];
const choose=(id)=>'[data-id="'+id+'"]';
async function place(map,i){
 const [x,y,dir='north']=paths[map][i],id=pieces[i],tile='[data-x="'+x+'"][data-y="'+y+'"]';
 await go('piece',choose(id));await go('tile',tile);
 if(!await q('dir').count()||await q('lobby').count())return;
 await go('dir','[data-dir="'+dir+'"]');
 if(!await q('confirm').isEnabled()){await go('cancel');return}
 await go('confirm');
 if(['neo','luna'].includes(id)){
  if(!await q('auto').count())await go('tile',tile);
  if(await q('auto').count())await go('auto');
 }
}
try{
 await page.goto(origin+'/');
 assert.equal(await read(),null);
 await page.evaluate(([k,s])=>localStorage.setItem(k,s),[SAVE_KEYS.normal,seed]);
 await page.reload();await page.locator('[data-action="game.continue"]').click({timeout:45000});
 let moved=false;
 for(let i=0;i<75;i++){
  await timed(370);
  const a=page.locator('#novel [data-nv=end]:visible,[data-action="guide.close"]:visible,[data-action="settlement.close"]:visible,[data-action="resume"]:visible').first();
  if(await a.count()){await a.click();continue}
  if(await page.locator('[data-action="hunt.retreat"]:visible').count()&&!moved){
   moved=true;await page.keyboard.down('ArrowUp');await timed(4000);await page.keyboard.up('ArrowUp');await shot('first-hunt');
   await page.keyboard.down('ArrowRight');await timed(4400);await page.keyboard.up('ArrowRight');continue
  }
  const defense=page.locator('[data-action="activities.defense"]:visible').first();
  if(await defense.count()){await defense.click();await timed(550);continue}
  const hunt=page.locator('[data-action="hunt.pick"]:visible,[data-action="hunt.chest"]:visible,[data-action="hunt.finish"]:visible,[data-action="hunt.retreat"]:visible,[data-action="sheet.close"]:visible').first();
  if(await hunt.count()){await hunt.click();continue}
  if(await q('lobby').count()){await go('lobby');break}
  if(await q('prepare').count())break;
  const back=page.locator('[data-action="world.enter"]:visible').first();
  if(await back.count()){await back.click({timeout:900}).catch(()=>{});await timed(1400);continue}
  const wall=page.locator('[data-sheet=outings]:visible').first();
  if(await wall.count()){await wall.click();await timed(550);continue}
  if(i===26)console.log('waiting',await dump());
 }
 await wait('prepare');
 const initial=await read();
 assert.equal(initial.meta.devData,false);
 assert.equal(await q('practice').count(),0);
 const first=(initial.defenseProgress?.highest||0)+1;
 for(let level=first;level<=20;level++){
  const map=level<=5?'cafe':level<=11?'forest':'garden';
  let won=false;
  for(let attempt=0;attempt<4&&!won;attempt++){
   await q('map').selectOption(map);await q('level').selectOption(String(level));
   if(attempt===0){
    await shot('dispatch-'+level);
    if(level===11&&await q('lesson').count()){
     await go('lesson');await shot('guide');await go('lesson');
    }
   }
   if(process.env.ATELIER_RESPONSIVE&&attempt===0&&level===19){
    await page.locator('[data-foe="gunner"]').click();
    await timed(1200);await shot('gunner');
    for(const [name,width,height] of [['portrait',390,844],['wide',844,390]]){
     await page.setViewportSize({width,height});await timed(450);
     await shot('lobby-'+name);
     await page.locator('[data-foe="spitter"]').click();
     await timed(1100);await shot('opponents-'+name);
    }
    await page.setViewportSize({width:1536,height:980});
   }
   await go('prepare');
   const before=await read();
   assert.equal(before.activity.battle.practice,false);
   if([1,5,10,15].includes(level)||attempt){
    const rank=Math.min(4,1+Math.floor(level/5)+attempt);
    await go('train');
    for(const id of ['neo','luna']){
     await go('hero',choose(id));
     if(id==='neo')await go('branch',choose(1));
     for(let n=0;n<4;n++){
      const val=Number(await q('upgrade').getAttribute('data-rank'));
      if(!val||val>rank||!await q('upgrade').isEnabled())break;
      await timed(485);await go('upgrade');
     }
    }
    await go('train');
   }
   if(await q("pause").count())await go("pause");
   await place(map,0);await place(map,1);
   if(process.env.ATELIER_RESPONSIVE&&attempt===0&&level===19){
    for(const [name,width,height] of [['portrait',390,844],['wide',844,390]]){
     await page.setViewportSize({width,height});await timed(450);await shot('lineup-'+name);
    }
    await page.setViewportSize({width:1536,height:980});
   }
   await go('launch');await go('supply');await place(map,2);if((await q('speed').innerText()).includes('1배'))await go('speed');
   let i=3,captured=false;const limit=Date.now()+115000;
   while(Date.now()<limit&&!await q('lobby').count()){
    const info=await page.locator('.tc-status').innerText(),dp=Number(info.match(/(\d+) DP/)?.[1]||0);
    if(await q('freeze').count()&&await q('freeze').isEnabled().catch(()=>false)){
     const wave=info.match(/웨이브\s*(\d+)/)?.[1];
     if(wave==='2'||await page.locator('.tc-legend').innerText().then(v=>v.includes('돌진까지')))await go('freeze').catch(()=>{});
    }
    const back=page.locator('.tc-returning').first();
    if(process.env.ATELIER_RETURN&&await back.count()){
     const id=await back.getAttribute('data-id').catch(()=>null);
     if(id){
      await shot('ready-'+level+'-'+id);
      await place(map,id==='neo'?0:2);
      console.log('복귀 시도',level,id);
     }
    }else if(i<paths[map].length&&dp>=4)await place(map,i++);
    if(!captured&&info.includes('웨이브 2')){captured=true;await shot('stage-'+level)}
    await timed(360);
   }
   await wait('lobby');
   const end=await save('attempt-'+level+'-'+attempt);
   const b=end.activity.battle;
   won=b.won;
   console.log(JSON.stringify({level,attempt,map,before:before.gold,training:b.training,won,hp:b.gate,gold:end.gold,reward:b.receipt.gold,leaks:b.metrics.leaks}));
   await shot('end-'+level+(won?'':'-loss-'+attempt));
   if(won)await save('win-'+level);
   if(!won||level<20)await go('lobby');
  }
  assert.ok(won,'Lv '+level);
 }
 await go('exit');await timed(800);await shot('return');const final=await save('return');
 assert.equal(final.defenseProgress.highest,20);
 assert.equal(await page.evaluate(k=>localStorage.getItem(k),SAVE_KEYS.dev),null);
}catch(e){await shot('error');console.log(await dump());throw e}
finally{await browser.close()}
