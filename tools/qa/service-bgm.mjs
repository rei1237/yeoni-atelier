import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const origin=process.env.ATELIER_PREVIEW;
assert.ok(['127.0.0.1','localhost'].includes(new URL(origin).hostname));
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
try{
 const p=await browser.newPage();p.setDefaultTimeout(12000);
 p.on('pageerror',e=>console.log('error',e.message));
 await p.goto(origin+'/src/audio/score-notes.js');
 await p.evaluate(async()=>{
  document.body.innerHTML='<button>시작</button>';
  const Base=window.Audio;window.media=[];
  window.Audio=class extends Base{constructor(){super();media.push(this)}};
  window.a=await import('/src/ui/audio.js');
  window.mix=await import('/src/audio/score.js?cafe');
  document.body.insertAdjacentHTML('beforeend',mix.scoreControls());
  a.setAudioScene('cafe');
 });
 const scene=id=>p.evaluate(id=>a.setAudioScene(id),id);
 async function check(id){
  await p.waitForFunction(id=>mix.scoreStatus().source===id&&media.some(el=>!el.paused&&el.currentTime>.5&&el.webkitAudioDecodedByteCount>0),id);
  const s=await p.evaluate(()=>media.filter(el=>!el.paused).map(el=>[el.src.split('/').pop(),el.currentTime,el.volume,el.webkitAudioDecodedByteCount]));
  console.log(id,JSON.stringify(s));assert.equal(s.length,1);assert.ok(s[0][2]>0);
 }
 assert.equal(await p.evaluate(()=>media.some(a=>a.src)),false);
 await p.click('button');await check('destinycafe-03');
 const current=await p.evaluate(()=>media.at(-1).currentTime);
 await scene('shift');await scene('fever');await check('destinycafe-03');
 assert.ok(await p.evaluate(()=>media.at(-1).currentTime)>=current);
 await p.check('[data-score=mute]');assert.ok(await p.evaluate(()=>media.at(-1).muted));
 await p.uncheck('[data-score=mute]');
 await p.evaluate(()=>{const el=media.at(-1);el.currentTime=el.duration-.25});
 await check('destinycafe-05');
 for(const [key,id] of [['farm','dest1nova-34'],['huntPrep','dest1nova-35'],['hunt','dest1nova-38'],['huntDeep','dest1nova-39'],['huntBoss','dest1nova-37'],['huntResult','dest1nova-34']]){
  await scene(key);await check(id);
 }
 await p.evaluate(()=>{a.setStagePlayback('dest1nova-20')});
 await p.waitForFunction(()=>media.filter(el=>!el.paused).length===1&&!mix.scoreStatus().playing);
 await p.evaluate(()=>{a.setStagePlayback(null);document.body.dataset.activity='defense';a.reserveActivityAudio(true)});
 await check('dest1nova-36');
 await p.route('https://music.code-destiny.com/**',route=>route.abort());
 await p.evaluate(()=>a.reserveActivityAudio(false));
 await scene('hunt');await p.waitForFunction(()=>mix.scoreStatus().source==='score'&&mix.scoreStatus().notes>0);
 assert.ok(await p.evaluate(()=>media.every(el=>el.paused)));
 console.log('오프라인 악보 OK');
}finally{await browser.close()}
