import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {MUSIC_CATALOG} from '../../src/data/music-catalog.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
import {program} from '../../src/audio/service-bgm.js';
const allowed=new Set(['title','cafe','shift','farm','journey','boss','eclipse','return'].flatMap(program).map(id=>MUSIC_CATALOG.find(t=>t.id===id).url));
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
try{
 const p=await browser.newPage({viewport:{width:360,height:740},hasTouch:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
  const audio=window.Audio;window.media=[];
  window.Audio=class extends audio{constructor(...args){super(...args);media.push(this)}};
 });
 const origin=process.env.ATELIER_PREVIEW||'http://127.0.0.1:5281';
 const requests=[];
 p.on('request',r=>{if(r.resourceType()==='media')requests.push(r.url())});
 for(const mode of [null,'0','1']){
  await p.goto(origin+'/lab.html?dev=1&stage=title');
  await p.evaluate(async mode=>{
   if(mode)localStorage.setItem('yeoni-atelier.dev-expedition.score.v1.ost',mode);
   window.mix=await import('/src/audio/score.js');
  },mode);
  if(mode)await p.reload();
  await p.tap('[data-op=settings]');
  await p.evaluate(async()=>{window.mix=await import('/src/audio/score.js')});
  for(const scene of ['title','prologue','cafe','shift','farm','journey','camp','battle','boss','eclipse','victory','return']){
   await p.evaluate(id=>mix.scoreScene(id),scene);
   await p.waitForFunction(()=>mix.scoreStatus().notes>0||mix.scoreStatus().streaming);
   assert.equal(await p.evaluate(()=>mix.scoreStatus().theme),scene);
  }
  await p.goto(origin+'/?dev=1&visit=home');
  await p.waitForFunction(()=>!!window.__yeoni);
  if(mode){
   await p.evaluate(()=>localStorage.setItem('yeoni-atelier.dev-expedition.library.v1',JSON.stringify({stream:true,track:'yeoni-08'})));
   await p.reload();await p.waitForFunction(()=>!!window.__yeoni);
  }
  await p.keyboard.press('Shift');
  await p.evaluate(async()=>{window.a=await import('/src/ui/audio.js');window.mix=await import('/src/audio/score.js')});
  await p.waitForFunction(()=>mix.scoreStatus().playing);
  assert.ok(requests.every(url=>allowed.has(url)),requests.join(' '));console.log(mode,'연주곡 목록 검사',requests.length);
 }
 const pick=id=>p.evaluate(id=>a.audioAction('track',id),id);
 for(const id of ['yeoni-08','destinycafe-05','destinycafe-06','yeoni-02','yeoni-09','yeoni-04']){
  await pick(id);
  await p.waitForFunction(()=>media.some(a=>!a.paused&&a.currentTime>.45&&a.webkitAudioDecodedByteCount>0),null,{timeout:20000});
  assert.equal(await p.evaluate(()=>media.find(a=>!a.paused).src),new URL(MUSIC_CATALOG.find(t=>t.id===id).url).href);
  console.log(id,await p.evaluate(()=>media.find(a=>!a.paused).webkitAudioDecodedByteCount));
 }
 await p.evaluate(()=>{const el=media.find(a=>!a.paused);el.currentTime=el.duration-.3});
 await p.waitForFunction(()=>mix.scoreStatus().playing&&!a.audioStatus().current);
 await pick('yeoni-08');await p.reload();await p.waitForFunction(()=>!!window.__yeoni);await p.keyboard.press('Shift');
 await p.evaluate(async()=>{window.a=await import('/src/ui/audio.js');window.mix=await import('/src/audio/score.js')});
 assert.equal(await p.evaluate(()=>a.audioStatus().current),'');
 await p.route('https://music.code-destiny.com/**',r=>r.abort());
 await pick('yeoni-04');
 await p.waitForFunction(()=>a.audioStatus().error&&mix.scoreStatus().playing);
 assert.deepEqual(errors,[]);console.log('선곡 종료·재시작·요청 실패 시 자동 모드 복귀 OK');
}finally{await browser.close()}
