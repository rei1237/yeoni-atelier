import assert from 'node:assert/strict';
import {replay} from '../../src/rpg/battle.js';
import {pos} from '../../src/rpg/board.js';
import {attackPlan} from '../../src/rpg/attack-plan.js';
import {fieldReply} from '../../src/ui/reactions.js';

export async function verifyOrders(p,shot){
 const op=k=>p.locator('[data-op="'+k+'"]:visible').first();
 const menu=k=>p.locator('[data-field-order="'+k+'"]');
 const record=()=>p.evaluate(async()=>(await import('./src/rpg/save4.js')).data.run);
 const coordinates=cell=>p.evaluate(async point=>{
  const {cam,center}=await import('./src/rpg/paint.js');
  const [x,y]=center(point),r=document.querySelector('#board').getBoundingClientRect();
  return [r.left+cam.left+x*cam.size/100,r.top+cam.top+y*cam.size/100];
 },cell);
 const tap=async cell=>{
  await p.waitForTimeout(150);
  const [x,y]=await coordinates(cell);
  const tag=await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id,[x,y]);
  assert.equal(tag,'board',cell+' '+x+','+y+' 가림');
  await p.mouse.click(x,y);
 };
 await p.waitForSelector('#party [data-op]',{state:'attached',timeout:60000});
 await p.evaluate(()=>{
  if(document.querySelector('#lab').inert)document.querySelector('[data-nv=end]')?.click();
  document.querySelector('dialog.skip-letter[open] button:last-child')?.click();
 });
 await p.waitForSelector('#lab:not([inert]) #party');
 const start=await record(),s=replay(start);
 assert.equal(s.field,'garden');assert.equal(s.prep.retarget,1);
 if(process.argv.includes('--replies')){
  for(const [width,height] of [[1366,768],[360,740],[390,844],[430,932]]){
   await p.setViewportSize({width,height});
   for(const id of ['neo','luna','yeoni']){
    await op('unit:'+id).click();
    const head=p.locator('#fieldOrders strong');
    assert.ok(await head.isVisible());
    assert.equal(await head.innerText(),fieldReply(s.units[id],s));
    await shot('reply-'+id+'-'+width);
    await op('cancel').click();
   }
  }
  assert.deepEqual(await record(),start);
  console.log('동료 대화 3명 · 화면 4종 확인');return;
 }
 const ally=pos(s.units.neo),foe=pos(s.units.left);
 const plan=attackPlan(s,'neo','left');
 assert.ok(plan&&plan.attackStops.size>1);
 const alternative=[...plan.attackStops].find(x=>x!==plan.preview.p);
 const box=p.locator('#fieldOrders');
 for(const [width,height] of [[1366,768],[360,740],[390,844],[430,932]]){
  await p.setViewportSize({width,height});
  await op('unit:neo').click();
  await shot('pick-'+width);
  if(await menu('move').isVisible()){
   await menu('skills').click();await menu('cancel').click();
  }else{
   await op('stay').click();await op('skills').click();await op('cancel').click();
  }
  await op('unit:neo').click();
  // 공격 선택 경로와 관계없이 실행 전에 자리를 비교한다.
  await tap(foe);await shot('target-'+width);
  assert.ok(await op('confirm').isVisible());
  if(s.prep.counter){
   assert.ok(await menu('confirm').isVisible());
   await op('positions').click();
   await shot('positions-'+width);
   assert.match(await p.locator('#modal .stance-list').innerText(),/반격/);
   await p.locator('#modal [data-op=close]').click();
  }
  if(await menu('strike:smash').isVisible())await menu('strike:smash').click();
  else await op('strike:smash').click();
  assert.equal(await op('strike:smash').getAttribute('aria-pressed'),'true');
  await tap(alternative);
  assert.equal(await op('strike:smash').getAttribute('aria-pressed'),'true');
  assert.deepEqual(await record(),start);
  if(await box.isVisible()){
   const bounds=await box.boundingBox();
   assert.ok(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=width&&bounds.y+bounds.height<=height);
   assert.ok(await box.locator('button').evaluateAll(bs=>bs.every(b=>b.offsetWidth>=44&&b.offsetHeight>=44)));
  }
  await p.keyboard.press('Escape');
  await tap(ally);await shot('move-'+width);
  assert.ok(await op('act:wait').isVisible());
  await op('cancel').click();
  await p.mouse.wheel(0,-100);
  await p.waitForTimeout(120);
  await p.mouse.move(108,312);await p.mouse.down();await p.mouse.move(140,334,{steps:4});await p.mouse.up();
  await p.mouse.wheel(0,100);
  await p.keyboard.press('Escape');
  assert.deepEqual(await record(),start);
  console.log(width,'이동 · 기술 · 공격 위치 · 방식 변경 · 취소 · 확대 · 드래그 확인');
 }
 if(!process.argv.includes('--commit-order'))return;
 await p.setViewportSize({width:390,height:844});
 await tap(foe);
 if(s.prep.collection)assert.ok(await p.locator('#hint .claim-seal').isVisible());
 await shot('inspect');await op('cancel').click();
 await op('unit:neo').click();await op('aimEnemy').click();
 await p.mouse.move(...await coordinates(foe));
 assert.match(await p.locator('#cellInfo').innerText(),/피해/);
 await tap(foe);
 assert.deepEqual(await record(),start);
 assert.ok(await op('confirm').isVisible());
 if(s.prep.counter===1)assert.match(await p.locator('#wings').innerText(),/반격/);
 if(await menu('confirm').isVisible())await menu('confirm').click();
 else await tap(foe);
 const after=await record();assert.equal(after.commandLog.length,start.commandLog.length+1);
 assert.equal(after.commandLog.at(-1).target,'left');
 assert.equal(after.commandLog.at(-1).action,'attack');
 await op('rewind').click();await op('do:rewind').click();
 await op('unit:neo').click();await tap('G14');await op('act:wait').click();
 await op('menu').click();
 await p.locator('[data-pref=reduce]').uncheck();
 await p.locator('[data-pref=fast]').uncheck();
 await op('close').click();
 await op('end').click();await op('do:end').click();
 if(s.prep.collection){
  await p.locator('#hint .collector').waitFor({timeout:20000});
  await shot('debt-attack');
 }
 await op('end').waitFor({timeout:35000});
 await shot('turn');
 const result=replay(await record()),hit=result.history.at(-1).events.find(e=>e.kind==='hit'&&e.id==='left');
 assert.ok(hit);
 if(s.prep.pursuit===1){
  assert.equal(hit.retargeted,false);
  assert.equal(result.history.at(-1).events.filter(e=>e.kind==='hit'&&e.id==='left').length,1);
 }else{
  assert.equal(hit.target,'neo');assert.equal(hit.retargeted,true);
 }
 assert.match(await p.locator('#hint').innerText(),/피해/);
 console.log(s.prep.pursuit===1?'적 추격':'적 재조준',hit);
}
