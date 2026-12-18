// 격리 브라우저에서 실제 모듈과 게임 명령을 쓴다. 외부 요청은 전부 차단한다.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {albumTracks} from '../../src/data/album.js';
const {chromium}=createRequire(import.meta.url)('playwright');
const playId=process.argv.find(x=>/^dest1nova-\d\d$/.test(x));
const out='tmp/album-qa'+(playId?'/'+playId:''),origin='http://127.0.0.1:5280';
mkdirSync(out,{recursive:true});
const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:['--mute-audio','--disable-background-networking']});
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'});
const errors=[],external=[];
p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
let fixture=null;
await p.route('**/*',route=>{
 const u=new URL(route.request().url());
 if(u.origin!==origin){external.push(u.href);return route.abort()}
 if(u.pathname==='/show')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1">'+readFileSync('index.html','utf8').match(/<link [^>]*rel="stylesheet"[^>]*>/g).join('')+'<body><div id="activity-screen"></div></body>'});
 if(u.pathname.startsWith('/__atelier-music/')){
  if(!fixture)return route.fulfill({status:502});
  return route.fulfill({contentType:fixture.type,body:fixture.bytes});
 }
 const file=path.resolve('.','.'+decodeURIComponent(u.pathname));
 if(process.argv.includes('--export')&&u.pathname==='/src/data/album-grid.js')
  return route.fulfill({contentType:'text/javascript',body:'export const albumGrid={};'});
 if(!file.startsWith(process.cwd()+path.sep)||!existsSync(file))return route.fulfill({status:404});
 return route.fulfill({path:file});
});
const btn=action=>p.locator('[data-rhythm="'+action+'"]:visible').first();
const shot=async id=>{await p.waitForTimeout(120);await p.screenshot({path:out+'/'+id+'.jpg',quality:91})};
const click=async id=>btn(id).click({timeout:8000});
try{
 await p.goto(origin+'/show');
 const hitLevels=await p.evaluate(async()=>{
  const {strikeVoice}=await import('/src/audio/stage-hits.js');
  const levels=[];
  for(const [lane,grade] of [[0,'Perfect'],[3,'Great'],[1,'Miss']]){
   const ctx=new OfflineAudioContext(2,12000,48000);
   strikeVoice(ctx,ctx.destination,lane,grade,1,25);
   const wave=await ctx.startRendering();
   levels.push([0,1].map(i=>wave.getChannelData(i).reduce((max,v)=>Math.max(max,Math.abs(v)),0)));
  }
  return levels;
 });
 assert.ok(hitLevels[0][0]>hitLevels[0][1]&&hitLevels[1][1]>hitLevels[1][0]);
 assert.deepEqual(hitLevels[2],[0,0]);
 console.log('타격음 좌우 피크',hitLevels);
 await p.evaluate(async()=>{
  const {mountPerformance}=await import('/src/ui/rhythm.js');
  const {reserveActivityAudio}=await import('/src/ui/audio.js');
  document.body.dataset.activity='performance';reserveActivityAudio(true);
  const {createGame}=await import('/src/game/state.js');
  const {dispatch}=await import('/src/game/engine.js');
  const state=createGame(),sessionId=dispatch(state,{type:'session.open',kind:'performance'}).id;
  const send=cmd=>dispatch(state,{sessionId,...cmd});
  window.receipt=()=>state.activity?.receipt;
  window.stopTest=mountPerformance(document.querySelector('#activity-screen'),{state,send,exit(){}});
 });
 await click('quartet');await click('album');await shot('songs');
 assert.equal(await p.locator('[data-song]').count(),40);
 for(const [i,n] of [13,20,6].entries()){
  await p.locator('[data-album="'+i+'"]').click();assert.equal(await p.locator('[data-song]').count(),n);
 }
 await p.locator('[data-album="-1"]').click();
 await p.locator('.album-list input').fill('your fate');
 await p.locator('[data-song="full-dest1nova-02"]').click();await click('prepare');
 await p.locator('.rh-message').filter({hasText:'분석하지 못'}).waitFor({timeout:4000});
 await shot('error');
 // 합성 검증 음원을 대신 연결한 경우 실제 앨범 검수로 세지 않는다.
 const dir=process.env.ATELIER_ALBUM_DIR;
 const reports=[];
 if(dir){
  const grids={};
  for(const track of albumTracks){
   if(playId&&track.catalogId!==playId)continue;
   const file=path.join(dir,track.catalogId+'.mp3');
   if(!existsSync(file))continue;
   fixture={type:'audio/mpeg',bytes:readFileSync(file)};
   await click('album');await p.locator('[data-song="'+track.id+'"]').click();await click('prepare');
   await btn('start').waitFor({timeout:45000});
   if(process.argv.includes('--export')){
    const sha256=createHash('sha256').update(fixture.bytes).digest('hex');
    grids[track.id]={sha256,analysis:await p.evaluate(async id=>(await import('/src/data/album.js')).recording(id),track.id)};
   }
   reports.push(await p.evaluate(async id=>{
    const {recording,albumChart}=await import('/src/data/album.js');
    const {duration,bpm,beats}=recording(id);
    const {replayPerformance}=await import('/src/game/rhythm.js');
    const charts=['easy','normal','hard'].map(level=>{
     const chart=albumChart(id,level);
     const events=chart.notes.flatMap(n=>[{kind:'down',lane:n.lane,t:n.at},{kind:'up',lane:n.lane,t:n.end??n.at+25}]).sort((a,b)=>a.t-b.t);
     const {score}=replayPerformance(chart,events);
     if(score!==1000000)throw Error(id+' '+level+' 입력 충돌');
     return {level,notes:chart.notes.length,holds:chart.units-chart.notes.length,score};
    });
    return {id,duration,bpm,beats:beats.length,charts};
   },track.id));
   if(playId){
    if(playId.endsWith('20'))await p.setViewportSize({width:1366,height:768});
    const difficulty=playId.endsWith('20')?'hard':'normal';
    await p.locator('[data-level="'+difficulty+'"]').click();
    await shot('ready');await click('start');
    await p.waitForFunction(()=>document.querySelector('.rh-progress')?.value>100);
    await p.evaluate(async ({id,difficulty})=>{
     const chart=(await import('/src/data/album.js')).albumChart(id,difficulty);
     const events=chart.notes.flatMap(n=>[{type:'keydown',lane:n.lane,t:n.at},{type:'keyup',lane:n.lane,t:n.end??n.at+35}]).sort((a,b)=>a.t-b.t);
     let i=0,last=-1,when=0;
     function next(now){
      const bar=document.querySelector('.rh-progress');
      if(!bar)return;
      if(last!==bar.value){last=bar.value;when=now}
      const time=last+Math.min(115,now-when);
      while(i<events.length&&events[i].t<=time){
       const e=events[i++];
       document.dispatchEvent(new KeyboardEvent(e.type,{code:'Key'+'DFJK'[e.lane],bubbles:true,cancelable:true}));
      }
      requestAnimationFrame(next);
     }
     requestAnimationFrame(next);
    },{id:track.id,difficulty});
    for(const t of [12500,95000,180000]){
     await p.waitForFunction(t=>document.querySelector('.rh-progress')?.value>=t,t,{timeout:120000});
     console.log(playId,t);await shot('stage-'+t);
    }
    await p.locator('.qt-result').waitFor({timeout:160000});
    await shot('finish');
    reports.at(-1).receipt=await p.evaluate(()=>window.receipt());
    assert.equal(reports.at(-1).receipt.songId,track.id);
    assert.ok(reports.at(-1).receipt.score>0);
   }
  }
  assert.ok(reports.length);console.log(reports);
  if(Object.keys(grids).length)writeFileSync(out+'/grids.json',JSON.stringify(grids));
  writeFileSync(out+'/originals.json',JSON.stringify(reports,null,2));
  console.log('로컬 원곡 분석',reports.length);
 }else{
  fixture={type:'audio/mpeg',bytes:readFileSync('art/lantern/moonlit-tea-house.mp3')};
  await click('prepare');await btn('start').waitFor({timeout:25000});
  console.log('별도 로컬 MP3 분석',await p.locator('.qt-song span').innerText());
  await click('album');await p.locator('[data-song="full-dest1nova-33"]').click();
  await p.setViewportSize({width:360,height:740});await shot('long');
  const base64=await p.evaluate(async()=>{
   const {quartetURL}=await import('/src/audio/quartet.js');
   const file=await (await fetch(quartetURL())).blob();
   return await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(file)});
  });
  fixture={type:'audio/wav',bytes:Buffer.from(base64,'base64')};
  await click('prepare');await btn('start').waitFor({timeout:20000});
  const level=async id=>p.locator('[data-level="'+id+'"]').click();
  for(const id of ['easy','normal','hard']){await level(id);console.log('합성 WAV 검사',id,await p.locator('.qt-song span').innerText())}
  await click('start');
  const wait=t=>p.waitForFunction(t=>document.querySelector('.rh-progress')?.value>=t,t,{timeout:14000});
  await wait(1750);await shot('test-only');await click('pause');await click('resume');await wait(4700);
  await p.locator('.qt-result').waitFor({timeout:65000});
  assert.match(await p.locator('.qt-result').innerText(),/연습 완주/);
  await click('select');
  await click('album');await p.locator('[data-song=dest1nova-payday]').click();
  await level('hard');await click('start');
  const chart=await p.evaluate(async()=> (await import('/src/data/quartet.js')).quartetChart('hard'));
  for(const note of chart.notes){
   if(note.at>24000)break;
   await wait(note.at-60);
   await p.keyboard.press('dfjk'[note.lane]);
   if(note.id===8)await shot('live');
   if(note.id===21)await p.setViewportSize({width:1366,height:768});
   if(note.id===31)await shot('desktop');
   if(note.id===45)await p.setViewportSize({width:844,height:390});
   if(note.id===50)await shot('landscape');
  }
 }
 await p.evaluate(()=>window.stopTest());
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('외부 요청 0 · 브라우저 오류 0');
}catch(e){console.log((await p.locator('body').innerText()).slice(-400));await shot('failed');throw e}
finally{await b.close()}
