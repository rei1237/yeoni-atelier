import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const origin='http://127.0.0.1:5281', dir=process.env.ATELIER_QA_DIR||'tmp/lab';
await mkdir(dir,{recursive:true});
const errors=[];
function watch(p){p.setDefaultTimeout(4000);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,120))});}
const shot=(p,name)=>p.screenshot({path:dir+'/'+name+'.png',scale:'css'});
import {readdir,writeFile} from 'node:fs/promises';
const list=(await readdir('assets',{recursive:true})).map(p=>p.replaceAll('\\','/')).filter(p=>/\.(webp|svg|png)$/i.test(p)).sort();
try{
 const p=await browser.newPage({viewport:{width:1100,height:810}});watch(p);
 await p.goto(origin+'/lab.html?dev=1');
 const report=[];
 for(let i=0;i<list.length;i+=100){
  const page=await browser.newPage({viewport:{width:1100,height:810}});
  await page.goto(origin+'/lab.html?dev=1');
  await page.setContent('<style>body{margin:0;display:grid;grid-template-columns:repeat(10,110px);font:10px sans-serif;background:#bcc5cd}div{height:81px;text-align:center;white-space:nowrap;overflow:hidden}img{display:block;object-fit:contain;width:109px;height:68px}</style>');
  const data=await page.evaluate(async({paths,origin,i})=>Promise.all(paths.map(async(path,j)=>{
   const box=document.createElement('div'),img=new Image();
   img.src=origin+'/assets/'+path;box.append(img,(i+j)+' '+path.split('/').pop().split('.')[0]);document.body.append(box);
   await img.decode();return {path,width:img.naturalWidth,height:img.naturalHeight};
  })),{paths:list.slice(i,i+100),origin,i});
  report.push(...data);await shot(page,'assets-'+i);await page.close();
 }
 await writeFile(dir+'/assets.json',JSON.stringify(report,null,1));console.log(report.length);
}finally{await browser.close()}
