import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const dir=process.env.ATELIER_QA_DIR||'tmp/battle04',origin=process.env.ATELIER_ORIGIN||'http://127.0.0.1:5281';
await mkdir(dir,{recursive:true});

try{
 const page=await browser.newPage({viewport:{width:1040,height:682}});
 await page.goto(origin+'/lab.html');
 const count=await page.evaluate(async()=>{
  const {atlas,perform,zombie}=await import('/src/render/lantern-art.js');
  const {allySheets}=await import('/src/render/ensemble.js');
  const images=[...new Set(Object.values(allySheets)),'horde','shades','cast','tiles'];
  const wait=async name=>{
   for(let n=0;n<130;n++){
    if(atlas(name))return;
    await new Promise(r=>setTimeout(r,90));
   }
   throw Error(name);
  };
  await Promise.all(images.map(wait));
  const bases=await Promise.all(['rabbit1','boss-01'].map(async id=>{
    const img=new Image();img.src='/assets/illustrated/tactics/'+id+'.webp';await img.decode();return img;
  }));
  const board=document.createElement('canvas');board.width=1040;board.height=682;
  document.body.replaceChildren(board);document.body.style.cssText='margin:0;display:block';
  const c=board.getContext('2d',{willReadFrequently:true});
  c.fillStyle='#123b40';c.fillRect(0,0,1040,682);
  c.textAlign='center';c.fillStyle='#fff0c8';c.font='bold 18px sans-serif';
  const heroes=['seohanbi_tiger','neo_cat','luna','yeoni_pig'];
  const labels=['서한비','영냥이','루나','연이','청토끼 좀비','길목 경비'];
  const poses=[['idle',0],['walk',.32],['attack',.18],['attack',.58],['special',.68],['hit',.36],['fall',.91]];
  const titles=['대기','이동','준비','공격','기술','피격','쓰러짐'];
  let drawn=0;
  for(let i=0;i<6;i++){
   const top=48+i*105;
   c.fillStyle='#ffedbd';c.font='bold 17px sans-serif';c.fillText(labels[i],72,top+56);
   for(const [j,[clip,t]] of poses.entries()){
    const x=198+128*j;
    c.fillStyle='#ffe7b8';if(!i)c.fillText(titles[j],x,32);
    c.clearRect(x-62,top,124,102);
    if(i<4)perform(c,heroes[i],2,clip,t,x,top+96,116);
    else if(clip!=='special')zombie(c,i===4?'shambler':'boss1',1,clip,t,x,top+94,96,bases[i-4]);
    else {c.fillStyle='#a58357';c.fillText('—',x,top+57);continue}
    if(!c.getImageData(x-61,top,122,102).data.some((v,k)=>k%4===3&&v>100))throw Error(labels[i]+clip);
    c.save();c.globalCompositeOperation='destination-over';c.fillStyle=i%2?'#f6e4c0':'#fff7e3';
    c.fillRect(x-62,top,124,102);c.restore();drawn++;
   }
  }
  return drawn;
 });
 assert.equal(count,40);
 await page.locator('canvas').first().screenshot({path:dir+'/poses.png'});
 console.log(count,'frames');
}finally{await browser.close()}
