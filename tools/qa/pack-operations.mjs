import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {extraHeroes} from '../../src/rpg/crew.js';
import {reelKey} from '../../src/rpg/reels.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
try{
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 await page.route('**/*',async route=>{
  const {pathname,origin}=new URL(route.request().url());
  if(origin!=='http://atelier.local')return route.abort();
  if(pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html>'});
  if(!/^\/(src|assets|tools\/qa)\/[\w@./-]+$/.test(pathname))return route.abort();
  try{await route.fulfill({body:await readFile('.'+pathname),contentType:pathname.endsWith('.js')?'text/javascript':pathname.endsWith('json')?'application/json':'image/webp'})}catch{await route.abort()}
 });
 await page.goto('http://atelier.local/');
 const cast=[...['neo_cat','yeoni_pig','luna','yun@yun_garden',...extraHeroes,'cheongtokki','seohanbi_tiger'].map(form=>({actor:true,form,boss:['cheongtokki','seohanbi_tiger'].includes(form)})),
 ...['clock','heukwol_fragment','shade_hand','shade_blob','shade_bat','blue_rabbit'].map(form=>({form,boss:form==='heukwol_fragment'})),
 ...['guard','runner','porter','signal','lurker'].map(raid=>({form:'blue_rabbit',raid}))];
 for(const u of cast)u.enemy=!!u.boss||!u.actor;
 await page.evaluate(async list=>{
  const {loadAssetImages,hdImageFor}=await import('/src/render/assets.js');
  window.pack=(await import('/tools/qa/reel-art.js')).pack;
  const keys=['actors/neo_cat_attack',...list.filter(u=>u.actor).map(u=>'actors/'+u.form)];
  await loadAssetImages(undefined,{keys});
  keys.forEach(k=>hdImageFor(k,3));
 },cast);
 await page.waitForLoadState('networkidle');
 await mkdir('art/operations/cast',{recursive:true});
 for(const u of cast){
  const name=reelKey(u);
  if(process.argv[2]&&name!==process.argv[2])continue;
  for(let d=0;d<4;d++){
   const url=await page.evaluate(([u,d])=>window.pack(u,d),[u,d]);
   await writeFile('art/operations/cast/'+name+'-'+d+'.webp',Buffer.from(url,'base64'));
  }
  console.log(name);
 }
}finally{await browser.close()}
