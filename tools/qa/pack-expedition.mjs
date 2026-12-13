import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
// 원 제작 프로젝트에서 검수한 8열 10행 투명 시트를 전장 표시 크기로 패킹한다.
try{
 const base=process.argv[2];
 const p=await browser.newPage();
 await mkdir('assets/illustrated/expedition',{recursive:true});
 for(const [id,file] of Object.entries({yeoni:'yeon-motion',neo:'neo-motion',luna:'ln-sequence',yun:'yun-sequence'})){
  const raw=await readFile(join(base,file+'.webp'));
  const data=await p.evaluate(async b=>{
   const img=new Image();img.src='data:image/webp;base64,'+b;await img.decode();
   if(img.width*10!==img.height*8)throw Error('원격자 규격 오류');
   const cv=document.createElement('canvas'),n=80;
   cv.width=8*n;cv.height=10*n;
   const c=cv.getContext('2d');c.imageSmoothingQuality='high';
   const w=img.width/8;
   for(let i=0;i<80;i++){
    const x=i%8,y=i>>3;
    c.drawImage(img,x*w,y*w,w,w,x*n,y*n,n,n);
   }
   return cv.toDataURL('image/webp',.77).split(',')[1];
  },raw.toString('base64'));
  const bytes=Buffer.from(data,'base64');
  console.log(id,bytes.length);await writeFile('assets/illustrated/expedition/'+id+'.webp',bytes);
 }
}finally{await browser.close()}
