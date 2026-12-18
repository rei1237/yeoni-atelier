import {pos,xy,units} from './board.js';
import {names} from './actions.js';
import {glyph} from './glyph.js';
import {techniqueNames} from './techniques.js';
import {relative} from './pointer.js';
import {raider,tactics} from './raiders.js';

function order(op,label,icon,kind='',why=''){
 return '<button type="button" data-field-order="'+op+'" class="'+kind+'"'+(why?' disabled title="'+why+'"':'')+'>'+
  glyph(icon)+'<span>'+label+(why?'<small>'+why+'</small>':'')+'</span></button>';
}
const back=()=>order('cancel','취소','cancel');
export function fieldOrders(s,ui,pv,skills,targets){
 const u=s.units[ui.id],selected=ui.choice;
 if(!u||u.acted||!pv||ui.inspect||ui.aim||s.result||s.pendingLink||ui.moving)return '';
 const can=k=>pv.actions.some(a=>a.action===k);
 const skill=k=>order('act:'+k,names[k],k==='heal'?'heart':'skills','magic',can(k)?'':techniqueNames[k]&&u.skillRest>=s.round?'휴식 중':'대상 없음');
 let title=u.name,buttons='';
 if(selected){
  const foe=s.units[selected.target],hit=selected.chance?.amount;
  title=(foe?.name||names[selected.action])+(hit?' · '+(selected.action==='heal'?'회복 ':'피해 ')+hit[0]:'');
  if(ui.attackTarget){
   title=relative(pos(u),pv.p)+' · 피해 '+hit[0];
   if(raider(foe))buttons='<div class="field-styles">'+['attack','aim','smash'].map(k=>
    '<button type="button" data-field-order="strike:'+k+'" aria-pressed="'+(selected.action===k)+'">'+(k==='attack'?'일반':tactics[k])+'</button>').join('')+'</div>';
  }
  buttons+=order('confirm','확정','confirm','commit')+back();
 }else if(ui.action||ui.aiming){
  title=ui.aiming?'적 선택':names[ui.action]+' 대상';
  buttons=back();
 }else if(pv.win){
  title='목표 도착';buttons=order('act:return','귀환','flag','commit')+back();
 }else if(ui.skills){
  title=u.name+' · 기술';buttons=skills.map(skill).join('')+back();
 }else{
  buttons=order('move','이동','flag')+order('aimEnemy','공격','attack','strike',targets.length?'':'대상 없음')+
   order('skills','기술','skills','magic')+order('act:wait','대기','wait','guard');
  const support=['heal','pull','pass','scout'].find(can);
  if(support)buttons+=skill(support);
  buttons+=back();
 }
 const primary=!ui.skills&&!ui.action&&!ui.aiming&&!pv.win&&!selected;
 return '<strong>'+title+'</strong><div class="field-buttons'+(primary?' primary-orders':'')+'">'+buttons+'</div>';
}

const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
const clamp=(n,limit)=>Math.max(5,Math.min(n,limit-5));
// 메뉴는 보드 내부에서만 이동한다. 대상을 가릴 때는 하단 명령으로 조작한다.
export function positionOrders(box,canvas,cam,s,ui){
 if(!box.childElementCount)return;
 const w=box.offsetWidth,h=box.offsetHeight,W=canvas.clientWidth,H=canvas.clientHeight;
 const cell=p=>{const a=xy(p);return {x:cam.left+(a.x+.5)*cam.size,y:cam.top+(a.y+.5)*cam.size}};
 const {x,y}=cell(ui.preview?.p||pos(s.units[ui.id])),gap=cam.size*.65+5;
 const anchors=[[x+gap,y-h/2],[x-gap-w,y-h/2],[x-w/2,y+gap],[x-w/2,y-gap-h],
  [x+gap,y+gap],[x-gap-w,y+gap],[x+gap,y-gap-h],[x-gap-w,y-gap-h],
  [5,y-h/2],[W-w-5,y-h/2],[x-w/2,H-h-5],[5,H-h-5],[W-w-5,H-h-5],[5,5],[W-w-5,5]];
 const point=p=>{const c=cell(p),r=cam.size*.47;return {x:c.x-r,y:c.y-r,w:r*2,h:r*2}};
 const protect=[...new Set([ui.preview?.p||pos(s.units[ui.id]),...(ui.preview?ui.targets:ui.reachableEnemies),...(ui.attackStops||[])])].map(point);
 const area=canvas.getBoundingClientRect();
 for(const el of canvas.parentElement.querySelectorAll('.lens,#dispatch:not([hidden])')){
  const rect=el.getBoundingClientRect();
  if(rect.width)protect.push({x:rect.left-area.left,y:rect.top-area.top,w:rect.width,h:rect.height});
 }
 const people=units(ui.preview?.state||s).map(v=>point(pos(v)));
 const choices=anchors.map(([x,y])=>({x:clamp(x,W-w),y:clamp(y,H-h),w,h}))
  .filter(a=>!protect.some(b=>overlap(a,b)));
 const covered=a=>people.filter(b=>overlap(a,b)).length;
 const best=choices.sort((a,b)=>covered(a)-covered(b))[0];
 box.style.visibility=!best||x<0||y<0||x>W||y>H||w+10>W||h+10>H?'hidden':'visible';
 if(best){box.style.left=Math.round(best.x)+'px';box.style.top=Math.round(best.y)+'px'}
}
