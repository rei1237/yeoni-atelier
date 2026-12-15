// 영업으로 성장한 저장에서 엔진이 정산 직전에 만든 화면을 세 크기로 검수한다.
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {deserialize} from '../../src/core/save.js';
import {botHunt} from '../sim-hunt.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const origin=process.env.ATELIER_PREVIEW,dir=process.env.ATELIER_QA_DIR;
assert.ok(dir&&['127.0.0.1','localhost'].includes(new URL(origin).hostname));
const s=deserialize(await readFile(dir+'/return.json','utf8')).state;
assert.equal(s.meta.devData,false);
let result;
botHunt(s,s.hunter.maxStage,false,null,state=>{result=JSON.stringify(state)});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
try{
 const p=await browser.newPage();
 await p.goto(origin+'/');
 await p.waitForSelector('[data-action="game.new"]');
 await p.evaluate(async raw=>{
  const {overlayHtml}=await import('/src/ui/sheets.js');
  document.querySelector('#overlay').innerHTML=overlayHtml(JSON.parse(raw),{});
 },result);
 await p.waitForSelector('.hunt-result');
 for(const [width,height] of [[1440,900],[390,844],[844,390]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(450);
  await p.screenshot({path:dir+'/loot-'+width+'.png'});
  const [over,label,lines]=await p.locator('.hunt-result').evaluate(e=>{
   const label=e.querySelector('.kv span'),last=e.querySelector('.kv b:nth-child(6)');
   return [e.scrollWidth-e.clientWidth,label.clientWidth,last.textContent.length];
  });
  console.log(width,over,label,lines);
  assert.ok(over<3&&label>=100&&lines>25);
  await p.locator('[data-action="hunt.finish"]').scrollIntoViewIfNeeded();
 }
}finally{await browser.close()}
