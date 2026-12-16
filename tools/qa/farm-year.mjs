// letter.mjs에서 마친 첫 영업을 이어서 달력과 재배 시간을 실제 결산으로만 진행한다.
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {story,work} from './cafe-career.mjs';
import {SAVE_KEYS,serialize,deserialize} from '../../src/core/save.js';
import {dispatch} from '../../src/game/engine.js';
import {CROPS,farmLevel} from '../../src/data/farm.js';
import {seasonOf,keepsakes,finds,foundCount} from '../../src/game/garden-life.js';
import {placeLock} from '../../src/game/unlocks.js';
const dir=process.env.ATELIER_QA_DIR,prefix=dir+'/'+(process.argv[2]||'check');
const initial=JSON.parse(readFileSync(dir+'/first-shift.json'));
const dev=initial.origins[0].localStorage.find(x=>x.name===SAVE_KEYS.dev);
let s=deserialize(dev.value).state;
assert.ok(s.meta.devData);assert.equal(s.day,2);story(s);
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
const logs=[],errors=[];
async function visit(season,harvest){
 dev.value=serialize(s);
 const small=['summer','winter'].includes(season)!==process.argv.includes('--reverse');
 const p=await browser.newPage({viewport:small?{width:390,height:844}:{width:1366,height:768},hasTouch:small,storageState:initial,reducedMotion:'reduce'});
 p.setDefaultTimeout(5500);
 p.on('pageerror',e=>errors.push(e.message));
 const shot=async name=>{await p.waitForTimeout(240);await p.screenshot({path:prefix+'-'+season+'-'+name+'.png'})};
 const sel=(op,attr='')=>p.locator('[data-action="farm.'+op+'"]'+attr).first();
 const click=async el=>small?el.tap():el.click();
 const act=(op,attr='')=>click(sel(op,attr));
 const tab=i=>act('tab','[data-index="'+i+'"]');
 const [,a,b]=keepsakes[season];
 try{
  await p.goto('http://127.0.0.1:5281/?dev=1&visit=farm');
  for(let i=0;i<18;i++){
   await p.waitForTimeout(250);
   const button=p.locator('[data-nv=end]:visible,[data-action="guide.next"]:visible').first();
   if(await button.isVisible()){
    try{await button.click({timeout:1200})}
    catch(e){if(await button.isVisible()||!await sel('plot').isVisible())throw e}
   }
   else if(await sel('plot').isVisible())break;
  }
  await sel('plot').waitFor();
  if(!harvest){
   await shot('start');
   if(process.argv.includes('--locate')){
    await tab(3);
    await act('locate','[data-id="'+b+'"]');
    assert.equal(await sel('plant').getAttribute('data-id'),b);
    await shot('locate');
   }
   if(s.gold<CROPS[a].seedCost+CROPS[b].seedCost)await act('order');
   for(const [i,id] of [a,b].entries()){
    await act('plot','[data-index="'+i+'"]');
    if(!await sel('select','[data-id="'+id+'"]').isVisible())await act('catalog');
    await act('select','[data-id="'+id+'"]');await act('plant');
    if(await sel('water').isEnabled())await act('water');
    await act('tend');
   }
   await shot('care');await tab(1);
   for(const [i,row] of finds[season].entries()){
    await act('trail','[data-index="'+i+'"]');
    await act('walk','[data-gesture="'+row[2]+'"]');
   }
   await shot('walk');await tab(3);await shot('book');
  }else{
   await shot('ripe');await act('harvestAll');await tab(3);
   for(const id of [a,b])await act('donate','[data-id="'+id+'"]');
   await act('festival','[data-id="'+season+'"]');await shot('festival');
   await tab(2);await act('bake','[data-id="'+a+'"]');await shot('bake');
  }
  await p.locator('#sheet').evaluate(e=>e.scrollTop=e.scrollHeight);
  const reachable=await p.locator('#sheet h2 .close').first().evaluate(el=>{
   const r=el.getBoundingClientRect();
   return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  });
  assert.ok(reachable,'농장 아래쪽에서도 닫기 버튼에 닿아야 해요.');
  const next=await p.evaluate(k=>localStorage.getItem(k),SAVE_KEYS.dev);
  s=deserialize(next).state;
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),SAVE_KEYS.normal),'keep-normal');
  if(harvest)assert.ok(s.ledger.rewards['festival:'+season]);
  else assert.ok(s.farm.journal.found[season+'-2']);
 }catch(e){console.log(errors,(await p.locator('body').innerText()).slice(-600));await shot('fail');throw e}
 finally{await p.close()}
}
try{
 while(s.day<=48){
  const season=seasonOf(s),[,a,b]=keepsakes[season];
  assert.ok(!s.calendar.ended,'기한 내 상환을 확인하세요.');
  if(s.day%4===0&&s.gold>8000&&!s.calendar.ended){
   assert.ok(dispatch(s,{type:'debt.repay',amount:s.gold-8000,requestId:'year-'+s.day}).ok);story(s);
   if(s.hostbar.open)assert.ok(s.ledger.story['ev:obstruction']);
  }
  if(!placeLock(s,'farm')){
   if(!s.farm.journal?.found?.[season+'-2']&&farmLevel(s.farm)>=CROPS[b].level){
    if(s.day===5||s.gold>=CROPS[a].seedCost+CROPS[b].seedCost)await visit(season,false);
   }
   else if(s.farm.journal?.found?.[season+'-2']&&!s.ledger.rewards['festival:'+season]){
    if([a,b].every((id,i)=>s.farm.plots[i]?.growth>=CROPS[id].turns))await visit(season,true);
    else for(let i=0;i<2;i++)for(const type of ['farm.water','farm.tend'])dispatch(s,{type,index:i});
   }else{
    dispatch(s,{type:'farm.harvestAll'});
    if(s.day%12!==0&&s.day%12!==11){
     for(const [index,cropId] of [a,b,a,b].entries()){
      if(!dispatch(s,{type:'farm.plant',cropId,index}).ok&&!dispatch(s,{type:'farm.plant',cropId:'wheat',index}).ok)continue;
      for(const type of ['farm.water','farm.tend'])dispatch(s,{type,index});
     }
    }
   }
  }
  const row={...work(s),season,paid:s.repaidTotal,ending:s.calendar.endingId,level:farmLevel(s.farm),harvests:s.farm.harvests,found:foundCount(s),cards:Object.keys(s.farm.journal?.cards||{}).length};
  logs.push(row);console.log(row.day,season,row.gold,row.level,row.harvests,row.found,row.cards);
  writeFileSync(prefix+'-year.json',JSON.stringify(logs));
 }
 assert.equal(foundCount(s),12);assert.equal(logs.at(-1).cards,4);assert.deepEqual(errors,[]);
}finally{await browser.close()}
