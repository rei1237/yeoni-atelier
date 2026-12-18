import assert from 'node:assert/strict';
import {chartFor} from '../../src/data/rhythm-charts.js';
import {QUARTET_TRACK} from '../../src/data/quartet.js';

export async function verifyConcert(p,shot,pair){
 const button=k=>p.locator('[data-rhythm="'+k+'"]:visible');
 const initial=await p.evaluate(()=>window.__yeoni.state.gold);
 await button('quartet').click();
 await button('classic').click();
 await button('quartet').click();
 for(const level of ['hard','normal','easy']){
  await p.locator('[data-level="'+level+'"]').click();
  assert.match(await p.locator('.qt-song').innerText(),new RegExp(chartFor(QUARTET_TRACK.id,level).notes.length+'노트'));
 }
 await pair('concert');
 await p.setViewportSize({width:390,height:844});
 await button('start').click();
 const wait=t=>p.waitForFunction(t=>document.querySelector('.rh-progress')?.value>=t,t,{timeout:18000});
 const chart=chartFor(QUARTET_TRACK.id,'easy');
 for(const [i,note] of chart.notes.entries()){
  if(i===18)await p.setViewportSize({width:1366,height:768});
  const pad=await p.locator('[data-lane="'+note.lane+'"]').boundingBox();
  const key='dfjk'[note.lane];
  await wait(note.at-55);
  if(note.end!==null){
   await p.keyboard.down(key);await wait(note.end-55);await p.keyboard.up(key);
  }else if(i%2)await p.touchscreen.tap(pad.x+pad.width/2,pad.y+pad.height/2);
  else await p.keyboard.press(key);
  if([3,13,24,43].includes(i))await shot('stage-'+i);
 }
 await p.locator('.qt-result').waitFor({timeout:20000});
 await pair('concert-result');
 const r=await p.evaluate(()=>window.__yeoni.state.activity.receipt);
 console.log(r);
 assert.equal(r.songId,QUARTET_TRACK.id);assert.ok(r.score>0);assert.equal(r.practice,true);
 assert.equal(r.gold,0);assert.equal(await p.evaluate(()=>window.__yeoni.state.gold),initial);
 await p.locator('.qt-result [data-rhythm=exit]').click();
 await p.locator('.activity-board').first().waitFor();
}
