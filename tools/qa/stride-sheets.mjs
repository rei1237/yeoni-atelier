// 투명 여백에서 셀 경계를 찾아 발과 중심 좌표만 기록한다. 게임 도중에는 픽셀을 읽지 않는다.
import {createRequire} from 'node:module';
import {mkdir,readdir,writeFile,readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const dir=process.env.ATELIER_QA_DIR||'tmp/stride5',origin=process.env.ATELIER_PREVIEW||'http://127.0.0.1:5281';
const files=(await readdir('art/stride')).filter(f=>f.endsWith('.png')).sort();
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
await mkdir(dir,{recursive:true});
try{
 const p=await browser.newPage({viewport:{width:1152,height:Math.max(600,files.length*90)}});
 await p.goto(origin+'/lab.html');
 const rows=await p.evaluate(async files=>{
  const sample=document.createElement('canvas'),sheet=document.createElement('canvas');
  document.body.replaceChildren(sample);sample.width=1152;sample.height=files.length*90;
  const view=sample.getContext('2d'),out={};
  for(const [n,file] of files.entries()){
   const id=file.slice(0,-4),img=new Image();img.src='/art/stride/'+file;await img.decode();
   const w=sheet.width=img.width,h=sheet.height=img.height;
   const ctx=sheet.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
   const px=ctx.getImageData(0,0,w,h).data;
   const alpha=(x,y)=>px[4*(y*w+x)+3];
   function cuts(len,mass){
    const edges=[0];
    for(let j=1;j<6;j++){
     const ideal=len*j/6;let best=Infinity,at=0;
     for(let i=Math.round(ideal-58);i<ideal+58;i++){
      const score=mass[i]+(mass[i-1]+mass[i+1])*.45+Math.abs(i-ideal)*.08;
      if(score<best){best=score;at=i}
     }
     edges.push(at);
    }
    return [...edges,len];
   }
   const ys=new Uint16Array(h);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(alpha(x,y)>130)ys[y]++;
   const vertical=cuts(h,ys),rows=[];
   view.fillStyle=n%2?'#103f46':'#28545b';view.fillRect(0,n*90,1152,90);
   view.fillStyle='#ffedbf';view.font='14px sans-serif';view.fillText(id.replace('mob_',''),6,n*90+46);
   for(let r=0;r<6;r++){
    const top=vertical[r]+1,end=vertical[r+1]-1,xs=new Uint16Array(w);
    for(let y=top;y<end;y++)for(let x=0;x<w;x++)if(alpha(x,y)>130)xs[x]++;
    const horizontal=cuts(w,xs);
    for(let j=0;j<6;j++){
     const l=horizontal[j]+1,right=horizontal[j+1]-1;
     let weight=0,sum=0,bottom=top,start=end,min=right,max=l;
     for(let y=top;y<end;y++)for(let x=l;x<right;x++){
      if(alpha(x,y)<140)continue;
      weight++;sum+=x;bottom=Math.max(y,bottom);start=Math.min(y,start);min=Math.min(min,x);max=Math.max(max,x);
     }
     if(weight<1200||weight>(end-top)*(right-l)*.94)throw Error(id+' 행 '+r+' 열 '+j+' 면적 '+weight);
     const anchor=Math.round(sum/weight);
     rows.push([l,top,right-l,end-top,anchor,bottom]);
     if(j===1||j===3){
      const x=139+(r*2+(j===3?1:0))*87;
      view.drawImage(img,l,top,right-l,end-top,x+(l-anchor)*.37,n*90+83+(top-bottom)*.37,(right-l)*.37,(end-top)*.37);
     }
    }
   }
   out[id]=rows;
  }
  return out;
 },files);
 const source='// tools/qa/stride-sheets.mjs --write · 각 칸의 x, y, 폭, 높이, 중심, 발선\nexport const frames={\n'+
  Object.entries(rows).map(([key,a])=>' '+JSON.stringify(key)+':[\n'+Array.from({length:6},(_,i)=>'  '+a.slice(i*6,i*6+6).map(f=>JSON.stringify(f)).join(',')).join(',\n')+'\n ]').join(',\n')+'\n};\n';
 const path='src/render/stride-frames.js';
 if(process.argv.includes('--write'))await writeFile(path,source);
 else assert.equal(await readFile(path,'utf8').then(s=>s.replaceAll('\r','')),source);
 await p.locator('canvas').screenshot({path:dir+'/sheets.png'});
 console.log(files.length,'sheets',files.length*36,'cells');
}finally{await browser.close()}
