// 실제 브라우저 렌더러의 전 방향 표본과 실패 경로. 진행 저장은 쓰지 않는다.
import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const dir=process.env.ATELIER_QA_DIR,origin=process.env.ATELIER_PREVIEW||'http://127.0.0.1:5281';
if(!dir||!['127.0.0.1','localhost'].includes(new URL(origin).hostname))throw Error('로컬 검수 전용');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
try{
 const page=await browser.newPage();
 await page.goto(origin+'/src/render/moon-layout.js');
 const results=await page.evaluate(async()=>{
  const {warmMoon,paintMoon,releaseMoon}=await import('/src/render/moon-actor.js');
  const {ENEMIES}=await import('/src/data/hunt-kit.js');
  const {bearings,clips,stride}=await import('/src/render/moon-layout.js');
  const canvas=document.createElement('canvas');
  canvas.width=1340;canvas.height=22*106+58;
  const c=canvas.getContext('2d');
  c.fillStyle='#101928';c.fillRect(0,0,canvas.width,canvas.height);
  c.font='bold 17px "Malgun Gothic"';c.textAlign='center';c.fillStyle='#fae4ac';
  const titles=['정면','왼쪽','오른쪽','뒷모습','준비','공격','피격','균형 회복','쓰러짐','마지막 자세'];
  titles.forEach((label,i)=>c.fillText(label,215+112*i,35));
  let count=0,row=0;
  for(const id of ['neo_cat',...Object.keys(ENEMIES)]){
   if(!await warmMoon(id))throw Error(id);
   const y=58+106*row;
   if(row%2===0){c.fillStyle='#1c3044';c.fillRect(0,y,1340,106)}
   c.fillStyle='#f4e7cd';c.fillText(ENEMIES[id]?.name||'영냥이',84,y+59);
   const samples=[...bearings.map(d=>[d,'walk',.1]),['right','attack',.19],['right','attack',id==='neo_cat'?.26:.51],['down','hit',.26],['down','hit',.77],['left','fall',.47],['left','fall',1]];
   samples.forEach((sample,i)=>paintMoon(c,id,...sample,215+112*i,y+85,78));
   for(const dir of bearings)for(const [clip,[offset,n]] of Object.entries(clips)){
    if(offset>=stride(id))continue;
    for(let i=0;i<n;i++){
     if(!paintMoon(c,id,dir,clip,(i+.25)/n,-200,-200,82))throw Error(id);
     count++;
    }
   }
   releaseMoon();row++;
  }
  return {count,png:canvas.toDataURL().split(',')[1]};
 });
 assert.equal(results.count,4272);
 await writeFile(dir+'/poses.png',Buffer.from(results.png,'base64'));
 await page.route('**/art/moon-motion/neo_cat.webp',route=>route.abort());
 const missing=await page.evaluate(async()=>{
  const {warmMoon,paintMoon}=await import('/src/render/moon-actor.js');
  const ready=await warmMoon('neo_cat');
  return [ready,paintMoon(null,'neo_cat','up','walk',.5,0,0,80)];
 });
 assert.deepEqual(missing,[false,false]);
 console.log(results.count,'셀 호출 · 22종 표본 · 로드 실패 시 기존 렌더러에 위임');
}finally{await browser.close()}
