// letter.mjs의 격리 저장과 공식 해시가 일치하는 로컬 음원만 사용한다.
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {PERFORMANCE_TRACKS,chartFor} from '../../src/data/rhythm-charts.js';
import {SAVE_KEYS,serialize,deserialize} from '../../src/core/save.js';
import {story} from './cafe-career.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const dir=process.env.ATELIER_QA_DIR,prefix=dir+'/'+(process.argv[2]||'check');
const initial=JSON.parse(readFileSync(dir+'/first-shift.json'));
const dev=initial.origins[0].localStorage.find(x=>x.name===SAVE_KEYS.dev);
const s=deserialize(dev.value).state;
assert.ok(s.meta.devData);story(s);dev.value=serialize(s);
const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
const p=await b.newPage({viewport:{width:1366,height:768},storageState:initial});
const errors=[],summary=[];
p.setDefaultTimeout(9000);
p.on('pageerror',e=>errors.push(e.message));
const shot=name=>p.screenshot({path:prefix+'-'+name+'.png'});
try{
 await p.addInitScript(()=>{
   const play=HTMLMediaElement.prototype.play;
   HTMLMediaElement.prototype.play=function(){if(this.src===window.trackUrl)window.song=this;return play.call(this)};
 });
 for(const track of PERFORMANCE_TRACKS){
  const buf=readFileSync(dir+'/'+track.id+'.mp3');
  assert.equal(createHash('sha256').update(buf).digest('hex'),track.sha256);
  await p.route(track.url,r=>{
   const range=/bytes=(\d+)-(\d*)/.exec(r.request().headers().range||'');
   if(!range)return r.fulfill({body:buf,contentType:'audio/mpeg'});
   const start=Number(range[1]),end=Number(range[2]||buf.length-1);
   return r.fulfill({body:buf.subarray(start,end+1),status:206,contentType:'audio/mpeg',headers:{'accept-ranges':'bytes','content-range':'bytes '+start+'-'+end+'/'+buf.length}});
  });
 }
 await p.goto('http://127.0.0.1:5281/?dev=1&visit=performance');
 for(const [i,t] of PERFORMANCE_TRACKS.entries()){
  if(i===2)await p.setViewportSize({width:390,height:844});
  const level=['normal','hard','easy'][i],chart=chartFor(t.id,level);
  await p.locator('[data-song="'+t.id+'"]').click();
  await p.locator('[data-level="'+level+'"]').click();
  await shot(t.id+'-select');
  await p.evaluate(url=>window.trackUrl=url,t.url);
  await p.locator('[data-rhythm=start]').click();
  await p.waitForFunction(()=>window.song?.currentTime>.1);
  await p.evaluate(notes=>{
   const events=notes.flatMap(n=>[[n.at,n.lane,'keydown'],[n.end??n.at+42,n.lane,'keyup']]).sort((a,b)=>a[0]-b[0]);
   window.deltas=[];
   const task=setInterval(()=>{
    if(song.paused)return;
    const ms=song.currentTime*1000;
    while(events.length&&events[0][0]<=ms){
     const [at,lane,type]=events.shift();
     document.dispatchEvent(new KeyboardEvent(type,{code:['KeyD','KeyF','KeyJ','KeyK'][lane],bubbles:true}));
     if(type==='keydown')deltas.push(Math.round(ms-at));
    }
    if(!events.length)clearInterval(task);
   },4);
  },chart.notes);
  await p.waitForFunction(()=>song.currentTime>6);
  await shot(t.id+'-live');
  if(!i){
   await p.keyboard.press('Escape');await p.locator('[data-rhythm=resume]').click();
   await p.waitForFunction(()=>song.currentTime>8);
  }
  await p.locator('.rh-result').waitFor({timeout:chart.end+15000});
  const stats=await p.evaluate(()=>({receipt:window.__yeoni.state.activity.receipt,deltas}));
  const sorted=stats.deltas.slice().sort((a,b)=>a-b);
  console.log(t.id,level,chart.notes.length,sorted.length,sorted[Math.floor(.95*sorted.length)],stats.receipt.score);
  assert.equal(chart.notes.length,sorted.length);
  assert.ok(stats.receipt.accuracy>=98);
  summary.push(stats);writeFileSync(prefix+'-stage.json',JSON.stringify(summary));
  await shot(t.id+'-result');
  if(i<2)await p.locator('.rh-result [data-rhythm="select"]').click();
 }
 assert.deepEqual(errors,[]);
}catch(e){console.log(errors,(await p.locator('body').innerText()).slice(-650));await shot('stage-failure');throw e}
finally{await b.close()}
