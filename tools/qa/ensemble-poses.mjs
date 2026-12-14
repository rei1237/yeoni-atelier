import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const dir=process.env.ATELIER_QA_DIR||'tmp/ensemble';
await mkdir(dir,{recursive:true});
try{
 const page=await browser.newPage({viewport:{width:1120,height:1274}});
 await page.goto((process.env.ATELIER_PREVIEW||'http://127.0.0.1:5281')+'/lab.html');
 const count=await page.evaluate(async()=>{
  const {pose,allySheets}=await import('/src/render/ensemble.js');
  const ids=['hostess',...new Set(Object.values(allySheets))];
  const canvas=document.createElement('canvas');canvas.width=1120;canvas.height=98*ids.length;
  document.body.replaceChildren(canvas);const c=canvas.getContext('2d',{willReadFrequently:true});
  const tmp=document.createElement('canvas');tmp.width=tmp.height=112;
  const a=tmp.getContext('2d',{willReadFrequently:true});
  let count=0;
  for(const [i,id] of ids.entries()){
   const img=new Image();img.src='/art/lantern/'+id+'.png';await img.decode();
   const y=i*98;
   c.fillStyle=i%2?'#143442':'#204852';c.fillRect(0,y,1120,98);
   c.fillStyle='#fff2ca';c.font='16px sans-serif';c.fillText(id,6,y+52);
   const picks=i?[0,7,8,13,15,21,25,29,31,35]:[0,2,7,9,11,13,16,17,22,24];
   for(let k=0;k<(i?36:25);k++){
    a.clearRect(0,0,112,112);pose(a,img,id,k,false,56,97,88);
    const pixels=a.getImageData(0,0,112,112).data;
    const solid=pixels.reduce((n,v,j)=>n+(j%4===3&&v>135),0);
    if(solid<560||solid>7200)throw Error(id+' '+k+' '+solid);
    if(picks.includes(k))c.drawImage(tmp,97+102*picks.indexOf(k),y-6);
    count++;
   }
  }
  return count;
 });
 assert.equal(count,457);
 await page.locator('canvas').first().screenshot({path:dir+'/ensemble-poses.png'});
 console.log(count,'frames');
}finally{await browser.close()}
