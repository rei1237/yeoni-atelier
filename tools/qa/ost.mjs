import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {trackFor} from '../../src/rpg/soundtrack.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
try{
 const p=await browser.newPage({viewport:{width:360,height:740},hasTouch:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
  const audio=window.Audio;window.media=[];
  window.Audio=class extends audio{constructor(...args){super(...args);media.push(this)}};
 });
 const url='http://127.0.0.1:5281/lab.html?dev=1&stage=title';
 await p.goto(url);await p.waitForSelector('[data-op=settings]');
 await p.evaluate(async()=>{window.mix=await import('/src/rpg/score.js')});
 const state=()=>p.evaluate(()=>mix.scoreStatus());
 assert.equal((await state()).ost.title,null);
 await p.tap('[data-op=settings]');
 for(const scene of ['title','cafe','shift','farm','journey','boss']){
  await p.evaluate(id=>mix.scoreScene(id),scene);
  await p.waitForFunction(()=>mix.scoreStatus().ost.live&&mix.scoreStatus().ost.time>.84,null,{timeout:16000});
  const s=await state();
  const playing=await p.evaluate(()=>media.filter(a=>!a.paused&&a.volume>0).map(a=>[a.duration,a.volume,a.webkitAudioDecodedByteCount]));
  console.log(scene,s.ost.title,s.ost.time,playing);
  assert.equal(s.ost.title,trackFor(scene).name);assert.equal(playing.length,1);assert.ok(playing[0][2]>0);
  assert.equal(s.samples,4);
 }
 await p.evaluate(()=>mix.reserveScore(true));
 assert.equal((await state()).ost.live,false);
 assert.equal(await p.evaluate(()=>media.some(a=>!a.paused)),false);
 await p.evaluate(()=>mix.reserveScore(false));
 await p.waitForFunction(()=>mix.scoreStatus().ost.live);
 await p.tap('[data-score=mute]');assert.equal((await state()).ost.title,null);
 await p.tap('[data-score=mute]');
 await p.tap('[data-ost]');assert.equal((await state()).ost.title,null);
 await p.reload();await p.evaluate(async()=>{window.mix=await import('/src/rpg/score.js')});await p.tap('[data-op=settings]');
 assert.equal(await p.isChecked('[data-ost]'),false);
 await p.route('https://music.code-destiny.com/**',r=>r.abort());
 await p.tap('[data-ost]');
 await p.waitForFunction(()=>mix.scoreStatus().ost.failed&&mix.scoreStatus().notes>0);
 assert.deepEqual(errors,[]);console.log('공연 양보 · 음소거 · 설정 복원 · 연결 실패 시 악보 OK');
}finally{await browser.close()}
