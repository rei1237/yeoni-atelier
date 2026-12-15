// 손으로 조절하는 동안만 자동 타이밍 대신 같은 0~100 눈금을 직접 움직인다.
// 조리 완료와 재료 차감은 기존 craft.heat 한 곳에서만 처리한다.
import {cookingDifficulty,qualityForTiming} from '../data/cooking-quality.js';
export function handValue(oven,ms,x,speed){
 return Math.max(0,Math.min(100,Math.round(oven?x*100:ms*50/(speed*1.5))));
}
export function handBench(menu){
 const d=cookingDifficulty(menu.id),oven=menu.station==='oven';
 const label=oven?'밀대를 끌어 금빛 선에서 놓아요':'꾹 눌러 붓고 금빛 선에서 놓아요';
 return '<div data-caption="'+label+'" class="hand-bench '+(oven?'knead':'pour')+'" role="button" tabindex="0" aria-label="'+label+(oven?' · 좌우 방향키로 밀고 Enter로 굽기':' · 스페이스바를 누르다가 놓기')+'" style="--band:'+d.width+'%;--ink:'+menu.color+'">'+
  '<div class="hand-tool">'+(oven?
  '<div class="dough"></div><span class="roll"><i></i></span>':
  '<div class="glass"><div class="liquid"></div><span></span></div><div class="stream"></div>')+
  '<div class="hand-mark"></div></div><strong>'+label+'</strong></div>';
}
export function handTiming(c,now){
 const h=c.hand;
 return handValue(h.oven,now-h.start,h.x,cookingDifficulty(c.menuId).speedMs);
}
export function paintBench(c,value){
 const marker=document.querySelector('.heat-track i');
 if(marker)marker.style.left=value+'%';
 const b=document.querySelector('.hand-bench');
 if(!b)return;
 b.style.setProperty('--level',(c.hand?value:0)+'%');
 b.classList.toggle('working',!!c.hand);
 const quality=qualityForTiming(value,c.menuId);
 b.dataset.grade=c.hand?quality:'';
 const hint=b.querySelector('strong');
 const message=!c.hand?b.dataset.caption:quality==='perfect'?(c.hand.keyboard&&c.hand.oven?'Enter로 굽기':'지금 놓아요!'):value<50?(c.hand.oven?'오른쪽으로 조금 더':'조금 더 부어요'):(c.hand.oven?'왼쪽으로 조금만':quality==='good'?'지금 놓으면 좋아요':'넘쳤어요! 보통으로 완성돼요');
 if(hint.textContent!==message)hint.textContent=message;
}
export function bindBench(sheet,ui,sound){
 let grip;
 function move(e){
  if(!grip||grip.id!==e.pointerId)return;
  const rect=grip.tool.getBoundingClientRect();
  grip.c.hand.x=(e.clientX-rect.left)/rect.width;
 }
 function release(e){
  if(!grip||e&&grip.id!==e.pointerId)return;
  const {c,tool}=grip;
  if(e?.type==='pointerup')move(e);
  grip=null;
  // 화면 전환·손가락 취소·잔을 스친 경우에는 주문을 제출하지 않는다.
  const commit=(e?.type==='pointerup'||e?.type==='keyup')&&ui.craft===c&&ui.sheet?.kind==='craft'&&c.step===1&&tool.isConnected&&
    (c.hand.oven||performance.now()-c.hand.start>=180);
  if(commit)sheet.querySelector('[data-action="craft.heat"]')?.click();
  delete c.hand;
 }
 // 도구에 초점이 있을 때만 조리 키를 받는다. 취소와 초점 이탈은 재료를 쓰지 않는다.
 window.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||!grip||!grip.tool.isConnected||ui.craft!==grip.c)return;
  e.preventDefault();e.stopPropagation();release();
 },true);
 sheet.addEventListener('keydown',e=>{
  const bench=e.target.closest('.hand-bench'),c=ui.craft;
  if(!bench||c?.step!==1||c.assist||e.ctrlKey||e.altKey||e.metaKey||grip&&grip.id!=='key')return;
  const oven=bench.classList.contains('knead');
  if(!(oven?['ArrowLeft','ArrowRight','Enter',' ']:[' ']).includes(e.key))return;
  e.preventDefault();
  if(e.repeat&&!e.key.startsWith('Arrow'))return;
  if(oven&&!e.key.startsWith('Arrow')){if(!grip)bench.querySelector('strong').textContent='좌우 방향키로 밀대를 움직여요';return;}
  if(!grip){
   grip={id:'key',c,tool:bench.querySelector('.hand-tool')};
   c.hand={oven,keyboard:true,start:performance.now(),x:0};sound('tap');
  }
  if(oven)c.hand.x=Math.max(0,Math.min(1,c.hand.x+(e.key==='ArrowRight' ? .05 : -.05)));
 });
 sheet.addEventListener('keyup',e=>{
  if(grip?.id!=='key'||!(e.key===' '||grip.c.hand.oven&&e.key==='Enter'))return;
  e.preventDefault();release({type:'keyup',pointerId:'key'});
 });
 sheet.addEventListener('focusout',()=>{if(grip?.id==='key')release()});
 sheet.addEventListener('pointerdown',e=>{
  const bench=e.target.closest('.hand-bench'),c=ui.craft;
  if(!bench||grip||!e.isPrimary||e.button!==0||c?.step!==1||c.assist)return;
  e.preventDefault();
  bench.setPointerCapture(e.pointerId);
  grip={id:e.pointerId,c,tool:bench.querySelector('.hand-tool')};
  c.hand={oven:bench.classList.contains('knead'),start:performance.now()};
  move(e);sound('tap');
 });
 sheet.addEventListener('pointermove',move);
 for(const event of ['pointerup','pointercancel','lostpointercapture'])sheet.addEventListener(event,release);
 window.addEventListener('blur',()=>release());
}
