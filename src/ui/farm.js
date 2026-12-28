import {gardenTabs,gardenPage,decoration,seasonPlan} from './garden-life.js';
import {growingTip} from './farm-album.js';
import {meals,effect,recipes} from '../data/field-meals.js';
import {expeditionLink} from './expedition-link.js';
import {farmOrder} from '../game/farm-order.js';
import {CROPS,FARM,SEASONS,WEATHER,farmLevel,farmNextXp,farmSeason,farmWeather} from '../data/farm.js';
import {INGREDIENTS} from '../data/menus.js';
import {plantCheck,farmCheck,farmForecast} from '../game/farm.js';
import {maxFarmEnergy} from '../data/farm.js';
import {btn,esc} from './dom.js';
import {assetIcon} from './asset-html.js';
import {drawActor} from '../render/sprite-renderer.js';
import {delegateCheck} from '../game/farm-delegate.js';
import {automationStatus} from '../game/auto.js';
import {perform,atlas} from '../render/lantern-art.js';
import {compass} from '../render/stride-art.js';
import {currentFarmMotion,farmMotionStep} from './farm-motion.js';
import {HELPERS,helperAvailable} from '../game/engine.js';
import {BONDS,perkTier} from '../data/bonds.js';

// 네오에게 농장 맡기기(네오 ♥3 인연 이야기 뒤). 잠겨 있으면 무엇을 해야 열리는지 보여 준다.
export function neoFarmRow(state){
 const st=automationStatus(state,'farm'),d=delegateCheck(state);
 const done=state.ledger.rewards[`farm:auto:${state.day}`];
 return `<section class="farm-assistant" aria-labelledby="farm-assistant-title"><h3 id="farm-assistant-title">영냥이의 농장 일손</h3><p class="farm-assistant-line">연이: “영냥아, 밭 좀 부탁해!”<br>영냥이: “또 내 차례인가. 물뿌리개나 가져와라.”</p>${btn({action:'farm.delegate',cls:'farm-delegate-button',disabled:!d.ok,label:`${assetIcon('ui/farm_delegate')}<span><strong>${done?'이번 순 맡기기 완료':'영냥이에게 맡기기'}</strong><small>${st.locked?'인연을 쌓으면 열려요':done?'밭일 기록을 확인해 주세요':'수확부터 돌봄까지 한 번에'}</small></span>`})}<ol class="farm-workflow"><li>${assetIcon('farm/seeds')}수확·다시 심기</li><li>${assetIcon('farm/water')}물주기·돌봄</li></ol><p class="farm-assistant-note">작업마다 농장 행동력 1 · 다시 심을 때 씨앗값 사용<br>맡긴 순에는 영냥이가 사냥을 떠날 수 없어요.</p>${done?`<p class="farm-assistant-result" role="status">수확 ${done.harvested} · 다시 심기 ${done.planted} · 물·돌봄 ${done.cared}${done.stopped?'<br>'+esc(done.stopped):''}</p>`:!d.ok?`<p class="farm-assistant-reason">${esc(d.reason)}</p>`:''}<div class="farm-auto-setting"><span><b>영업 시작 전에 자동으로</b><small>가능한 밭일을 같은 규칙으로 맡겨요.</small></span>${btn({action:'automation.toggle',args:{ability:'farm'},cls:'farm-auto-toggle',pressed:st.on,disabled:st.locked,label:`<span class="farm-switch-track" aria-hidden="true"><i></i></span>${st.on?'켜짐':'꺼짐'}`})}</div></section>`;
}
function helperPanel(state,ui){
 if(state.mode!=='prep')return '';
 const helpers=Object.keys(HELPERS).filter(id=>state.roster[id]&&perkTier(state,id)>=HELPERS[id].tier);
 if(!helpers.length)return '';
 return `<section class="farm-helper-pick"><h3>이번 밭일, 한 번만 도와줘</h3><p>일손을 고른 뒤 밭의 작업 버튼을 눌러 주세요.</p>${helpers.map(id=>btn({action:'world.delegate',args:{id},disabled:!!state.ap.delegated?.[id],pressed:ui.delegate===id,cls:'farm-helper-button',label:`${assetIcon(id==='neo'?'ui/farm_delegate':'portraits/'+id)}<span><b>${id==='neo'?'영냥이':BONDS[id].name} ${state.ap.delegated?.[id]?'대행 완료':ui.delegate===id?'선택 중':'도움받기'}</b><small>${id==='yun'?'수확':'물주기 또는 돌보기'} 한 번${id==='neo'?' · 이번 순 사냥 불가':''}</small></span>`})).join('')}</section>`;
}
// 비교용 숫자는 다음 영업 한 번만 내다본다. 실제 결산과 같은 예측 함수를 쓴다.
export function nextGrowth(state,plot,change={}){
 const turns=CROPS[plot.cropId].turns;
 const gain=farmForecast(state,{...plot,...change}).growth;
 return Math.min(100,Math.floor((plot.growth+gain)*100/turns));
}

