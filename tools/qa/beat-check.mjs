// 5ms마다 고역 에너지의 상승량을 재서 채보와 가장 잘 겹치는 지연을 구간별로 비교한다.
// 원음 재생 장치의 지연과는 별개다. 음원 파일은 따로 보관하고 보고서에는 수치만 남긴다.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {RHYTHM_GRID} from '../../src/data/rhythm-grid.js';
import {albumGrid} from '../../src/data/album-grid.js';
const {chromium}=createRequire(import.meta.url)('playwright');
const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
try{
 const p=await b.newPage();
 const dir=process.env.ATELIER_QA_DIR;
 const full=process.argv.includes('--full');
 const grids=full?Object.fromEntries(Object.entries(albumGrid).map(([id,g])=>[id.slice(5),{sha256:g.sha256,ticks:g.analysis.beats}])):RHYTHM_GRID;
 for(const [id,g] of Object.entries(grids)){
  const bytes=readFileSync(dir+'/'+id+'.mp3');
  assert.equal(createHash('sha256').update(bytes).digest('hex'),g.sha256);
  const samples=await p.evaluate(async ({ticks,base64,full})=>{
   const audio=await new OfflineAudioContext(1,1,44100).decodeAudioData(Uint8Array.from(atob(base64),x=>x.charCodeAt(0)).buffer);
   const wave=audio.getChannelData(0),step=audio.sampleRate/200,onsets=[];
   let last=0;
   for(let n=0;n<(ticks.at(-1)+120)/5;n++){
    let power=0;
    for(let i=Math.max(1,Math.round(n*step));i<Math.round((n+1)*step);i++)power+=(wave[i]-wave[i-1])**2;
    const energy=Math.log(1+power*100);
    onsets.push(Math.max(0,energy-last));last=energy;
   }
   // 센 박은 4분음표. 15 ms 창의 합으로 부드럽게 한다.
   const beats=full?ticks:ticks.filter((_,i)=>!(i%2));
   return [0,1,2].map(part=>{
    const group=beats.slice(Math.floor(part*beats.length/3),Math.floor((part+1)*beats.length/3));
    return Array.from({length:37},(_,n)=>{
     const ms=(n-18)*5;
     const weight=group.reduce((sum,t)=>{
      const i=Math.floor((t+ms)/5);
      return sum+((onsets[i-1]||0)+(onsets[i]||0)+(onsets[i+1]||0));
     },0);
     return {ms,weight:Math.round(weight*100/group.length)/100};
    }).sort((a,b)=>b.weight-a.weight)[0];
   });
  },{ticks:g.ticks,base64:bytes.toString('base64'),full});
  console.log(id,samples);
 }
}finally{await b.close()}
