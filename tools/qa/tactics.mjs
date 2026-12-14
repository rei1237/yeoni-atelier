import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const dir=process.env.ATELIER_QA_DIR||'tmp/tactics';
await mkdir(dir,{recursive:true});
const errors=[];
const sizes=[[390,844],[1366,768],[844,390],[320,568],[360,740],[430,932],[768,1024],[1920,1080]];
try{
 for(const [width,height] of process.argv.includes('--short')?sizes.slice(0,4):sizes){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true});
  p.setDefaultTimeout(6000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('dialog',async d=>{errors.push(d.message());await d.dismiss()});
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  const op=id=>p.locator('[data-op="'+id+'"]').first().tap();
  const shot=async id=>{
   await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(500);
   const issue=await p.evaluate(()=>[...document.querySelectorAll('dialog[open] .unit-page,dialog[open] .book-body,dialog[open] .portrait-rail,#lab:not(:has(dialog[open])) :is(.lineup,.roster,#party,header,#opts,.swaps,.deployment,.formation,.positions)')].filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>el.className||el.id||el.nodeName));
   if(issue.length)errors.push([width,id,issue]);
   await p.screenshot({path:dir+'/'+width+'-'+id+'.png',scale:'css'});
  };
  const member=id=>p.locator('[data-member="'+id+'"]');
  await p.goto('http://127.0.0.1:5281/lab.html?dev=1&stage=world&at=garden');
  await p.locator('[data-op=prep]').waitFor();await p.locator('.field-note summary').click();
  await p.waitForFunction(()=>Array.from(document.images).every(i=>i.complete));
  await shot('map');
  await op('members');
  await shot('book');
  assert.equal(await p.locator('[data-member]').count(),4);
  await member('yun').tap();
  await p.keyboard.press('ArrowRight');
  assert.equal(await member('neo').getAttribute('aria-pressed'),'true');
  const gear=p.locator('[data-page-id=gear]');
  if(await gear.isVisible())await gear.tap();
  assert.match(await p.locator('.gear-book').innerText(),/월영 발톱/);
  await shot('gear');await p.keyboard.press('Escape');
  await op('prep');await shot('lineup');
  await op('slot:1');await op('swap:yun');
  await shot('swap');await op('members');
  assert.equal(await member('yun').getAttribute('aria-pressed'),'true');
  await p.locator('[data-leave]').tap();
  await op('swap:yeoni');
  if(process.argv.includes('--prep')){await p.close();continue}
  await op('deploy');await p.locator('[data-nv=end]').click();await p.locator('#novel').waitFor({state:'hidden'});
  await op('unit:neo');await shot('moves');
  await op('stats');
  assert.equal(await p.locator('[data-member]').count(),3);
  await shot('active');await p.keyboard.press('Escape');
  await op('stay');await op('cancel');await shot('back');
  await p.close();console.log(width,'ok');
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
