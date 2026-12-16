// 개발판 Chrome의 실제 AudioDestination 직전 모노 PCM을 읽는다. 사용자 마이크나 시스템 볼륨에 접근하지 않는다.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
const field=process.argv.includes('--field');
const origin=process.env.ATELIER_PREVIEW||'http://127.0.0.1:5281',dir=(process.env.ATELIER_QA_DIR||'tmp/score')+(field?'/field':'');
await mkdir(dir,{recursive:true});
const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
// 공개 미디어 재생은 service-bgm에서 확인하고 여기서는 연결 실패 시 믹서의 출력을 측정한다.
await p.route('https://music.code-destiny.com/**',r=>r.abort());
const errors=[],measures=[];
p.setDefaultTimeout(45000);
p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
await p.addInitScript(()=>{
 // 외부 음원은 별도 ost.mjs에서 확인한다. 이 검사는 로컬 악보의 PCM을 수집한다.
 const raw=AudioNode.prototype.connect;
 window.pcm=[];window.count=0;
 AudioNode.prototype.connect=function(target,...args){
  if(target===this.context.destination){
   const context=this.context;
   const capture=context.createScriptProcessor(1024,1,1);
   window.rate=context.sampleRate;window.count++;
   capture.onaudioprocess=e=>window.pcm.push(e.inputBuffer.getChannelData(0).slice());
   raw.call(this,capture);raw.call(capture,target);
  }
  return raw.call(this,target,...args);
 };
});
async function level(label,wait=650,silent=false){
 const start=await p.evaluate(()=>pcm.length);
 await p.waitForFunction(index=>pcm.length>=index+4,start);
 await p.waitForTimeout(wait);
 const row=await p.evaluate(({start,label})=>{
  let energy=0,n=0,peak=0;
  for(const frame of pcm.slice(start))for(const x of frame){energy+=x*x;peak=Math.max(peak,Math.abs(x));n++}
  return {label,rms:+Math.sqrt(energy/n).toFixed(6),peak:+peak.toFixed(6),outputs:window.count};
 },{start,label});
 measures.push(row);console.log(row);
 assert.equal(row.outputs,1);
 assert.ok(row.peak<.99,label+' 클리핑');
 assert.ok(silent?row.peak<.0001:row.rms>.0008,label+' 출력 확인');
}
async function wav(name){
 const {bytes,sampleRate}=await p.evaluate(()=>{
  const flat=new Int16Array(pcm.length*1024);let i=0;
  for(const frame of pcm)for(const x of frame)flat[i++]=Math.round(x*32767);
  let data='';const array=new Uint8Array(flat.buffer);
  for(let n=0;n<array.length;n+=8192)data+=String.fromCharCode(...array.subarray(n,n+8192));
  return {bytes:btoa(data),sampleRate:rate};
 });
 const body=Buffer.from(bytes,'base64'),header=Buffer.alloc(44);
 header.write('RIFF');header.writeUInt32LE(36+body.length,4);header.write('WAVEfmt ',8);
 header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(1,22);
 header.writeUInt32LE(sampleRate,24);header.writeUInt32LE(sampleRate*2,28);
 header.writeUInt16LE(2,32);header.writeUInt16LE(16,34);header.write('data',36);header.writeUInt32LE(body.length,40);
 await writeFile(dir+'/'+name+'.wav',Buffer.concat([header,body]));
}
const status=()=>p.evaluate(()=>window.mix.scoreStatus());
const scene=name=>p.evaluate(name=>mix.scoreScene(name),name);
const mix=async()=>p.evaluate(async()=>{window.mix=await import('/src/audio/score.js')});
const op=name=>p.locator('[data-op="'+name+'"]').first().tap();
const volume=(k,v)=>p.locator('[data-score="'+k+'"]').fill(String(v));
try{
 await p.goto(origin+'/lab.html?dev=1&stage='+(field?'garden':'title'));
 if(field){
  await p.locator('[data-nv=end]').first().waitFor();await mix();
  assert.equal((await status()).context,'locked');
  await p.locator('[data-nv=end]').first().tap();
  if(await p.locator('.nv-confirm button').count())await p.locator('.nv-confirm button').last().tap();
  await op('menu');
 }else{
  await p.locator('[data-op=settings]').waitFor();await mix();
  assert.equal((await status()).context,'locked');await op('settings');
 }
 await p.locator('[data-score=music]').waitFor();
 await level('첫 입력',1500);
 if(field){
  await p.waitForFunction(()=>mix.scoreStatus().source==='destinycafe-05');
  await volume('air',0);await p.waitForTimeout(350);
  await p.evaluate(()=>{pcm.length=0});
  await level('Moonlit Tea House · 전장 음악 단독',7500);
  await wav('tea-house');
  await p.evaluate(()=>{pcm.length=0});
 }
 await p.screenshot({path:dir+'/score-settings.png',scale:'css'});
 await volume('music',0);await volume('air',0);
 await p.waitForTimeout(450);await level('음악·환경음 0',330,true);
 await p.evaluate(()=>mix.cue('confirm'));await level('확인음',135);
 if(field){
  // 배경을 끈 뒤 실제 첫 이동과 일반 공격을 분리해 기록한다.
  await op('close');await op('unit:neo');
  for(const key of ['ArrowLeft','ArrowUp','ArrowUp','Enter'])await p.keyboard.press(key);
  await op('act:attack');
  if(!await p.locator('[data-op=confirm]').count())await p.locator('[data-op^="choice:"]').first().tap();
  await op('confirm');
  await level('꽃등 마을 영냥이 첫 공격',1170);
  await p.waitForFunction(()=>!document.querySelector('[data-op=skip]'));
  await op('menu');
 }
 await volume('music',52);await volume('air',36);
 await scene('prologue');await level('프롤로그',1200);
 await scene('anomaly');await level('멎는 시계',1050);
 await scene('journey');await level('지도',1100);
 await scene('battle');
 for(const kind of ['ally','step','windup','slash','charge','ultimate','rewind']){
  await p.evaluate(k=>mix.cue(k),kind);await level(kind,kind==='ultimate'?770:245);
 }
 await scene('victory');await level('승리',1500);
 await scene('return');await level('귀환',1200);
 await wav('moon');
 await p.evaluate(()=>{for(let i=0;i<250;i++){mix.cue('ultimate');mix.scoreScene(i%2?'camp':'journey')}});
 assert.ok((await status()).voices<=24);
 await p.waitForTimeout(1100);
 assert.equal((await status()).voices,0);assert.ok((await status()).notes<24);
 await p.locator('[data-score=mute]').check();
 await p.waitForTimeout(380);await level('전체 음소거',350,true);
 await volume('music',27);await p.reload();await mix();
 assert.deepEqual((await status()).mix,{music:.27,sfx:.68,air:.36,mute:true});
 await p.goto(origin+'/?dev=1&visit=home');await mix();
 await p.waitForFunction(()=>!!window.__yeoni);
 await p.keyboard.press('Shift');
 await p.waitForTimeout(440);await level('카페 음소거 복원',300,true);
 await p.evaluate(async()=>{
  window.cafe=await import('/src/ui/audio.js');
  const box=document.createElement('div');box.innerHTML=mix.scoreControls();document.body.append(box);
  box.querySelector('input').click();cafe.setAudioScene('cafe');
 });
 await level('카페',820);
 await p.evaluate(()=>{cafe.setAudioScene('farm');cafe.cafeSound({type:'farmAction',kind:'water'})});
 await level('농장 물주기');
 await p.evaluate(()=>cafe.reserveActivityAudio(true));
 await p.waitForTimeout(480);await level('공연 음원 우선권',320,true);
 await p.evaluate(()=>cafe.reserveActivityAudio(false));await level('공연 종료');
 await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});
 await p.waitForFunction(()=>mix.scoreStatus().context==='suspended');
 assert.equal((await status()).playing,false);
 await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))});
 await level('표시 복귀');
 await p.goto(origin+'/',{waitUntil:'domcontentloaded'});await p.waitForLoadState('load');
 await p.waitForSelector('#boot-screen',{state:'hidden'});await p.touchscreen.tap(12,12);
 await p.waitForFunction(async()=> (await import('/src/audio/score.js?cafe')).scoreStatus().playing);
 assert.equal(await p.evaluate(()=>localStorage.getItem('yeoni-atelier.cafe.score.v1')),null);
 await level('일반 카페 독립 악보',1100);
 await p.evaluate(()=>localStorage.setItem('yeoni-atelier.audio.v1',JSON.stringify({volume:0,track:'yeoni-08'})));
 await p.reload();await p.waitForSelector('#boot-screen',{state:'hidden'});await p.touchscreen.tap(12,12);
 await p.waitForFunction(async()=> (await import('/src/audio/score.js?cafe')).scoreStatus().playing);
 await p.waitForTimeout(650);await level('일반 카페 이전 음량 0',500,true);
 assert.deepEqual(errors,[]);
 await writeFile(dir+'/measurements.json',JSON.stringify(measures,null,2));
}finally{await browser.close()}
