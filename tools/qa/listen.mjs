import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const origin=process.env.ATELIER_PREVIEW,dir=process.env.ATELIER_QA_DIR;
assert.ok(['127.0.0.1','localhost'].includes(new URL(origin).hostname));
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
try{
 const p=await browser.newPage();
 // 저작권이 있는 스트리밍은 저장하지 않고 오프라인 장면 악보만 녹음한다.
 await p.route('https://music.code-destiny.com/**',r=>r.abort());
 await p.goto(origin+'/src/audio/score-notes.js');
 await p.evaluate(()=>{
  document.body.innerHTML='<button>장면 연주</button>';
  const connect=AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(dest,...args){
   if(dest===this.context.destination&&this instanceof DynamicsCompressorNode){
    const rec=this.context.createScriptProcessor(2048,1,1);
    rec.onaudioprocess=e=>{if(window.samples&&window.ctx===this.context)window.samples.push(...e.inputBuffer.getChannelData(0))};
    connect.call(this,rec);connect.call(rec,dest);
   }
   return connect.call(this,dest,...args);
  };
 });
 for(const name of process.argv.slice(2)){
  await p.evaluate(async name=>{
   window.music=await import('/src/audio/score.js'+(name==='garden'||name==='eclipse'?'':'?cafe'));
   document.querySelector('button').onclick=()=>{
    music.reserveScore(false);music.scoreScene(name);window.ctx=music.unlockScore();window.samples=[];
   };
  },name);
  await p.click('button');
  await p.waitForTimeout(6300);
  const data=await p.evaluate(()=>{
   const frames=samples,rate=ctx.sampleRate,ratio=rate/16000;
   const pcm=Array.from({length:Math.floor(frames.length/ratio)},(_,i)=>{
    const a=Math.floor(i*ratio),b=Math.floor((i+1)*ratio);
    let sum=0;for(let n=a;n<b;n++)sum+=frames[n];
    return Math.round(Math.min(1,Math.max(-1,sum/(b-a)))*32767);
   });
   const status=music.scoreStatus();music.reserveScore(true);window.samples=null;return {pcm,status};
  });
  const {pcm,status}=data;
  const size=pcm.length*2,buf=Buffer.alloc(44+size);
  buf.write('RIFF');buf.writeUInt32LE(36+size,4);buf.write('WAVEfmt ',8);
  buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);buf.writeUInt32LE(16000,24);
  buf.writeUInt32LE(32000,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(size,40);
  pcm.forEach((v,i)=>buf.writeInt16LE(v,44+2*i));
  const rms=Math.sqrt(pcm.reduce((sum,v)=>sum+v*v,0)/pcm.length)/32768;
  console.log(name,status.theme,status.source,pcm.length,rms.toFixed(5));assert.ok(rms>.0002);assert.ok(pcm.length>75000&&pcm.length<130000,'장면 길이 확인');
  await writeFile(dir+'/'+name+'.wav',buf);
 }
}finally{await browser.close()}
