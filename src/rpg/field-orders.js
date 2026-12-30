import {pos,xy,units} from './board.js';
import {names} from './actions.js';
import {raider,tactics} from './raiders.js';
import {glyph} from './glyph.js';
import {techniqueNames} from './techniques.js';

function order(op,label,icon,kind='',why=''){
 return '<button type="button" data-field-order="'+op+'" class="'+kind+'"'+(why?' disabled title="'+why+'"':'')+'>'+
  glyph(icon)+'<span>'+label+(why?'<small>'+why+'</small>':'')+'</span></button>';
}
const back=()=>order('cancel','취소','cancel');
export function fieldOrders(s,ui,pv,skills,targets){
 const u=s.units[ui.id],selected=ui.choice;
 if(!u||u.acted||!pv||ui.inspect||ui.aim||s.result||s.pendingLink||ui.moving)return '';
 // 미리보기와 같은 판정만 표시한다. 확정 전에는 전투 명령을 보내지 않는다.
 if(selected?.chance?.amount&&s.units[selected.target]?.enemy){
  const foe=s.units[selected.target],move=selected.action,reply=ui.projection?.counter;
  const damage=Math.min(foe.hp,selected.chance.amount[0]);
  const styles=raider(foe)?.weak&&(move==='attack'||Object.hasOwn(tactics,move));
  const modes=styles?'<div class="field-styles">'+['attack',...Object.keys(tactics)].map(k=>
   '<button data-field-order="strike:'+k+'" aria-pressed="'+(move===k)+'">'+(k==='attack'?'일반':names[k])+'</button>').join('')+'</div>':'';
  const line=s.prep?.counter===1?' · 반격 '+(reply?reply.amount:'없음'):'';
  return '<strong class="exchange-title">피해 '+damage+line+'</strong><div class="field-buttons">'+modes+
   back()+order('confirm',selected.secret?'발동':styles?'공격':'확정','confirm','commit')+'</div>';
 }
 const can=k=>pv.actions.some(a=>a.action===k);
 const skill=k=>order('act:'+k,k==='pass'&&pv.state?.operation?.carrier===u.id?'인계':names[k],k==='heal'?'heart':'skills','magic',can(k)?'':techniqueNames[k]&&u.skillRest>=s.round?'휴식 중':'대상 없음');
 let title=u.name,buttons='';
 if(selected){
  const foe=s.units[selected.target],hit=selected.chance?.amount;
  title=(foe?.name||names[selected.action])+(hit?' · '+(selected.action==='heal'?'회복 ':'피해 ')+hit[0]:'');
  buttons+=order('confirm','확정','confirm','commit')+back();
 }else if(ui.action||ui.aiming){
  title=(ui.aiming==='secret'||ui.action==='secret')?'필살기 대상':ui.aiming?'적 선택':names[ui.action]+' 대상';
  buttons=back();
 }else if(pv.win){
  title='목표 도착';buttons=order('act:return','귀환','flag','commit')+back();
 }else if(ui.skills){
  title=u.name+' · 기술';buttons=skills.map(skill).join('')+back();
 }else{
  buttons=(ui.preview?'':order('move','이동','flag'))+order('aimEnemy','공격','attack','strike',targets.length?'':'대상 없음')+
   order('skills','기술','skills','magic')+order('act:wait',ui.escort?.label||'대기',ui.escort?.win?'flag':'wait',ui.escort?.win?'commit':'guard');
  const support=['pass','heal','pull','scout'].find(can);
  if(support)buttons+=skill(support);
  if(can('swap'))buttons+=order('act:swap','교대','swap','exchange');
  if(ui.preview?can('secret'):ui.reachableSecrets?.length)buttons+=order('invoke','필살기','secret','sacred');
  buttons+=back();
 }
 const primary=!ui.skills&&!ui.action&&!ui.aiming&&!pv.win&&!selected;
 return '<strong>'+title+'</strong><div class="field-buttons'+(primary?' primary-orders':'')+'">'+buttons+'</div>';
}

const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
const clamp=(n,limit)=>Math.max(5,Math.min(n,limit-5));
// 메뉴는 보드 내부에서만 이동한다. 대상을 가릴 때는 하단 명령으로 조작한다.
export function positionOrders(box,canvas,cam,s,ui){
 const hide=()=>{box.style.visibility='hidden';box.style.left=box.style.top=''};
 if(!box.childElementCount||!s.units[ui.id])return hide();
 const w=box.offsetWidth,h=box.offsetHeight,W=canvas.clientWidth,H=canvas.clientHeight;
 const cell=p=>{const a=xy(p);return {x:cam.left+(a.x+.5)*cam.size,y:cam.top+(a.y+.5)*cam.size}};
 const state=ui.preview?.state||s,o=state.operation,origin=ui.preview?.p||pos(s.units[ui.id]);
 const {x,y}=cell(origin),gap=cam.size*.65+5;
 if(x<0||y<0||x>W||y>H||w+10>W||h+10>H)return hide();
 const anchors=[[x+gap,y-h/2],[x-gap-w,y-h/2],[x-w/2,y+gap],[x-w/2,y-gap-h],
  [x+gap,y+gap],[x-gap-w,y+gap],[x+gap,y-gap-h],[x-gap-w,y-gap-h],
  [5,y-h/2],[W-w-5,y-h/2],[x-w/2,H-h-5],[x-w/2,5],[5,H-h-5],[W-w-5,H-h-5],[5,5],[W-w-5,5]];
 const point=p=>{const c=cell(p),r=cam.size*.5;return {x:c.x-r,y:c.y-r,w:r*2,h:r*2}};
 const targets=ui.preview?ui.targets:ui.reachableEnemies;
 const protectedCells=[origin,ui.cursor,ui.beacon,state.objective?.ground,o?.site,o?.exit,
  o?.trap==='hidden'&&o.hide,...(targets||[]),...(ui.attackStops||[])];
 const protect=[...new Set(protectedCells.filter(Boolean))].map(point);
 // 캐릭터 머리와 발밑 체력계까지 보존한다. 빈자리가 없으면 하단 명령만 남긴다.
 for(const u of units(state)){
  const rect=point(pos(u)),head=cam.size*.4;
  protect.push({...rect,y:rect.y-head,h:rect.h+head});
 }
 const area=canvas.getBoundingClientRect();
 for(const el of canvas.parentElement.querySelectorAll('.lens,#dispatch:not([hidden]),#growthOpen:not([hidden])')){
  const rect=el.getBoundingClientRect();
  if(rect.width)protect.push({x:rect.left-area.left,y:rect.top-area.top,w:rect.width,h:rect.height});
 }
 // 좁은 화면에서는 모서리보다 유닛 사이의 여백에 들어가는 경우가 많다.
 const preferred=anchors.length;
 if(W<760){
  for(let top=5;top+h<=H-5;top+=12)for(let left=5;left+w<=W-5;left+=12)anchors.push([left,top]);
 }
 const moves=Object.keys(ui.stops||{}).map(point);
 let best=null,min=Infinity;
 for(const [index,[left,top]] of anchors.entries()){
  const a={x:Math.round(clamp(left,W-w)),y:Math.round(clamp(top,H-h)),w,h};
  if(protect.some(b=>overlap(a,b)))continue;
  let score=Math.hypot(a.x+w/2-x,a.y+h/2-y)+(index<preferred?0:gap);
  for(const b of moves)if(overlap(a,b))score+=W+H;
  if(score<min){best=a;min=score}
 }
 if(!best)return hide();
 box.style.left=best.x+'px';box.style.top=best.y+'px';box.style.visibility='visible';
}
