import {botHunt} from '../sim-hunt.mjs';
// 일반 저장의 영업 준비. 재고·일수·인연·경험치를 직접 설정하지 않는다.
import {dispatch,tick} from '../../src/game/engine.js';
import {MENU_ORDER,MENUS,menuUnlocked,menuLevel} from '../../src/data/menus.js';
import {BONDS} from '../../src/data/bonds.js';
import {bondQuestion} from '../../src/data/bond-dialogues.js';
import {CROPS,farmLevel,farmSeason} from '../../src/data/farm.js';
import {yeoniProgress} from '../../src/data/yeoni-level.js';
import {placeLock} from '../../src/game/unlocks.js';
import {openDemands} from '../../src/game/counter-demand.js';
import {cafeTasks} from '../../src/ui/table-ui.js';
export const visible=s=>MENU_ORDER.filter(id=>menuUnlocked(s,id));
export function prepare(s,route,manual=false){
 const cmd=(type,args={})=>dispatch(s,{type,...args});
 const buy=(ingredientId,n)=>s.stock[ingredientId]<n&&cmd('shop.buy',{ingredientId,qty:6});
 if(s.day===1)return;
 for(const k of ['bean','milk','tea','flour','egg','sugar'])buy(k,3);
 for(const m of Object.values(MENUS))if(m.combo&&!s.learned[m.id]&&menuLevel(m.id)<=yeoniProgress(s).level)
  cmd('recipe.try',{ingredients:Object.entries(m.ingredients).flatMap(([i,n])=>Array(n).fill(i))});
 if(!s.learned.night_dew_latte){
  if(!s.stats.nightDewObtained)buy('night_dew',1);
  cmd('quest.claim',{questId:'q_special_ingredient'});
 }
 if(route==='cafe')return;
 const id='luna_sis',q=bondQuestion(s,id);
 if((s.bondRank[id]||0)<10){
  if(route==='all'&&(s.bondRank[id]||0)<9)cmd('bond.gift',{id,giftId:BONDS[id].gift.id});
  const best=q.answers.reduce((a,b)=>a.gain>b.gain?a:b);
  cmd('bond.talk',{id,token:q.token,choiceId:best.id});
 }
 if(!placeLock(s,'farm')){
  const season=farmSeason(s.day,s.calendar.turnsPerMonth);
  const can=k=>CROPS[k].seasons.includes(season)&&farmLevel(s.farm)>=CROPS[k].level;
  for(const [index,p] of s.farm.plots.entries())if(p&&p.growth>=CROPS[p.cropId].turns)cmd('farm.harvest',{index,cropInstanceId:p.id});
  for(const [index,p] of s.farm.plots.entries()){
   if(p||index>=(route==='all'?4:2))continue;
   const cropId=['berry','rice','pumpkin','dew'].find(k=>can(k)&&!s.learned[CROPS[k].recipe]&&!s.farm.plots.some(p=>p?.cropId===k))||
    ['pumpkin','rice','berry','tea','wheat'].find(k=>can(k)&&s.stock[CROPS[k].ingredient]<5)||['tea','wheat'].find(can);
   cmd('farm.plant',{cropId,index});
  }
  if(!cmd('farm.careAll').ok)for(const [index,p] of s.farm.plots.entries())if(p&&s.farm.energy>0)cmd('farm.tend',{index});
 }
 if(manual)return;
 for(const {id:menuId,yeoniLevel} of Object.values(MENUS)){
  if(!yeoniLevel||yeoniLevel>yeoniProgress(s).level||s.learned[menuId])continue;
  const r=cmd('gift.cook',{menuId,requestId:'menu-'+s.day+'-'+menuId,timing:55});
  if(r.ok){tick(s,5000);cmd('yeoni.menu.register',{menuId})}
 }
}
// 3초마다 한 가지 카페 일. 부탁이 오면 계산대에도 응답한다.
export function service(s,interval=3,host=false){
 let actions=0;
 for(let sec=0;sec<601&&s.mode==='shift';sec++){
  if(sec%interval===0){
   for(const id of ['bean','milk','tea','flour','egg','sugar'])if(s.stock[id]<2)dispatch(s,{type:'shop.buy',ingredientId:id,qty:6});
   const guest=openDemands(s)[0];
   if(guest)dispatch(s,{type:'counter.respond',visitId:guest.id});
   if(host)for(const v of Object.values(s.visits)){
    if(v.kind==='nomination'&&s.customers[v.customerId]?.state==='requesting')dispatch(s,{type:'nomination.accept',tableNo:v.tableNo});
   }
   for(const {action:type,args} of cafeTasks(s)){
    const r=dispatch(s,{type,...args,itemId:args.item,orderId:args.id,tableNo:args.no,timing:[37,22,56,66,82][actions%5]});
    if(r.ok){actions++;break}
   }
  }
  tick(s,1000);
 }
 if(s.mode!=='settlement'||s.shift.elapsedMs!==600000)throw Error('마감 실패 '+s.mode);
 return actions;
}
export function hunt(s){
 const cmd=(type,args={})=>dispatch(s,{type,...args});
 const depth=s.hunter.maxStage;
 if(s.gold<22000&&s.moonstone>=48)cmd('moonstone.exchange',{qty:48});
 for(let level=0;level<10;level++)if(s.gold>4000)cmd('hunt.train',{level});
 for(let n=0;n<3&&s.gold>=7000;n++)if(!cmd('armory.buy',{id:'tonic'}).ok)break;
 for(const id of ['fluff_cape','churu_magnet','crescent_wand'])if(s.gold>40000)cmd('gear.buy',{id});
 for(const id of ['aura','orbit','bell','whisker','hat','crescent'])cmd('armory.learn',{id});
 for(const line of ['forge','charm'])for(let n=0;n<8&&cmd('armory.tech',{line}).ok;n++);
 for(const id of ['bolt','orbit','aura'])cmd('armory.tech',{line:'evo',id});
 for(let n=0;n<200;n++){
  const {power=0,vitality=0,stride=0}=s.armory.upgrades.neo||{};
  const id=stride<Math.min(12,power/4)?'stride':vitality<power*.9?'vitality':'power';
  if(!cmd('armory.enhance',{who:'neo',id}).ok)break;
 }
 const result=botHunt(s,depth,false,(state,h)=>{
  if(!h.trail?.choice&&h.hp<h.maxHp*.85)cmd('hunt.trail',{choice:'rest'});
  if(h.hp<h.maxHp*.55&&state.armory.supplies.tonic)cmd('hunt.supply',{id:'tonic'});
 });

 return Math.round(result.elapsedMs/1000);
}
