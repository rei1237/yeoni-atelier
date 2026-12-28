import {trailDef,trailContains,TRAIL_WARNING_MS,TRAIL_ACTIVE_MS} from '../game/hunt-trails.js';
const escapeHint={lane:'옆으로 피하세요',cross:'대각선으로 피하세요',ring:'고리를 벗어나세요',islands:'물기둥을 피하세요'};

// 다른 적의 공격과 구분하도록 발판 이름과 실제 충돌 영역만 안내한다.
export function trailWarning(h,p){
 const z=h.trail?.hazard;
 if(!z||z.hit)return null;
 const ms=z.at+TRAIL_WARNING_MS-h.elapsedMs;
 if(ms<=-TRAIL_ACTIVE_MS)return null;
 const danger=trailContains(z,p.x,p.y);
 const clock=ms>0?(Math.ceil(ms/100)/10).toFixed(1)+'초':'발동 중';
 const text=danger?escapeHint[z.kind]:'위험 구역 밖';
 return {danger,ms,label:clock+'　'+text};
}
export function drawTrail(ctx,h){const z=h.trail?.hazard;if(!z)return;const active=h.elapsedMs>=z.at+TRAIL_WARNING_MS;ctx.save();ctx.translate(z.x,z.y);ctx.strokeStyle=trailDef(h.depth).color;ctx.fillStyle=active?'rgba(220,111,160,.36)':'rgba(235,218,171,.10)';ctx.lineWidth=active?4:2;ctx.setLineDash(active?[]:[7,6]);
 const rect=(x,y,w,h)=>{ctx.fillRect(x,y,w,h);ctx.strokeRect(x,y,w,h);};
 if(z.kind==='lane')rect(-34,-260,68,520);
 if(z.kind==='cross'){rect(-27,-220,54,440);rect(-220,-27,440,54);}
 if(z.kind==='ring'){ctx.beginPath();ctx.arc(0,0,125,0,Math.PI*2);ctx.arc(0,0,75,0,Math.PI*2,true);ctx.fill();ctx.stroke();}
 if(z.kind==='islands')for(let i=0;i<3;i++){const a=i*Math.PI*2/3;ctx.beginPath();ctx.arc(Math.cos(a)*85,Math.sin(a)*85,48,0,Math.PI*2);ctx.fill();ctx.stroke();}
 ctx.restore();}
