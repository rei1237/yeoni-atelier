import {dispatch,registerLab} from '../game/engine.js';
import {loadAssetImages,imageFor} from '../render/assets.js';
import {GUIDES} from '../ui/tutorials.js';
import {start,record,replay,step,command,preview,project} from './battle.js';
import {pos,xy,coord,at,tide,reachable,allies,units,tile,cost,damage,vacant} from './board.js';
import {names} from './actions.js';
import {statNames,passive} from './growth.js';
import {art,cell,draw,center} from './paint.js';
import {animate} from './theater.js';

registerLab(step);
const clear=new URLSearchParams(location.search).get('stage')!=='river';
const key='yeoni-atelier.dev-lab.v3.'+(clear?'garden':'river'), $=id=>document.getElementById(id);
const lab=$('lab');
lab.innerHTML=`<header>
<nav><a href="/?dev=1">‹ 카페</a><b>카페 방어전</b><button class="plain" data-op="menu">기록 · 설정</button></nav>
<div class="row"><h1>${clear?'달빛 정원 · 적 전멸':'한 시간을 찾아 D8로 돌아오기'}</h1><strong id="turn"></strong></div>
<div id="clock" class="row"></div><div id="notice" role="status"></div>
</header>
<figure><canvas id="board" tabindex="0" aria-label="전장. 방향키로 이동하고 Enter로 선택하세요."></canvas><div id="flash"></div></figure>
<section><div id="party"></div><div id="hint" aria-live="polite"></div><div id="opts" class="opts"></div></section>
<dialog id="modal"></dialog>`;
const canvas=$('board'),modal=$('modal');
await loadAssetImages(undefined,{keys:art});
const scene=imageFor('backgrounds/river_night');
if(scene)document.body.style.setProperty('--scene','url("'+scene.src+'")');
if(art.some(k=>!imageFor(k)))$('notice').textContent='일부 그림을 불러오지 못해 임시 표시 중입니다.';
let s=start(613,null,0,clear),raw=null,broken=false,busy=false,skip=false,ui={},view=s;
const pref={coords:false,fast:false,reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,mute:false};
try{
 raw=localStorage.getItem(key);
 if(raw){
  const saved=JSON.parse(raw);
  const first=saved.first?replay(saved.first):null;
  if(first&&(!first.result||first.result!=='win'||saved.first.profile))throw Error();
  if(JSON.stringify(saved.current.profile)!==JSON.stringify(first?.profile||null))throw Error();
  s=replay(saved.current);if(s.clear!==clear)throw Error();
 }
 for(const k of Object.keys(pref))if(localStorage.getItem(key+'.'+k)!==null)pref[k]=localStorage.getItem(key+'.'+k)==='1';
}catch{broken=true}
function save(){
 try{
  if(localStorage.getItem(key)!==raw){$('notice').textContent='다른 탭의 기록이 있어 저장을 멈췄어요. 새로고침해 주세요.';return}
  const first=raw&&!broken?JSON.parse(raw).first:null;
  const data=JSON.stringify({current:record(s),first:first||null});
  localStorage.setItem(key,data);raw=data;broken=false;
 }catch{$('notice').textContent='저장 공간을 확인해 주세요. 지금은 이 창에서만 진행돼요.'}
}
function resetUI(){ui={coords:pref.coords,cursor:ui.cursor||null}}
const icon={attack:2,bind:0,cut:1,heal:3,bridge:0,pull:1};
const btn=(op,label,cls='',disabled=false)=>'<button data-op="'+op+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+(op.startsWith('act:')&&icon[op.split(':')[1]]!=null?'<i class="gem g'+icon[op.split(':')[1]]+'"></i>':'')+label+'</button>';
const face=u=>{const img=imageFor('portraits/'+u.form);return img?'<img alt="" class="face" src="'+img.src+'">':''};
function pop(html,buttons){
 modal.innerHTML=html+'<footer>'+buttons+'</footer>';
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
const tileName={'.':'평지',h:'언덕 · 원거리 사거리 +1',r:'갈대 · 원거리 피해 −2',v:'덩굴길',x:'끊긴 다리',b:'돌다리','~':'강'};
const help={bridge:'중앙을 열면 끝까지 건널 수 있어요.',bind:'이동 봉쇄 · 동료가 공격하면 한 칸 연계',cut:'이번 울림을 멈추고 공격해요.',pull:'루나 쪽으로 한 칸 당겨요.',wait:'다음 차례까지 방어 +2',pass:'한 시간을 넘겨요. 행동 횟수는 그대로예요.',return:'한 시간을 들고 돌아와요.'};
function forecast(st,p,u){
 const risk=st.intents.filter(i=>i.hits.some(h=>h.p===p));
 const amount=risk.reduce((n,i)=>n+damage(st,st.units[i.id],u,i.route.at(-1)||pos(st.units[i.id]),p),0);
 return risk.length?'예고 피해 '+Math.max(0,amount-u.shield):'예고 밖';
}
function detail(a,u){
 const v=ui.preview.state.units[a.target],ch=a.chance;
 let t='<b>'+names[a.action]+'</b> '+(v?.name||'')+(a.to?' → '+a.to:'');
 if(ch?.amount){
  const [n,f]=ch.amount,sign=a.action==='heal'?'+':'−';
  t+=' · 일반 '+ch.N+'% '+sign+n+(ch.F?' / 필살 '+ch.F+'% '+sign+f:' / 필살 휴식');
  if(a.action==='cut')t+='<br>이번 울림 취소';
  if(v.bound&&a.action==='attack')t+=vacant(ui.preview.state,ui.preview.p).length?'<br>한 칸의 인연 · 추가 이동':'<br>인접한 빈칸이 없어요.';
 }else t+=' · '+(help[a.action]||'')+(ch?' 필살 '+ch.F+'%':'');
 return t;
}
const optionsFor=u=>['attack',...(u.id==='yeoni'?['bridge','bind']:u.id==='neo'?['cut']:['heal','pull']),'pass','wait'];
const targetCell=a=>a.action==='pull'?a.to:a.target?pos(ui.preview.state.units[a.target]):a.to;
function render(){
 view=s;
 const o=s.objective,holder=s.units[o.holder],u=s.units[ui.id],pv=ui.preview;
 $('turn').textContent=(s.limit+1-s.round)+'턴 남음';
 $('clock').innerHTML=clear?'<span>남은 적 '+units(s).filter(w=>w.enemy).length+'명 · '+s.round+'/'+s.limit+'턴</span><a href="lab.html?dev=1&stage=river">특수 임무 · 강 건너기 ›</a>':'<span>◷ '+(holder?holder.name+' 운반 중':o.ground+' · 한 시간')+'</span><span>'+(tide(s.round)?'밀물 '+tide(s.round)+' · ':'')+(tide(s.round+1)?'다음 ↑ '+tide(s.round+1)+' 비용 3':'마지막 라운드')+'</span>';
 $('party').innerHTML=['neo','yeoni','luna'].map(id=>{
  const w=s.units[id];
  return btn('unit:'+id,face(w)+'<span>'+w.name+(w.acted?' ✓':'')+'<br><small>'+(w.hp?'HP '+w.hp+'/'+w.maxHp:'이탈')+'</small></span>',id===ui.id?'on':'',!w.hp||s.phase!=='player');
 }).join('');
 let hint='',opts='',cancel=btn('cancel','취소');
 ui.targets=[];ui.projection=null;
 if(s.result){
  hint='훈련 종료 · '+s.round+'라운드';opts=btn('result','결과 보기','primary')+btn('retry','재도전');
 }else if(s.pendingLink){
  ui.targets=s.pendingLink.cells;
  hint='<b>한 칸의 인연</b> · '+s.units[s.pendingLink.id].name+'의 추가 이동 칸을 골라 주세요.';
  opts=ui.targets.map(p=>btn('link:'+p,p,'accent')).join('')+btn('link','그대로 있기');
 }else if(ui.inspect){
  const w=s.units[ui.inspect],i=s.intents.find(i=>i.id===w.id);
  hint='<b>'+w.name+'</b> HP '+w.hp+'/'+w.maxHp+' · 공격 '+w.atk+' · 방어 '+w.def+'<br>'+
   (i?i.reason+' · '+(i.route.join('→')||'제자리')+' · '+(i.hits.map(h=>h.p+' '+(h.amount??'공격 '+h.attack)).join(', ')||'공격 없음'):'이번에는 쉬어요.');
  opts=cancel+btn('forecast','전체 예고');
 }else if(!u){
  hint=ui.note||(clear?'동료를 골라 발자국이 있는 칸으로 이동하세요.<br><b>사선은 공격 예고</b> · 적을 누르면 의도가 보여요.':'동료를 골라 이동하세요. <b>사선은 공격 예고</b>예요.<br>중앙은 연이의 덩굴길로, 양쪽은 돌다리로 건너요.');
  opts=btn('guide','전술 안내')+btn('forecast','적 예고')+btn('end','턴 종료','primary');
 }else if(u.acted){
  hint=u.name+' · 행동 완료 · Lv.'+u.level+' · EXP '+u.xp+'<br>'+u.finisher+' · '+forecast(s,pos(u),u);
  opts=cancel+btn('end','턴 종료');
 }else if(!pv){
  hint='<b>'+u.name+'</b> Lv.'+u.level+' · EXP '+u.xp+' · 이동 '+u.move+' · '+u.finisher+'<br>'+(ui.note||'발자국을 누르거나 현재 칸에서 행동하세요.');
  opts=btn('stay','제자리 행동','accent')+btn('stats','능력치')+cancel;
 }else{
  const v=pv.state.units[u.id],choices=pv.actions,selected=ui.choice;
  const danger=forecast(pv.state,pv.p,v);
  const part=pv.p+' · 비용 '+pv.cost+'/'+u.move+' · '+danger;
  if(selected){
   const after=project(pv,ui.id,selected);
   ui.projection=after;
   const risk=forecast(after,pv.p,after.units[ui.id]);
   const change=pv.p+' · 비용 '+pv.cost+' · '+(danger===risk?risk:danger+' → '+risk);
   hint=detail(selected,u)+'<br><small>'+change+' · 남은 동료 '+allies(s).filter(w=>!w.acted&&w.id!==u.id).length+'</small>';
   ui.targets=[targetCell(selected)].filter(Boolean);
   opts=cancel+btn('confirm',names[selected.action]+' 확정','primary');
  }else if(ui.action){
   const list=choices.filter(a=>a.action===ui.action);
   ui.targets=list.map(targetCell);
   hint=part+'<br>'+names[ui.action]+(ui.action==='pull'?' 도착지':' 대상')+'를 고르세요.';
   opts=list.map(a=>btn('choice:'+choices.indexOf(a),(s.units[a.target]?.name||'')+' '+targetCell(a),'accent')).join('')+cancel;
  }else if(pv.win){
   hint='한 시간을 들고 D8에 도착하면 승리해요.';opts=cancel+btn('home','귀환 확정','primary');
  }else{
   const can=k=>choices.some(a=>a.action===k);
   const msg=!clear&&pv.state.objective.holder===u.id&&at(pv.state,'D8')?'귀환 칸에 동료가 있어요. 옆에서 전달하세요.':can('pass')?'인접한 동료에게 전달할 수 있어요.':v.id==='neo'&&!can('cut')?(v.cool>=s.round?'끊기 휴식 중':!s.intents.some(i=>i.id==='bell')?'울림 예고가 없어 끊기를 쉴게요.':'종지기 옆에서 울림을 끊을 수 있어요.'):tileName[tile(s,pv.p)];
   hint='<b>'+part+'</b><br>'+msg;
   ui.targets=choices.map(targetCell).filter(Boolean);
   opts=optionsFor(u).filter(k=>(k!=='pass'||can(k))&&(!clear||k!=='bridge')).map(k=>btn('act:'+k,names[k],can(k)&&k!=='wait'?'accent':'',!can(k))).join('')+cancel;
  }
 }
 $('hint').innerHTML=hint;$('opts').innerHTML=opts;
 draw(canvas,s,ui);
}
function select(id){
 resetUI();ui.id=id;
 const w=s.units[id];if(!w.acted)ui.stops=reachable(s,w).stops;
}
function destination(p){
 ui.preview=preview(s,ui.id,p);ui.stops=null;ui.choice=ui.action=null;
}
function choose(k){
 const list=ui.preview.actions.filter(a=>a.action===k);
 ui.action=k;ui.choice=list.length===1?list[0]:null;
}
function back(){
 if(ui.choice||ui.action)ui.choice=ui.action=null;
 else if(ui.preview)select(ui.id);
 else resetUI();
}
function tap(p){
 if(!p||busy||s.result||modal.open)return;
 const w=at(s,p);
 if(s.pendingLink){if(s.pendingLink.cells.includes(p))send({type:'link',to:p});return}
 if(ui.preview&&ui.targets.includes(p)){
  const list=ui.preview.actions.filter(a=>targetCell(a)===p&&(!ui.action||ui.action===a.action));
  if(list.length===1)ui.choice=list[0];
  else if(list.length){ui.action=null;ui.note='기술을 골라 주세요.'}
 }else if(ui.preview&&(ui.preview.path.includes(p)||ui.preview.p===p))select(ui.id);
 else if(ui.stops?.[p])destination(p);
 else if(w&&!w.enemy)select(w.id);
 else if(w){resetUI();ui.inspect=w.id}
 else if(ui.id&&preview(s,ui.id,p))destination(p);
 else{
  const note=p+' · '+tileName[tile(s,p)]+' · '+(isFinite(cost(s,p))?'비용 '+cost(s,p):'통행 불가');
  if(ui.preview)select(ui.id);
  ui.note=note;
 }
 render();
}
function report(e){
 const w=s.units[e.id],target=s.units[e.target]?.name||'';
 switch(e.kind){
  case 'action':return w.name+' · '+names[e.action]+' '+target+' '+(e.to||'')+(e.chance?' · 필살 '+e.chance.F+'% '+(e.rank?w.finisher+' “'+e.line+'”':'일반'):'');
  case 'xp':return w.name+' +'+e.amount+' EXP';
  case 'level':return w.name+' Lv.'+e.level+'<br>'+statNames.map((k,i)=>e.after[i]>e.before[i]?'<em>'+k+' '+e.before[i]+' → '+e.after[i]+'</em>':'').filter(Boolean).join(' · ')+'<br>Lv.3 '+passive[w.id];
  case 'hit':case 'heal':case 'shield':return w.name+' → '+target+' '+(e.kind==='hit'?'−':e.kind==='shield'?'보호막 ':'+')+e.amount;
  case 'miss':return w.name+' '+e.p+' 빗나감';
  case 'take':case 'drop':return w.name+' · 한 시간 '+(e.kind==='drop'?'낙하':'획득');
  case 'move':return w.name+' '+e.path.join(' → ');
  default:return '';
 }
}
function result(){
 const won=s.result==='win',reason={win:clear?'정원의 적을 모두 물리쳤어요.':'한 시간을 D8까지 무사히 가져왔어요.',timeout:clear?'7턴이 지나 적이 남았어요. 묶기와 동료의 공격을 이어 보세요.':'5라운드 안에 귀환하지 못했어요. 마지막 전달을 받을 동료를 D8에 남겨 보세요.',wiped:'전원이 이탈했어요. 울림을 끊거나 갈대에 몸을 숨겨 보세요.',quit:'훈련을 중단했어요.'};
 pop('<h2>'+s.round+'라운드 · '+(won?'승리':s.result==='quit'?'훈련 중단':'패배')+'</h2><p>'+reason[s.result]+'</p>'+(clear?'':'<p>◷ '+s.objective.trail.join(' → ')+'</p>')+
 '<p class="small">'+(won&&!s.initialProfile?'첫 승리 · 전원 65 EXP 포함':'훈련 기록 · 추가 성장 저장 없음')+'</p>'+
 ['yeoni','neo','luna'].map(id=>{
 const u=s.units[id];return '<article>'+u.name+' Lv.'+u.level+' · EXP '+u.xp+' · 활동 +'+u.activity+
 s.levels.filter(e=>e.id===id).map(e=>'<p>'+report(e).split('<br>').slice(1).join('<br>')+'</p>').join('')+'</article>';
 }).join(''),btn('retry','재도전','primary')+btn('menu','전투 기록')+btn('close','전장 보기'));
}
function panel(op){
 const close=btn('close','닫기');
 if(op==='result')result();
 if(op==='guide')pop('<h2>카페 방어전</h2>'+GUIDES.lab.steps.map(t=>'<p>'+t+'</p>').join('')+
 '<p>키보드는 방향키와 Enter로 칸을 고르고 Tab으로 행동을 선택하세요. Esc는 취소예요.</p>',close);
 if(op==='forecast')pop('<h2>이번 적 차례</h2><p>조준한 칸은 바뀌지 않아요. 빈칸의 숫자는 방어 적용 전 공격력이에요.</p>'+
 s.intents.map(i=>'<article><b>'+s.units[i.id].name+' · '+i.reason+'</b><br>'+[pos(s.units[i.id]),...i.route].join(' → ')+' · '+(i.hits.map(h=>h.p+' '+(h.amount===null?'공격 '+h.attack:'피해 '+h.amount)).join(' / ')||'공격 없음')+'</article>').join('')+'<p>마지막 턴은 적 행동 없이 끝나요.</p>',close);
 if(op==='stats'){
  const u=s.units[ui.id];
  pop('<h2>'+u.name+' · '+u.finisher+'</h2><p>공격 '+u.atk+' · 방어 '+u.def+' · 사거리 '+u.range+'<br>기량 '+u.skill+' · 속도 '+u.speed+' · 행운 '+u.luck+'</p><p>Lv.3 '+passive[u.id]+'</p><p>필살 후 다음 한 라운드는 쉬어요. '+(u.rest>=s.round?'지금은 휴식 중이에요.':'미발동 누적 '+u.miss+'회')+'</p>',close);
 }
 if(op==='menu')pop('<h2>훈련 기록</h2><p>'+(clear?'달빛 정원':'LAB-01')+' · 시드 '+s.seed+' · '+s.revision+'번째 명령</p>'+
 Object.entries({coords:'좌표 표시',fast:'빠르게 보기',reduce:'연출 생략',mute:'효과음 끄기'}).map(([k,label])=>'<label><input type="checkbox" data-pref="'+k+'" '+(pref[k]?'checked':'')+'>'+label+'</label>').join('')+
 '<h3>전투 기록</h3>'+s.history.slice().reverse().map(h=>'<article><b>'+h.round+'라운드</b><br>'+h.events.map(report).filter(Boolean).join('<br>')+'</article>').join(''),
 '<a href="lab.html?dev=1'+(clear?'&stage=river':'')+'">'+(clear?'강 건너기':'달빛 정원')+'</a>'+close+btn('guide','전술 안내')+(s.result?btn('new','새 시드 훈련'):btn('quit','훈련 포기')));
}
async function send(cmd){
 if(busy||broken)return;
 const old=s,r=dispatch(s,{...cmd,revision:s.revision});
 if(!r.ok)return;
 busy=true;skip=false;modal.close();resetUI();s=r.state;
 if(cmd.type==='retry'&&old.result==='win'&&!old.initialProfile){
  const first=record(old);
  try{
   if(localStorage.getItem(key)===raw){
    const next=JSON.stringify({first,current:record(s)});localStorage.setItem(key,next);raw=next;
   }
  }catch{$('notice').textContent='저장 공간이 부족해요.'}
 }
 save();
 $('opts').innerHTML=btn('skip','연출 건너뛰기','primary');
 $('party').querySelectorAll('button').forEach(b=>b.disabled=true);
 $('hint').textContent='행동을 보여 주고 있어요.';
 try{
  view=structuredClone(old);
  if(!pref.reduce)await animate(view,r.events,{
   paint:fx=>draw(canvas,view,ui,fx),hint:t=>$('hint').textContent=t,flash:$('flash'),face,report,pref,skip:()=>skip
  });
 }finally{
  busy=false;$('flash').innerHTML='';render();
  if(s.result)result();
  else if(s.pendingLink||ui.cursor)canvas.focus({preventScroll:true});
 }
}
function handle(op){
 if(op==='skip'){skip=true;return}
 if(busy)return;
 const [k,arg]=op.split(':');
 if(k==='close'){modal.close();return}
 if(k==='repair'){
  try{localStorage.removeItem(key)}catch{}
  raw=null;broken=false;s=start(613,null,0,clear);modal.close();save();render();return
 }
 if(k==='new')return send({type:'retry',seed:crypto.getRandomValues(new Uint32Array(1))[0]});
 if(k==='retry')return send({type:'retry'});
 if(k==='quit'||k==='end')return pop('<h2>'+(k==='quit'?'훈련을 포기할까요?':'남은 동료를 대기시킬까요?')+'</h2><p>'+(k==='quit'?'이번 전투의 임시 성장만 사라져요.':s.round===s.limit?'지금 종료하면 임무에 실패해요.':'대기하면 방어가 2 올라요.')+'</p>',btn('close','취소')+btn('do:'+k,'확인','primary'));
 if(k==='do')return send({type:arg});
 if(k==='link')return send({type:'link',to:arg||null});
 if(k==='confirm'||k==='home'){
  const a=ui.choice||ui.preview.actions[0];
  return send(command(s,ui.id,ui.preview.p,a.action,a.target,a.to));
 }
 if(k==='cancel')back();
 else if(k==='unit')select(arg);
 else if(k==='stay')destination(pos(s.units[ui.id]));
 else if(k==='act')choose(arg);
 else if(k==='choice')ui.choice=ui.preview.actions[Number(arg)];
 else return panel(k);
 render();
}
lab.addEventListener('click',e=>{
 const b=e.target.closest('[data-op]');
 if(!b||b.disabled||!lab.contains(b))return;
 const keyboard=e.detail===0;
 handle(b.dataset.op);
 if(keyboard&&!busy&&!modal.open)(document.querySelector('#opts button:not(:disabled)')||canvas).focus();
});
modal.onchange=e=>{
 const k=e.target.dataset.pref;if(!k)return;
 pref[k]=e.target.checked;
 try{localStorage.setItem(key+'.'+k,pref[k]?'1':'0')}catch{}
 ui.coords=pref.coords;render();
};
let finger;
canvas.onpointerdown=e=>{
 finger=!busy&&e.isPrimary?{id:e.pointerId,x:e.clientX,y:e.clientY,rev:s.revision}:null;
 canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove=e=>{if(finger&&Math.hypot(e.clientX-finger.x,e.clientY-finger.y)>10)finger=null};
canvas.onpointercancel=()=>finger=null;
canvas.onpointerup=e=>{
 if(finger?.id===e.pointerId&&finger.rev===s.revision){ui.cursor=null;tap(cell(canvas,e.clientX,e.clientY))}
 finger=null;
};
document.addEventListener('keydown',e=>{
 if(modal.open||busy)return;
 if(e.key==='Escape'){back();render();canvas.focus();return}
 const delta={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
 if(delta){
  e.preventDefault();canvas.focus();
  const {x,y}=xy(ui.cursor||'D8');ui.cursor=coord(x+delta[0],y+delta[1])||ui.cursor||'D8';
  canvas.setAttribute('aria-label',ui.cursor+' '+(at(s,ui.cursor)?.name||tileName[tile(s,ui.cursor)]));render();
 }else if(e.key==='Enter'&&e.target===canvas&&!e.repeat){
  e.preventDefault();ui.cursor||='D8';tap(ui.cursor);
 }
});
new ResizeObserver(()=>draw(canvas,view,ui)).observe(canvas);
document.addEventListener('visibilitychange',()=>{if(document.hidden){skip=true;finger=null}});
resetUI();render();
if(broken){
 modal.oncancel=e=>{if(broken)e.preventDefault()};
 pop('<h2>훈련 저장을 읽지 못했어요</h2><p>카페 저장은 그대로예요. 훈련 기록만 새로 시작할 수 있어요.</p>',btn('repair','훈련 기록 새로 만들기')+'<a href="/?dev=1">카페로</a>');
}else if(s.result)result();

