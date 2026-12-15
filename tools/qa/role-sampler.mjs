// 게임 렌더러가 실제로 선택한 칸을 비교한다. 원본 시트에는 손대지 않는다.
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const dir=process.env.ATELIER_QA_DIR||'tmp/roles';
const cast=[
 [
  "raid_runner",
  "날쌘발"
 ],
 [
  "raid_guard",
  "방패병"
 ],
 [
  "raid_porter",
  "짐꾼"
 ],
 [
  "raid_signal",
  "신호수"
 ],
 [
  "raid_lurker",
  "매복병"
 ],
 [
  "rabbit_scout",
  "청토끼 정찰병"
 ],
 [
  "rabbit_brute",
  "변이 청토끼"
 ],
 [
  "boss_brute",
  "변이 청토끼 대장"
 ],
 [
  "boss_stalker",
  "달그늘 추적자"
 ],
 [
  "boss_blob",
  "늪의 검은 덩어리"
 ],
 [
  "boss_lord",
  "검은 손 군주"
 ],
 [
  "boss_clock",
  "멈춘 시계의 그림자"
 ],
 [
  "boss_thorn",
  "가시 십자"
 ],
 [
  "boss_core",
  "흑월의 핵"
 ],
 [
  "s_spitter",
  "잉크 방울"
 ],
 [
  "s_splitter",
  "갈라진 태엽"
 ],
 [
  "s_gunner",
  "그늘 사수"
 ],
 [
  "s_hulk",
  "종탑지기"
 ],
 [
  "s_boss1",
  "멈춘 시계"
 ],
 [
  "z_runner",
  "굶주린 청토끼"
 ],
 [
  "z_spitter",
  "산성 토사체"
 ],
 [
  "z_splitter",
  "기생 숙주"
 ],
 [
  "z_gunner",
  "탄환 사냥꾼"
 ]
];
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
try{
 const page=await browser.newPage({viewport:{width:1260,height:1260}});
 await page.goto((process.env.ATELIER_PREVIEW||'http://127.0.0.1:5281')+'/lab.html');
 await page.evaluate(async cast=>{
  const {perform,atlas}=await import('/src/render/lantern-art.js');
  const {enemySheet}=await import('/src/render/stride-art.js');
  const cv=document.createElement('canvas');cv.width=cv.height=1260;
  document.body.replaceChildren(cv);document.body.style='display:block;margin:0';
  const c=cv.getContext('2d');
  c.fillStyle='#123c40';c.fillRect(0,0,1260,1260);
  c.fillStyle='#ffedca';c.font='bold 25px sans-serif';c.fillText('연이의 아틀리에     /     적의 움직임',24,41);
  c.textAlign='right';c.font='bold 18px sans-serif';c.fillText('접근　　　　공격　　　　퇴장',1228,40);
  c.textAlign='left';
  for(const [i,[form,name]] of cast.entries()){
   const start=performance.now();
   while(!atlas('../stride/'+enemySheet(form))){
    if(performance.now()-start>6500)throw Error(form);
    await new Promise(r=>setTimeout(r,25));
   }
   const x=20+i%3*410,y=64+Math.floor(i/3)*149;
   c.fillStyle=i<5?'#fff3da':i<14?'#e7e5fa':i<19?'#cbdfeb':'#cfeade';
   c.beginPath();c.roundRect(x,y,400,141,15);c.fill();
   c.fillStyle='#173a41';c.font='bold 17px sans-serif';c.fillText(name,x+16,y+24);
   for(const [j,clip] of ['walk','attack','fall'].entries()){
    if(!perform(c,form,j===0?0:2,clip,[.27,.6,.86][j],x+69+j*129,y+132,106))throw Error(form);
   }
  }
 },cast);
 await page.locator('canvas').screenshot({path:dir+'/roles.png'});
 console.log(cast.length,'role previews');
}finally{await browser.close()}