function farmPreview(state,plot,order,wet,tended,canPlant){
 if(!plot){
  const missing=order.qty-(state.stock[order.crop.ingredient]||0);
  if(order.claimed)return '<div class="farm-preview">이번 순 납품 완료 · +'+order.gold.toLocaleString()+'G</div>';
  if(missing<=0){
   const label=INGREDIENTS[order.crop.ingredient].name+' '+order.qty+'개 납품 · +'+order.gold.toLocaleString()+'G';
   return '<div class="farm-preview farm-order"><strong>오늘 납품</strong>보유 '+(order.qty-missing)+'개'+
    btn({action:'farm.order',disabled:!farmCheck(state).ok,label})+'</div>';
  }
  const choose=canPlant?btn({action:'farm.select',args:{id:order.id},label:order.crop.name+' 고르기'}):'';
  return '<div class="farm-preview"><strong>오늘 납품</strong>'+esc(INGREDIENTS[order.crop.ingredient].name)+' '+missing+'개 부족 · 납품 시 +'+order.gold.toLocaleString()+'G'+choose+'</div>';
 }
 if(plot.growth>=CROPS[plot.cropId].turns)return '';
 const after=nextGrowth(state,plot);
 const water=wet?'':'<span>물 주면 '+nextGrowth(state,plot,{wateredDay:state.day})+'%</span>';
 const tend=tended?'':'<span>돌보면 '+nextGrowth(state,plot,{caredDay:state.day})+'%</span>';
 return '<div class="farm-preview"><strong>마감 후 '+after+'%</strong>'+water+tend+
  '<progress value="'+after+'" max="100" aria-label="현재 상태로 마감 후 성숙도"></progress></div>';
}

