// 명령이 확정한 결과를 읽어 연출한다. 게임의 난수와 분리한 고정 궤적이다.
const palettes={
 yeoni:['#ff7fa8','#681830','#270f29'],
 neo:['#94baff','#36378d','#10142c'],
 luna:['#ffd675','#854321','#301330'],
 yun:['#73efd4','#135857','#0c243a']
};
const tau=Math.PI*2;
export const secretInk=job=>palettes[job][0];
const clamp=t=>Math.max(0,Math.min(1,t));
export function secretSummary(art,defenderHp){
 const total=rows=>rows.reduce((sum,r)=>sum+r.amount,0);
 const parts=[art.hits.length>1?'적 '+art.hits.length+'명 · 총 피해 '+total(art.hits):'피해 '+total(art.hits)];
 if(art.heals.length)parts.push('동료 회복 +'+total(art.heals));
 if(art.shields.length)parts.push('아군 '+art.shields.length+'명 보호막');
 if(art.job==='neo'&&defenderHp>art.hits[0].amount)parts.push('이동 봉쇄');
 return parts.join('　·　');
}

function circle(c,r){
 c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
}
function jewel(c,length,color,width=length*.24){
 c.fillStyle=color;c.beginPath();
 c.moveTo(0,length);c.lineTo(-width,0);c.lineTo(0,-length);c.lineTo(width,0);
 c.closePath();c.fill();
}
// 꽃잎, 초승달, 별빛, 방패를 새긴 직군별 문장
function flourish(c,job,ink){
 c.beginPath();
 if(job==='yeoni'){
  c.moveTo(0,-.34);
  c.bezierCurveTo(-.28,-.51,-.12,-.77,0,-.86);
  c.bezierCurveTo(.12,-.77,.28,-.51,0,-.34);
 }else if(job==='neo'){
  c.moveTo(-.34,-.24);
  c.quadraticCurveTo(-.32,-.65,.38,-.85);
  c.quadraticCurveTo(-.18,-.56,-.34,-.24);
 }else if(job==='luna'){
  c.moveTo(0,-.3);c.lineTo(-.08,-.6);c.lineTo(0,-.87);c.lineTo(.08,-.6);
 }else{
  c.moveTo(0,-.38);c.lineTo(-.23,-.69);c.lineTo(0,-.85);c.lineTo(.23,-.69);
 }
 c.closePath();c.fillStyle=ink+'42';c.fill();c.stroke();
}
function seal(c,job,t,ink){
 c.save();
 c.rotate(t*.48);
 c.strokeStyle='#ffe6a8aa';c.lineWidth=.005;
 circle(c,1);circle(c,.96);circle(c,.6);circle(c,.31);
 const count=job==='yun'?6:job==='neo'?5:job==='luna'?8:10;
 for(let i=0;i<count;i++){
  c.rotate(tau/count);
  c.strokeStyle=ink+'e6';c.lineWidth=.008;
  flourish(c,job,ink);
  c.save();c.translate(0,-.98);jewel(c,.102,'#ffe6a8');c.restore();
 }
 c.setLineDash([.012,.058]);c.lineWidth=.033;c.strokeStyle='#ffecbb90';
 circle(c,.906);
 c.restore();
}
function shower(c,job,t,ink){
 for(let i=0;i<30;i++){
  const a=i*2.4;
  const p=(i*.63+t*.87)%1;
  const r=.53+p*(.8+i%4*.22);
  c.save();
  c.translate(r*Math.cos(a),r*Math.sin(a)+p*p*.23);
  c.rotate(i*.23+p*4);c.globalAlpha*=Math.sin(p*Math.PI);
  const color=i%3?ink:'#ffefb1';
  if(job==='yeoni'&&i%3){
   c.fillStyle=color;c.beginPath();c.ellipse(0,0,.052,.023,0,0,tau);c.fill();
  }else{
   jewel(c,.057,color);
   if(i%2){c.rotate(Math.PI/2);jewel(c,.035,color)}
  }
  c.restore();
 }
}

// 1단계 · 실제 초상과 문장. 카메라 고정이면 이동 없이 정지 구도를 유지한다.
export function revealSecret(flash,u,art,portrait,quiet){
 const [ink,shade,deep]=palettes[art.job];
 flash.dataset.scene='secret';
 flash.innerHTML='<div class="secret-stage" style="--bloom:'+ink+';--shade:'+shade+';--deep:'+deep+'">'+
  '<canvas aria-hidden="true"></canvas><div class="secret-portrait">'+portrait(u)+'</div>'+
  '<div class="secret-verse"><div class="secret-author">'+u.name+'　·　필살기</div>'+
  '<strong class="'+(art.name.length>5?'long-title':'')+'">'+art.name+'</strong>'+
  '<p>'+art.line+'</p><div class="secret-cost">HP　'+u.hp+' → '+(u.hp-art.cost)+'　<span>−'+art.cost+'</span></div></div></div>';
 const canvas=flash.querySelector('canvas'),c=canvas.getContext('2d');
 return {
  frame(t){
   const w=canvas.clientWidth,h=canvas.clientHeight;
   if(!c||!w||!h)return null;
   const dpr=Math.min(2,devicePixelRatio,Math.sqrt(2200000/(w*h)));
   const cw=Math.round(w*dpr),ch=Math.round(h*dpr);
   if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
   else if(quiet&&t>0)return null;
   const p=quiet?.42:t,vertical=w<=h;
   const r=vertical?Math.min(.44*w,.245*h):Math.min(.226*w,.435*h);
   c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
   c.translate(w*(vertical?.5:.28),h*(vertical?.304:.5));c.scale(r,r);
   const glow=c.createRadialGradient(0,0,0,0,0,1.48);
   glow.addColorStop(0,'#fff8db');glow.addColorStop(.5,ink+'9f');glow.addColorStop(1,ink+'00');
   c.fillStyle=glow;c.fillRect(-1.5,-1.5,3,3);
   seal(c,art.job,p,ink);shower(c,art.job,p,ink);
   return null;
  },
  close(){canvas.width=canvas.height=0;flash.replaceChildren();delete flash.dataset.scene}
 };
}

// 2단계 · 시전자가 그린 문장을 표적 쪽으로 흘려보낸 뒤 한 번만 터뜨린다.
export function secretImpact(c,job,t,impact,size,x,y,origin){
 const ink=secretInk(job);
 const p=impact?1:clamp((t-.12)/.88);
 const amount=p*p*(3-2*p);
 const glow=impact?(1-t)**2:amount;
 const r=size*(impact?.51+.51*Math.sqrt(t):.014+.5*amount);
 c.save();c.translate(origin+(x-origin)*amount,y-size*.15*Math.sin(Math.PI*amount));
 c.scale(r,r);
 c.globalAlpha*=glow;
 const halo=c.createRadialGradient(0,0,0,0,0,1.36);
 halo.addColorStop(0,'#ffe8c4');halo.addColorStop(.45,ink+'b5');halo.addColorStop(1,ink+'00');
 c.fillStyle=halo;c.fillRect(-1.4,-1.4,2.8,2.8);
 seal(c,job,p+(impact?t:0),ink);
 if(impact)shower(c,job,t,ink);
 c.restore();
}
