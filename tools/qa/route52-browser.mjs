// 격리한 브라우저에서 출전 직전의 카페와 경력을 복원한다. 게임 쪽에는 테스트 입구를 남기지 않는다.
// node tools/qa/route52-browser.mjs <원정 기록 폴더> [첫 전투] [끝 전투]
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {SAVE_KEYS} from '../../src/core/save.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const dir=resolve(process.argv[2]),origin=process.env.ATELIER_ORIGIN||'http://127.0.0.1:5281';
const report=join(dir,'browser');mkdirSync(report,{recursive:true});
const key='yeoni-atelier.dev-expedition.v4';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,args:['--mute-audio','--disable-background-networking']});
const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce',serviceWorkers:'block'});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
page.setDefaultTimeout(20000);
const source=readFileSync(new URL('../../src/rpg/screen.js',import.meta.url),'utf8');
// 캔버스의 좌표 판정 다음 단계인 이동 미리보기와 행동 선택부터 조작한다. 명령은 화면의 확인 버튼으로 보낸다.
const driver=`
window.playOrder=async c=>{
 const click=selector=>{
  const b=document.querySelector(selector);
  if(!b||b.disabled)throw Error('조작 불가 '+selector);
  b.click();
 };
 if(busy||lab.inert||s.revision!==c.revision)throw Error('차례 불일치 '+s.revision);
 if(c.type==='oath'){
  click('#mooncards');
  if(c.target)click('[data-foe="'+c.target+'"]');
  for(const k of c.picks)click('[data-slot="'+k+'"]');
  click('[data-go]');
  await new Promise(res=>setTimeout(res,0));
 }else if(c.type==='turn'){
  handle('unit:'+c.id);
  await destination(c.path.at(-1)||pos(s.units[c.id]));
  const i=ui.preview.actions.findIndex(a=>a.action===c.action&&(a.target??null)===(c.target??null)&&(a.to??null)===(c.to??null));
  if(i<0)throw Error('행동 미리보기 불일치 '+JSON.stringify(c));
  handle('choice:'+i);
  if(ui.choice)handle('confirm');
 }else if(c.type==='link')handle('link:'+(c.to||''));
 else if(c.type==='end')handle('do:end');
 else throw Error(c.type);
 if(s.revision!==c.revision+1)throw Error('미확정 '+JSON.stringify(c));
 return s.result;
};`;
await page.route('**/*',r=>{
 const url=r.request().url();
 if(!url.startsWith(origin+'/')||url.includes('/__atelier-music/'))return r.abort();
 if(url.endsWith('/src/rpg/screen.js'))return r.fulfill({contentType:'text/javascript',body:source+'\n'+driver});
 return r.continue();
});
let n=Number(process.argv[3]||1);
try{
 await page.goto(origin+'/release.json');
 for(;n<=Number(process.argv[4]||52);n++){
  const label=String(n).padStart(2,'0'),input=join(dir,label+'.json');
  assert.ok(existsSync(input),input);
  const {career,profile,cafe,run,stats}=JSON.parse(readFileSync(input));
  await page.evaluate(({key,start,dev,cafe})=>{
   localStorage.setItem(key,JSON.stringify(start));localStorage.setItem(dev,JSON.stringify(cafe));
  },{key,start:{career,profile,run:{...run,commandLog:[]}},dev:SAVE_KEYS.dev,cafe});
  await page.goto(origin+'/lab.html?dev=1&stage='+stats.id);
  await page.waitForFunction(()=>typeof window.playOrder==='function');
  const intro=await page.evaluate(()=>{
   const t=document.querySelector('#novel').innerText;
   if(document.querySelector('#lab').inert)document.querySelector('[data-nv=end]').click();
   return t;
  });
  await page.waitForFunction(()=>!document.querySelector('#lab').inert);
  const done=await page.evaluate(async logs=>{
   let result;
   for(const c of logs)result=await window.playOrder(c);
   return result;
  },run.commandLog);
  assert.equal(done,'win');
  const {stored,text}=await page.evaluate(k=>({stored:JSON.parse(localStorage.getItem(k)),text:document.querySelector('#modal').innerText}),key);
  assert.deepEqual(stored.run.commandLog,run.commandLog);
  assert.ok(stored.career.wins[stats.id]);
  assert.match(text,/승리/);
  if([1,18,32,49,52].includes(n))await page.screenshot({path:join(report,label+'.jpg'),quality:85});
  assert.deepEqual(errors,[]);
  const record={n,id:stats.id,turns:stats.round,commands:run.commandLog.length,result:done,intro,text};
  writeFileSync(join(report,label+'.json'),JSON.stringify(record));
  console.log(label,stats.id,done,run.commandLog.length);
 }
}catch(e){
 await page.screenshot({path:join(report,'failure-'+n+'.jpg'),quality:85});
 console.error(n,errors);throw e;
}finally{await browser.close()}
