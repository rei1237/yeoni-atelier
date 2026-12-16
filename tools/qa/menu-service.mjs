// 매번 한 손님만 받는다. 원하는 단일 주문이 나오는 입장 시드를 고른 뒤 Chrome에서 그대로 입장시킨다.
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createGame} from '../../src/game/state.js';
import {dispatch,tick} from '../../src/game/engine.js';
import {spawnCustomer} from '../../src/game/cafe.js';
import {yeoniThreshold} from '../../src/game/yeoni-growth.js';
import {serialize,SAVE_KEYS} from '../../src/core/save.js';
import {MENUS,MENU_ORDER} from '../../src/data/menus.js';
import {GUIDES} from '../../src/ui/tutorials.js';
import {story} from './cafe-career.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const dir=process.env.ATELIER_QA_DIR||'tmp/service19',origin='http://127.0.0.1:5281';
const mobile=process.argv.includes('--mobile');
await mkdir(dir,{recursive:true});
const s=createGame({dev:true,seed:613});
s.day=9;s.stats.shiftsCompleted=8;s.ledger.story.prologue=true;s.ledger.story['visit:moka']=true;
s.tutorials=Object.fromEntries(Object.keys(GUIDES).map(k=>[k,true]));
s.bondRank.luna_sis=10;s.yeoniGrowth.xp=yeoniThreshold(15);
for(const id of MENU_ORDER)s.learned[id]=true;
story(s);
const storageState={cookies:[],origins:[{origin,localStorage:[{name:SAVE_KEYS.dev,value:serialize(s)}]}]};
assert.ok(dispatch(s,{type:'shift.start'}).ok);
s.shift.nextSpawnAt=999999;s.shift.scriptIndex=99;
function fixture(id){
 const m=MENUS[id],spec=m.nominationOnly?{kind:'nomination',nominee:'neo',wealthId:'tycoon'}:{kind:'regular',wealthId:'ordinary'};
 for(let seed=1;seed<=300;seed++){
  const state=structuredClone(s);
  state.rng.seed=seed*578093;
  state.stock=Object.fromEntries(Object.keys(state.stock).map(k=>[k,0]));
  Object.assign(state.stock,m.ingredients);
  const trial=structuredClone(state);
  const c=spawnCustomer(trial,spec);tick(trial,14000);
  if(m.nominationOnly){const r=dispatch(trial,{type:'nomination.accept',tableNo:c.tableNo});assert.ok(r.ok,r.reason)}
  if(Object.values(trial.orders).length===1&&Object.values(trial.orders)[0].menuId===id)return {state,spec};
 }
 throw Error('주문 시드 없음 '+id);
}
const ids=process.argv.slice(2).filter(id=>MENUS[id]);
const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
const errors=[],p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},storageState,isMobile:mobile,hasTouch:mobile});
p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(7000);
const action=k=>p.locator('[data-action="'+k+'"]:visible').first();
const click=async k=>mobile?action(k).tap():action(k).click();
const clock=async (stage)=>p.evaluate(async stage=>{
 const {state:s}=window.__yeoni,{tick}=await import('./src/game/engine.js');
 const o=Object.values(s.orders)[0];
 for(let i=0;i<850;i++){
  if(stage==='ready'?s.tray.some(Boolean):stage==='carry'?o.status==='carried'||Object.values(s.staff).some(u=>u.carry):o.status==='served')return;
  tick(s,50);
 }
 throw Error(stage+' 시간 초과 '+o.status);
},stage);
const report=[];
try{
 await p.addInitScript(()=>{
  const draw=CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
   if(window.trackDish&&img.src?.endsWith('/'+window.trackDish+'.webp')&&args.length===4&&this.canvas.isConnected){
    const [x,y,w,h]=args,point=this.getTransform().transformPoint(new DOMPoint(x+w/2,y+h/2)),r=this.canvas.getBoundingClientRect();
    window.lastDish={x:Math.round(r.left+point.x*r.width/this.canvas.width),y:Math.round(r.top+point.y*r.height/this.canvas.height)};
   }
   return draw.call(this,img,...args);
  };
 });
 await p.goto(origin+'/?dev=1&visit=home');
 await action('shift.start').waitFor({timeout:25000});await click('shift.start');
 for(const id of ids.length?ids:MENU_ORDER){
  const shot=async stage=>{
   await p.evaluate(track=>{window.trackDish=track;window.lastDish=null},id);
   await p.waitForTimeout(240);
   if(stage==='order'||stage==='recipe'||stage==='ready'){
    const image=p.locator((stage==='order'?'':'.cook-sheet ')+'img[src$="/'+id+'.webp"]:visible').first();
    await image.waitFor();assert.ok(await image.evaluate(e=>e.naturalWidth>0));
   }
   await p.screenshot({path:dir+'/'+id+'-'+stage+'.jpg',quality:91})};
  const {state,spec}=fixture(id);
  const order=await p.evaluate(async ({state,spec})=>{
   const {state:s,ui}=window.__yeoni;
   ui.speed=0;ui.sheet=null;ui.craft=null;ui.cafeDrawer=null;ui.tablePop=null;
   Object.assign(s,state);
   const {spawnCustomer}=await import('./src/game/cafe.js'),{tick,dispatch}=await import('./src/game/engine.js');
   const c=spawnCustomer(s,spec);tick(s,14000);
   if(spec.kind==='nomination')dispatch(s,{type:'nomination.accept',tableNo:c.tableNo});
   return Object.values(s.orders)[0];
  },{state,spec});
  assert.equal(order.menuId,id);await action('order.quick').waitFor();await shot('order');
  await click('order.quick');await action('craft.mix').waitFor();
  assert.ok((await p.locator('.cook-sheet h2').innerText()).includes(MENUS[id].name));
  const ingredients=p.locator('.cook-sheet .ingredient-basket .ing img');
  assert.equal(await ingredients.count(),Object.keys(MENUS[id].ingredients).length);
  assert.ok(await ingredients.evaluateAll(els=>els.every(e=>e.naturalWidth>0)));
  await shot('recipe');await click('craft.mix');await click('craft.heat');
  await p.waitForFunction(()=>window.__yeoni.ui.craft?.step===2);
  await p.evaluate(async()=>{const {tick}=await import('./src/game/engine.js');tick(window.__yeoni.state,2500)});
  await shot('cook');await clock('ready');await shot('ready');
  const dish=p.locator('.cook-dish.done img');
  assert.ok((await dish.getAttribute('src')).endsWith('/'+id+'.webp'));await dish.waitFor();
  if(process.argv.includes('--shelf')){
   await click('craft.cancel');await action('serve').waitFor();await shot('pickup');await click('serve');
  }else await click('craft.serve');
  await clock('carry');await shot('carry');await clock('served');
  await p.evaluate(async()=>{const {tick}=await import('./src/game/engine.js');tick(window.__yeoni.state,800)});
  await shot('served');
  const row=await p.evaluate(async ({id,oid})=>{
   const s=window.__yeoni.state,{imageFor}=await import('./src/render/assets.js');
   const img=imageFor('icons/'+id);
   return {id,table:window.lastDish,served:s.orders[oid].status,sales:s.ledger.sales[oid],count:s.shift.servedCount,src:img?.src.split('/').pop(),width:img?.naturalWidth};
  },{id,oid:order.id});
  assert.ok(row.table,id+' 전달 후 테이블 그림 누락');assert.equal(row.src,id+'.webp');assert.equal(row.served,'served');assert.ok(row.sales>0);assert.equal(row.count,1);
  report.push({...row,kind:spec.kind,seed:state.rng.seed});console.log(id,'OK');
  await writeFile(dir+'/service.json',JSON.stringify(report,null,2));
 }
 assert.deepEqual(errors,[]);
}catch(e){console.log(errors,(await p.locator('body').innerText()).slice(-420));await p.screenshot({path:dir+'/failure.png'});throw e}
finally{await b.close()}
