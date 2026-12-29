import {mobileAssetTier} from './assets.js';
import {cellSize,moonIndex,stride,columns} from './moon-layout.js';
import {BOSS_TASKS,warnMs} from '../game/hunt-boss.js';
import {TEMP} from '../config/balance.temp.js';
import {warnDuration,dashDuration} from '../game/enemy-behaviors.js';
import {contactTime} from '../game/hunt-falls.js';

// 같은 종이 여럿이어도 한 장만 읽고 사냥이 끝나면 참조를 놓는다.
const images=new Map();
let frame=0,sweep=0,small;
export function releaseMoon(){
 images.clear();small=undefined;sweep=0;
}
export function beginMoon(t){
 frame=t;
 if(t<sweep)return;
 sweep=t+2000;
 for(const [id,a] of images)if(t-a.last>5000)images.delete(id);
}
function atlas(id){
 let a=images.get(id);
 if(!a){
  small??=mobileAssetTier();
  const img=new Image();
  img.decoding='async';
  a={img,cols:columns(id),w:cellSize(id,small),ok:false};
  images.set(id,a);
  img.src=new URL('../../art/moon-motion/'+(small?'small/':'')+id+'.webp',import.meta.url).href;
  a.ready=img.decode().then(()=>a.ok=img.naturalWidth===a.cols*a.w&&img.naturalHeight===stride(id)*4*a.w/a.cols,()=>false);
 }
 a.last=frame;
 return a;
}
export const warmMoon=id=>atlas(id).ready;
export function paintMoon(c,id,dir,action,phase,x,y,size){
 const a=atlas(id);
 if(!a.ok)return false;
 const i=moonIndex(id,dir,action,phase),w=a.w,d=size*200/128;
 c.fillStyle='rgba(16,9,36,.33)';
 c.beginPath();c.ellipse(x,y,size*.35,size*.081,0,0,Math.PI*2);c.fill();
 // 발이 뜨는 구간에만 그림과 그림자 간격을 둔다. 판정 좌표는 그대로 유지한다.
 const p=Math.min(1,Math.max(0,phase));
 let lift=0,reach=0;
 if(action==='walk'){
  lift=id==='shade_bat'?.085+.045*Math.sin(p*Math.PI*2):.034*Math.sin(p*Math.PI*2)**2;
 }else if(action==='attack'){
  const impact=id==='neo_cat'?.25:.5;
  const arc=Math.sin(Math.PI*(p<impact?p/impact*.5:.5+.5*(p-impact)/(1-impact)));
  reach=.055*arc;
  if(id==='rabbit_scout'||id==='blue_rabbit')lift=.12*Math.max(0,Math.sin((p-.26)*Math.PI/.42));
 }else if(action==='hit'||action==='fall'){
  const recoil=Math.sin(Math.PI*Math.min(1,p/(action==='fall'?.4:1)));
  reach=-.07*recoil;lift=.047*recoil;
 }
 const dx=dir==='left'?-reach:dir==='right'?reach:0;
 const dy=dir==='up'?-reach:dir==='down'?reach:0;
 c.drawImage(a.img,i%a.cols*w,Math.floor(i/a.cols)*w,w,w,x-d/2+size*dx,y-d*.83+size*(dy-lift),d,d);
 return true;
}

// 정산과 판정은 이미 끝났으므로 화면의 마지막 동작에만 별도 시계를 쓴다.
const endings=new WeakMap();
export function endPose(h,t){
 const down=h.status==='down'&&h.hunterId==='neo';
 if(!down&&!(h.bossDown&&h.stageChoice)){endings.delete(h);return null}
 let pose=endings.get(h);
 if(!pose||pose.down!==down||pose.depth!==h.depth){
  pose={at:t,down,depth:h.depth};endings.set(h,pose);
 }
 return {down,elapsed:Math.max(0,t-pose.at)};
}
export function catPose(p,t,end,reduced,speed,walkPhase){
 const swing=p.swing&&t<p.swing.until?p.swing:null;
 const cast=!swing&&p.cast&&t<p.cast.until?p.cast:null;
 const dir=swing?p.attackFacing:cast?cast.facing:p.facing;
 if(end?.down)return [dir,'fall',reduced?1:end.elapsed/525];
 if(reduced)return [dir,'idle',0];
 const hurt=t-p.hurtUntil+TEMP.HUNT.HURT_IFRAME_MS;
 // 참격 판정 전후의 짧은 순간만 공격을 유지한다.
 if(p.hurtUntil>t&&hurt>=0&&hurt<208&&(!swing||Math.abs(t-swing.hitAt)>44))
  return [dir,'hit',hurt/208];
 if(swing)return [dir,'attack',(t-swing.at)/(swing.until-swing.at)];
 if(cast)return [dir,'special',(t-cast.at)/(cast.until-cast.at)];
 if(p.moving){
  const cycle=480/Math.max(1,Math.min(1.36,speed));
  return [dir,'walk',walkPhase??t%cycle/cycle];
 }
 return [dir,'idle',t%2400/2400];
}
const bearing=(x,y)=>Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up');
export function enemyPose(e,def,t,depth,reduced,player){
 const face=e.facing||'down';
 if(reduced||e.kfpStunUntil>t)return [face,'idle',0];
 const boss=def.boss,warn=boss?e.taskPhase==='warn':e.rolePhase==='warning'||e.rolePhase==='fuse';
 const tier=e.patternTier||0,age=t-e.roleUntil;
 const dash=def.role==='dash',acting=boss?e.taskPhase==='act':e.rolePhase==='dash';
 const rebound=!boss&&e.rolePhase==='approach'&&e.roleUntil>0&&age>=0&&age<210;
 const aimed=boss||dash||def.role==='fan'||def.role==='ranged';
 const dir=aimed&&(warn||acting||rebound)&&(!boss||e.task!=='stalk')?bearing(e.aimX,e.aimY):face;
 const since=t-e.hitAt;
 const impact=acting&&(boss?BOSS_TASKS[e.task].act-(e.taskUntil-t):dashDuration(tier)+age)<100;
 if(e.hitAt>0&&since>=0&&since<200&&!impact&&!(rebound&&age<85))
  return [dir,'hit',since/200];
 if(warn){
  const duration=boss?warnMs(def,e.phaseNo,e.task,!!e.leg2,depth):
   warnDuration(def.role,tier,e.storyBrute);
  return [dir,'attack',.5*(1-((boss?e.taskUntil:e.roleUntil)-t)/duration)];
 }
 if(acting){
  if(!boss)return [dir,'attack',.5+.25*(1+age/dashDuration(tier))];
  return [dir,'attack',1-.5*(e.taskUntil-t)/BOSS_TASKS[e.task].act];
 }
 if(rebound)return [dir,'attack',dash?.75+.25*age/210:.5+.5*age/210];
 const contact=t-contactTime(e);
 if(contact>=0&&contact<200)return [face,'attack',.5+.5*contact/200];
 // 접촉으로 공격하는 두 종도 닿기 직전 발을 딛고 팔을 당긴다.
 if(!boss&&!def.role&&player){
  const gap=Math.hypot(e.x-player.x,e.y-player.y)-def.r-14;
  const reach=e.speed*.23;
  if(gap>0&&gap<reach)return [face,'attack',.5*(1-gap/reach)];
 }
 const cycle=Math.max(360,810-def.speed*4);
 return [face,'walk',(t+e.uid*73)%cycle/cycle];
}