export function farmSheet(state,ui){
 const order=farmOrder(state);
 const f=state.farm,level=farmLevel(f),season=farmSeason(state.day, state.calendar?.turnsPerMonth || 3),weatherId=farmWeather(f,state.day,state.calendar?.turnsPerMonth || 3),weather=WEATHER[weatherId];
 const inSeason=crop=>crop && level>=crop.level && (f.greenhouse||crop.seasons.includes(season));
 const {left,crops}=seasonPlan(state);
 const rank=id=>(inSeason(CROPS[id])?0:2)+(crops.includes(id)?0:1);
 const seedsBySeason=Object.keys(CROPS).sort((a,b)=>rank(a)-rank(b));
 const selected=inSeason(CROPS[ui.farmCrop])?ui.farmCrop:seedsBySeason[0];
 const index=Math.max(0,Math.min(f.plots.length-1,ui.farmPlot||0)),p=f.plots[index],c=p?CROPS[p.cropId]:CROPS[selected],check=farmCheck(state),ready=p&&p.growth>=c.turns;
 const wet=p&&(p.wateredDay===state.day||weatherId==='rain'),tended=p?.caredDay===state.day,forecast=p?farmForecast(state,p):null;
 const action=(type,label,disabled=false)=>{
  const helper=ui.delegate&&helperAvailable(state,ui.delegate,type);
  const task={'farm.harvest':'수확','farm.water':'물 주기','farm.tend':'돌보기'}[type];
  const hint=helper?'선택한 동료가 한 번 대신해요':f.energy<1?'영업을 마치면 농장 행동력이 채워져요':'농장 행동력 1';
  return btn({action:type,args:{index,id:p?.id||selected},cls:type==='farm.harvest'?'primary':'',
   disabled:!check.ok||disabled||(!helper&&f.energy<1),title:`${index+1}번 밭 ${task} · ${hint}`,
   label:helper?label.replace('농장 행동력 1','동료 대행'):label});
 };
 // 수확할 밭을 먼저 찾고, 같은 작업은 현재 밭 다음부터 한 바퀴만 돈다.
 const pending=[];
 for(let step=1;step<f.plots.length;step++){
  const i=(index+step)%f.plots.length,plot=f.plots[i];
  if(!plot)continue;
  const job=plot.growth>=CROPS[plot.cropId].turns?0:
   weatherId!=='rain'&&plot.wateredDay!==state.day?1:plot.caredDay!==state.day?2:null;
  if(job!==null)pending.push({i,job});
 }
 const next=pending.sort((a,b)=>a.job-b.job)[0];
 const jump=next?btn({action:'farm.plot',args:{index:next.i},cls:'ghost farm-next',
   label:'다음 밭 보기 · '+(next.i+1)+'번 '+['수확','물 주기','돌보기'][next.job]+' →'}):'';
 const board=f.plots.map((plot,i)=>{
  const crop=plot&&CROPS[plot.cropId],ripe=plot&&plot.growth>=crop.turns,watered=plot&&(plot.wateredDay===state.day||weatherId==='rain'),cared=plot?.caredDay===state.day;
  const bed=!plot?'empty':cared?'tended':watered?'watered':'seeded',stage=ripe?2:plot?.growth>0?1:0;
  const growth=crop?Math.floor(plot.growth/crop.turns*100):0;
  return btn({action:'farm.plot',args:{index:i},pressed:index===i,cls:`farm-cell${index===i?' selected':''}${ripe?' ripe':''}`,title:`${i+1}번 밭 ${crop?.name||'빈 밭'}${crop?' · '+growth+'%':''}`,label:`<span class="soil-bed">${assetIcon('farm/bed_'+bed,plot?assetIcon('farm/bed_empty'):'')}${crop?`<span class="planted-crops stage-${stage}">${(stage?[0,1,2]:[0]).map(()=>assetIcon('crops/'+plot.cropId+'-'+stage)).join('')}</span>`:''}${ripe?'<span class="harvest-ready">수확</span>':''}</span><span class="plot-sign"><b>${crop?.name||'씨앗 심을 밭'}</b><small>${crop?ripe?(i+1)+'번 · 수확 가능':growth+'% · '+(!watered?'물 주기':!cared?'돌보기':farmForecast(state,plot).remaining+'순 예상'):(i+1)+'번 텃밭'}</small></span>`});
 }).join('');
 const seeds=seedsBySeason.map(id=>{const crop=CROPS[id],locked=!inSeason(crop);return btn({action:'farm.select',args:{id},cls:`crop-card${id===selected?' selected':''}`,disabled:locked,label:`${assetIcon(`crops/${id}-2`)}<b>${crop.name}</b><small>${level<crop.level?`Lv.${crop.level}`:locked?'온실 필요':`${crop.seedCost}G · ${crop.turns}순`}</small><small>${INGREDIENTS[crop.ingredient].name} ${crop.yield}개부터</small>`});}).join('');
 const ripeCount=f.plots.filter(pl=>pl&&pl.growth>=CROPS[pl.cropId].turns).length;
 const plant=plantCheck(state,selected,index),expandLevel=2+(f.plots.length-FARM.startPlots)/FARM.plotStep,expandCost=FARM.expandBase*(1+(f.plots.length-FARM.startPlots)/FARM.plotStep);
 const cropId=p?.cropId||selected;
 const lunch=ui.dev&&state.meta.devData?`<aside class="card" style="margin:6px 0"><b>원정 도시락 · ${meals[cropId].name}</b><p>${c.name} · ${effect(cropId)} · ${recipes(state).includes(cropId)?'준비 완료':'첫 수확으로 해금'}</p>${ui.expeditionVisit?'':expeditionLink('world',true)}</aside>`:'';
 const badge=p&&ui.expeditionVisit?`<div class="harvest-sample">${assetIcon('crops/'+cropId+'-2')}<div><label for="turn-growth">성숙도 ${Math.round(Math.min(1,p.growth/c.turns)*100)}%</label><progress id="turn-growth" max="${c.turns}" value="${Math.min(c.turns,p.growth)}"></progress></div></div>`:'';
 const actionButtons=!p?btn({action:'farm.plant',args:{index,id:selected},cls:'primary',disabled:!plant.ok,title:plant.ok?`${c.name} 심기 · 씨앗값 ${c.seedCost}G · 농장 행동력 1`:`${c.name} 심기 불가 · ${plant.reason}`,label:`${assetIcon('farm/seeds')}${c.name} 심기 · ${c.seedCost}G · 농장 행동력 1`}):ready?action('farm.harvest','수확해서 주방으로 · 농장 행동력 1',(f.energy<1&&!ui.delegate)):action('farm.water',`${assetIcon('farm/water')}${wet?(weatherId==='rain'?'빗물로 충분':'물 주기 완료'):'물 주기 · 농장 행동력 1'}`,wet||(f.energy<1&&!ui.delegate))+action('farm.tend',`${assetIcon('farm/seeds')}${tended?'돌봄 완료':'돌보기 · 농장 행동력 1'}`,tended||(f.energy<1&&!ui.delegate));
 const actionHint=!p?(plant.ok?`${c.name} 씨앗 · ${c.seedCost}G · 행동력 1`:plant.reason):ready?`${INGREDIENTS[c.ingredient].name} ${c.yield+Math.min(3,p.careTurns||0)+Math.floor((level-1)/FARM.levelYieldEvery)}개를 주방에 보낼 수 있어요.`:wet&&tended?'오늘 할 일은 마쳤어요. 영업을 마치면 자라요.':!wet?'물을 주면 다음 순에 더 자라요.':'흙을 돌보면 수확량도 늘어요.';
 const dock=`<div class="farm-action-dock"><p>${esc(actionHint)}</p><div class="row">${actionButtons}</div></div>`;
 const head=`<h2>연이의 달빛 농장${btn({action:'sheet.close',cls:'close ghost',label:'✕',title:'닫기'})}</h2><div class="farm-header"><div><b>농장 Lv.${level} · ${SEASONS[season]} ${left===1?'마지막 순':'· '+left+'순 남음'}</b><small>경험치 ${f.xp} / ${farmNextXp(f)}</small></div><div><b>농장 행동력 ${f.energy}/${maxFarmEnergy(f)}</b><small>영업 후 회복</small></div></div>`+gardenTabs(state,ui);
 if(ui.farmTab)return head+gardenPage(state,ui);
 const advice=growingTip(state,p,weatherId);
 const showWeatherTip=!ready&&!(wet&&['sun','dry'].includes(weatherId));
 const weatherTip=showWeatherTip?`<p class="small">${esc(f.greenhouse&&['dry','frost'].includes(weatherId)?'온실이 밭을 보호해요. 물과 돌봄으로 성장을 도와주세요.':weather.hint)}</p>`:'';
 const harvestAll=ripeCount?`<div class="row farm-harvest-all">${btn({action:'farm.harvestAll',cls:'primary',disabled:!check.ok||f.energy<ripeCount,title:f.energy<ripeCount?`다 자란 밭 ${ripeCount}곳을 거두려면 농장 행동력 ${ripeCount}이 필요해요`:'밭마다 농장 행동력 1',label:`다 자란 밭 ${ripeCount}곳 모두 수확 · 농장 행동력 ${ripeCount}`})}</div>`:'';
 return head+(advice||weatherTip)+harvestAll+`<div class="${ui.expeditionVisit?'visit-farm':'orchard-desk'}">
   <div class="farm-playfield ${weatherId}">${decoration(state)}<canvas id="farm-yeoni" width="192" height="192" aria-label="꽃돼지 연이"></canvas><span class="farm-motion-caption" hidden></span><span class="farm-weather">${weather.icon} ${weather.name}</span><div class="farm-board" aria-label="작물 밭">${board}</div></div>
   <div class="farm-tools">
    <h3>${index+1}번 밭 · ${p?c.name:'씨앗 심기'}<small class="farm-purse">${state.gold.toLocaleString()}G</small></h3>
    ${p?dock:''}${jump}${badge}${farmPreview(state,p,order,wet,tended,inSeason(order.crop)&&order.id!==selected)}
    ${!p?`<div class="seed-heading"><b>씨앗 바구니 · ${Object.keys(CROPS).length}종</b>${btn({action:'farm.catalog',label:ui.allSeeds?'접기':'모두 보기',pressed:!!ui.allSeeds})}</div><div class="seed-shelf${ui.allSeeds?' expanded':''}" aria-label="씨앗 바구니">${seeds}</div>`:''}
    ${ready?'':`<p class="small">${!p?left<=c.turns?'계절이 바뀌어도 심어 둔 작물은 계속 자라요.':'이번 계절 축제에 쓸 작물을 먼저 모아 뒀어요.':`오늘과 같은 날씨·돌봄이 이어지면 약 ${forecast.remaining}순 뒤 수확 · 예상 ${forecast.qty}개.`}</p>`}
    ${p?'':dock}${lunch}<p class="farm-feedback" role="status">${esc(ui.farmFeedback||'밭을 눌러 오늘 돌볼 작물을 골라 주세요.')}</p>
   </div>
  </div>
  ${helperPanel(state,ui)}${neoFarmRow(state)}${p?`<section class="card farm-order"><h3>오늘의 농장 납품</h3><p>${esc(order.crop.name)}에서 얻는 ${esc(INGREDIENTS[order.crop.ingredient].name)} ${order.qty}개 · 보상 ${order.gold.toLocaleString()}G</p><p>보유 ${state.stock[order.crop.ingredient]||0}개 · 이번 순에 한 번</p>${btn({action:'farm.order',disabled:!check.ok||order.claimed||(state.stock[order.crop.ingredient]||0)<order.qty,label:order.claimed?'이번 순 납품 완료':'재료 납품하기'})}</section>`:''}
  <details class="farm-detail"><summary>농장 관리와 성장 안내</summary><p class="small">물주기: 성장 +0.75순 · 돌보기: 성장 +1순과 수확 +1개(최대 +3). 자연 성장은 0.25순, 건조·서리는 0.1순이에요. 비는 무료로 물을 주고, 온실은 날씨와 계절을 보호해요. 수확 재료는 바로 요리에 쓸 수 있어요.</p>${btn({action:'farm.careAll',disabled:level<3||!check.ok,label:'모든 밭 돌보기 · 작업마다 농장 행동력 1'})}<div class="grid2">${btn({action:'farm.expand',disabled:!check.ok||level<expandLevel||f.plots.length>=FARM.maxPlots||state.gold<expandCost,label:`밭 +2 · ${expandCost}G`})}${btn({action:'farm.greenhouse',disabled:!check.ok||f.greenhouse||level<FARM.greenhouseLevel||state.gold<FARM.greenhouseCost,label:f.greenhouse?'온실 사용 중':`온실 · Lv.${FARM.greenhouseLevel} · ${FARM.greenhouseCost}G`})}</div></details>`;
}
// 연이는 농장 전용 정면 시트, 대행은 영냥이 작업 시트를 쓴다.
export function farmActorPose(motion,age,walking,reduced=false){
 const active=!!motion&&age<1800,action=active&&!walking&&age>200;
 const cat=motion?.actor==='neo_cat';
 return {key:cat?(action?'neo_cat_farm':'neo_cat'):action?'yeoni_farm_v2':'yeoni_farm_front',state:action?motion.kind:walking?'walk':'idle',
  animationFrame:action?(reduced?3:Math.min(3,Math.floor(Math.max(0,age-200)/350))):walking?undefined:0,
  // 기본 원화의 물줄기와 삽날은 오른쪽을 향한다. 왼쪽 밭에서는 통로 쪽으로 물을 쏟지 않게 한다.
  flipX:action&&motion.index%2===0&&['plant','water','tend'].includes(motion.kind),
  facing:'down',idleMotion:!active,reducedMotion:reduced};
}
export function drawFarm(state,now,ui={}){
 const cv=document.getElementById('farm-yeoni'),field=cv?.parentElement;if(!cv)return;
 const ctx=cv.getContext('2d');ctx.clearRect(0,0,192,192);
 const motion=currentFarmMotion(ui,now),active=!!motion;
 const index=active?motion.index:(ui.expeditionVisit?ui.farmPlot??ui.farmLastPlot:ui.farmLastPlot??ui.farmPlot)??0;
 const cell=field.querySelector(`[data-action="farm.plot"][data-index="${index}"]`);
 if(!cell)return;
 const rect=cell.querySelector('.soil-bed').getBoundingClientRect(),base=field.getBoundingClientRect(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 // 밭이 아닌 옆 통로에서 작업한다. 좁은 화면은 몸의 절반까지 밭 가장자리에 겹친다.
 const center=rect.left-base.left+rect.width/2;
 const aisle=center+(index%2?-1:1)*rect.width*.48;
 const target={x:aisle-36,y:rect.bottom-base.top+6};
 const {walking,facing,age,distance}=farmMotionStep(ui,motion,now,target,field.clientWidth/2-36,reduced);
 if(motion){ui.farmActor=motion.actor;ui.farmLastPlot=motion.index;}
 cv.style.left=ui.farmPosition.x+'px';cv.style.top=ui.farmPosition.y+'px';
 // 작업 중에도 사용자가 씨앗 바구니와 동료 메뉴를 자유롭게 스크롤할 수 있다.
 const pose=farmActorPose(motion||{actor:ui.farmActor},active?age:Infinity,walking,reduced);
 const cat=ui.farmActor==='neo_cat';
 if(walking&&cat)pose.facing=facing;
 if(!reduced)atlas('../stride/teahouse');
 cv.setAttribute('aria-label',pose.key.startsWith('neo_cat')?'밭일하는 영냥이':'꽃돼지 연이');
 cv.dataset.phase=walking?'walk':active?'work':'idle';cv.dataset.plot=String(index);cv.dataset.kind=motion?.kind||'';cv.dataset.frame=String(pose.animationFrame??0);
 const stride=cat?67:87;
 const step=walking&&perform(ctx,cat?'neo_cat':'yeoni_pig',compass[facing],'walk',distance%stride/stride,96,188,184);
 if(!step)drawActor(ctx,pose.key,{x:96,y:188,size:184,...pose,t:now});
 const caption=field.querySelector('.farm-motion-caption');
 if(caption){caption.hidden=!active;caption.textContent=active?`${motion.actor==='neo_cat'?'영냥이':'연이'} · ${index+1}번 밭 ${walking?'이동 중':({plant:'씨앗 심기',water:'물주기',tend:'흙 돌보기',harvest:'수확하기'})[motion.kind]}`:'';}
}
