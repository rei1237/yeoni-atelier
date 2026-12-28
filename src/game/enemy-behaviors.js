import {rememberContact,rememberFall} from './hunt-falls.js';
import {ENEMIES} from '../data/hunt-kit.js';
import {TEMP} from '../config/balance.temp.js';
import {emit} from './state.js';
const H=TEMP.HUNT;
// 예고선과 공격 준비 동작이 같은 시각에 끝난다.
export function warnDuration(role,tier=0,storyBrute=false){
 if(role==='dash')return 750;
 if(role==='bomber')return Math.max(650,1100-tier*70);
 // 본편 변이 청토끼의 강타는 원 중심에서도 기본 이동 속도로 빠져나갈 시간을 준다.
 if(role==='slam')return storyBrute?1100:Math.max(650,950-tier*45);
 return Math.max(620,850-tier*35);
}
export const dashDuration=(tier=0)=>420+tier*35;
export const dashSpeed=(tier=0)=>245+tier*24;
export const HUNTER_RADIUS=14;
export const ENEMY_SHOT_MS=3000;
// 발사와 사전 경고에 같은 탄 수·각도·속도를 쓴다. 발사 때의 48발 상한은 그대로 둔다.
export function traceVolley(e,def,visit){
 const n=def.role==='fan'?3:Math.min(4,1+Math.floor((e.patternTier||0)/2));
 for(let k=0;k<n;k++){
  const a=Math.atan2(e.aimY,e.aimX)+(k-(n-1)/2)*.25;
  visit(Math.cos(a)*155,Math.sin(a)*155);
 }
}
// 받는 피해 = 기본 × 단계·달 배율 × (1 − 수호부 피해 감소 w.guard). 보호막 소모품(shieldUntil)은 무적
export function damageHunter(state,w,base,t){const h=state.hunt,p=w.player;if(t<p.hurtUntil||t<(h.shieldUntil||0))return false;if(h.hunterId==='yeoni_pig'&&h.kfp?.passives?.pollen&&t>=(h.kfp.pollenAt||0)){h.kfp.pollenAt=t+(12-1.5*(h.kfp.passives.pollen-1))*1000;p.guardAt=t;for(let i=0;i<w.enemies.count;i++){const e=w.enemies.items[i],dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy)||1;if(d<140&&!ENEMIES[e.type].boss){e.kx+=dx/d*180;e.ky+=dy/d*180;}}return false;}h.hp=Math.max(0,h.hp-Math.max(1,Math.round(Math.max(0,base*h.scale.dmg-(w.kfpArmor||0))*(1-Math.min(.8,(w.guard||0)+(w.kfpGuard||0))))));p.hurtUntil=t+H.HURT_IFRAME_MS;p.action='hurt';p.actionUntil=t+240;w.shakeUntil=t+160;if(w.guard)p.guardAt=t;emit('huntHurt',{hp:h.hp});return true;}
export function addBattleFx(w,fx){if(w.fx.length>=40)w.fx.shift();w.fx.push(fx);}
function shoot(w,e,t,def){
 traceVolley(e,def,(vx,vy)=>{
  if(w.hostile.length<48)w.hostile.push({x:e.x,y:e.y,vx,vy,r:6,dmg:def.dmg*(.7+(e.patternTier||0)*.08),until:t+ENEMY_SHOT_MS});
 });
 emit('huntEnemyAttack',{kind:'shot'});
}
// 보스는 src/game/hunt-boss.js 가 움직인다(여기서는 건너뛴다)
export function stepEnemyBehaviors(state,w,t,dt){
 const p=w.player,sec=dt/1000,decay=Math.exp(-8*sec),grid=new Map(),cell=60;
 for(let i=0;i<w.enemies.count;i++){const e=w.enemies.items[i],key=`${Math.floor(e.x/cell)},${Math.floor(e.y/cell)}`;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(e);}
 for(let i=w.enemies.count-1;i>=0;i--){const e=w.enemies.items[i],def=ENEMIES[e.type],dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;let mx=dx/d,my=dy/d,sp=e.speed,planted=false;
  if(def.boss)continue;
  if(t<(e.kfpStunUntil||0)){e.motionX=0;e.motionY=0;continue;}if(t<(e.kfpSlowUntil||0))sp*=1-e.kfpSlow;
  if(e.life>0){e.life-=dt;e.x+=e.vx*sec;e.y+=e.vy*sec;if(e.life<=0){w.enemies.release(i);continue;}}
  else {
   const tier=e.patternTier||0;
   if(def.role==='bomber'){
    const radius=92+tier*8;
    if(e.rolePhase==='approach'&&d<110+tier*12){e.rolePhase='fuse';e.roleUntil=t+warnDuration(def.role,tier);e.warningR=radius;}
    if(e.rolePhase==='fuse'){planted=true;if(t>=e.roleUntil){addBattleFx(w,{kind:'burst',x:e.x,y:e.y,r:radius,at:t,until:t+380});if(d<radius+HUNTER_RADIUS)damageHunter(state,w,def.dmg*(1+tier*.1),t);emit('huntEnemyAttack',{kind:'burst'});rememberFall(w,e,t);w.enemies.release(i);continue;}}
   }else if(def.role==='dash'){
    if(e.rolePhase==='approach'&&d<230+tier*18&&t>=e.nextAttack){e.rolePhase='warning';e.roleUntil=t+warnDuration(def.role,tier);e.aimX=mx;e.aimY=my;}
    if(e.rolePhase==='warning'){planted=true;if(t>=e.roleUntil){e.rolePhase='dash';e.roleUntil=t+dashDuration(tier);}}
    else if(e.rolePhase==='dash'){mx=e.aimX;my=e.aimY;sp=dashSpeed(tier);if(t>=e.roleUntil){e.rolePhase='approach';e.nextAttack=t+Math.max(1000,2400-tier*170);}}
   }else if(['ranged','fan'].includes(def.role)){
    if(d<150){mx=-mx;my=-my;}else if(d<280){mx*=.15;my*=.15;}
    if(e.rolePhase==='warning'){planted=true;if(t>=e.roleUntil){shoot(w,e,t,def);e.rolePhase='approach';e.nextAttack=t+3600;}}
    else if(d<350+tier*20&&t>=e.nextAttack){e.rolePhase='warning';e.roleUntil=t+warnDuration(def.role,tier);e.aimX=dx/d;e.aimY=dy/d;}
   }else if(def.role==='slam'){
    const radius=95+tier*7;
    if(e.rolePhase==='approach'&&d<100+tier*10&&t>=e.nextAttack){e.rolePhase='warning';e.roleUntil=t+warnDuration(def.role,tier,e.storyBrute);e.warningR=radius;}
    if(e.rolePhase==='warning'){planted=true;if(t>=e.roleUntil){if(d<radius+HUNTER_RADIUS)damageHunter(state,w,def.dmg*(e.storyBrute?1.7:1.5+tier*.12),t);addBattleFx(w,{kind:'burst',x:e.x,y:e.y,r:radius,at:t,until:t+300});e.rolePhase='approach';e.nextAttack=t+Math.max(1000,2300-tier*150);}}
   }
   if(def.zigzag&&!planted){const z=Math.sin(t/520+e.phase)*.48,nx=mx-my*z,ny=my+mx*z,n=Math.hypot(nx,ny)||1;mx=nx/n;my=ny/n;}
   const blend=1-Math.exp(-12*sec);e.motionX+=(mx*sp-e.motionX)*blend;e.motionY+=(my*sp-e.motionY)*blend;
   if(!planted){e.x+=e.motionX*sec;e.y+=e.motionY*sec;}
  }
  if(!planted){e.x+=e.kx*sec;e.y+=e.ky*sec;}e.kx*=decay;e.ky*=decay;
  e.facing=Math.abs(mx)>Math.abs(my)?(mx>0?'right':'left'):(my>0?'down':'up');
  if(Math.abs(mx)>.1)e.faceX=mx>0?1:-1; // 옆모습 그림의 좌우 시선: 세로로 비스듬히 갈 때도 가는 쪽을 본다
  if(def.role!=='bomber'&&d<def.r+HUNTER_RADIUS&&damageHunter(state,w,def.dmg,t))rememberContact(e,t);
  if(!planted&&((e.uid+Math.floor(t/34))%2===0)){const gx=Math.floor(e.x/cell),gy=Math.floor(e.y/cell);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const o of grid.get(`${gx+a},${gy+b}`)||[]){if(o===e)continue;const ox=e.x-o.x,oy=e.y-o.y,rr=(def.r+ENEMIES[o.type].r)*.8,dd=Math.hypot(ox,oy);if(dd>0&&dd<rr){const push=(rr-dd)*.2;e.x+=ox/dd*push;e.y+=oy/dd*push;}}}
 }
 for(let i=w.hostile.length-1;i>=0;i--){const s=w.hostile[i];s.x+=s.vx*sec;s.y+=s.vy*sec;const hit=Math.hypot(s.x-p.x,s.y-p.y)<s.r+HUNTER_RADIUS;if(hit)damageHunter(state,w,s.dmg,t);if(hit||t>=s.until)w.hostile.splice(i,1);}
 for(let i=w.fx.length-1;i>=0;i--)if(t>=w.fx[i].until)w.fx.splice(i,1);
}
