// 시각적 크기만 보정한다. 실제 충돌·공격 반경과 전투 수치는 읽기 전용이다.
export function enemyVisualSize(def,scale){
 if(def.boss||def.size>=48)return def.size;
 return Math.min(def.size*1.8,Math.max(def.size*1.5,40/(Math.max(.5,scale)*.75)));
}
export function sajuPhase(swing,now,still=false){
 if(!swing||now<swing.at||now>=swing.until)return null;
 const windup=now<swing.hitAt,q=windup?(now-swing.at)/Math.max(1,swing.hitAt-swing.at):(now-swing.hitAt)/Math.max(1,swing.until-swing.hitAt);
 return {windup,progress:q,alpha:windup?.15+.25*q:Math.pow(1-q,.7),sweep:still?.5:windup?0:Math.min(1,q*2.4),particles:still?0:10};
}
export function drawSaju(ctx,a,now,still=false){
 const p=sajuPhase(a,now,still);if(!p)return;
 const tiger=a.skill==='초승달 일섬',gold=tiger?'#b8d7ff':a.evo?'#dccafa':'#f3cf85',rim=tiger?'#f4f9ff':'#fff4dc';ctx.save();ctx.translate(a.x,a.y);ctx.rotate(a.angle);
 ctx.globalAlpha=p.alpha;ctx.lineCap='round';
 if(p.windup){ctx.strokeStyle=gold;ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(0,0,a.radius*.88,-a.halfArc,a.halfArc);ctx.stroke();ctx.restore();return;}
 const glow=ctx.createRadialGradient(0,0,a.radius*.35,0,0,a.radius);glow.addColorStop(0,'#f4da9b00');glow.addColorStop(.7,tiger?'#7eaeef38':a.evo?'#c7b0e526':'#e4b76e26');glow.addColorStop(1,'#fff1d54d');
 ctx.fillStyle=glow;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,a.radius,-a.halfArc,a.halfArc);ctx.closePath();ctx.fill();
 const tip=-a.halfArc+2*a.halfArc*p.sweep,tail=Math.max(-a.halfArc,tip-a.halfArc*.9);
 for(const [radius,width,color,alpha] of [[.90,15,gold,.12],[.94,7,gold,.25],[.96,3,gold,.65],[1,1.7,rim,.95]]){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.globalAlpha=p.alpha*alpha;ctx.beginPath();ctx.arc(0,0,a.radius*radius,tail,tip+.04);ctx.stroke();}
 if(tiger){ctx.globalAlpha=p.alpha*.7;ctx.strokeStyle='#f4f9ff';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(0,0,a.radius*.82,Math.max(-a.halfArc,tail+.12),tip);ctx.stroke();ctx.globalAlpha=p.alpha*.35;ctx.strokeStyle='#8abfff';ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,a.radius*.73,Math.max(-a.halfArc,tail+.2),tip);ctx.stroke();}
 for(let k=0;k<p.particles;k++){const v=k/p.particles,angle=-a.halfArc+v*a.halfArc*2,r=a.radius*(.64+.27*((k*7%11)/11)),drift=p.progress*(6+k%3);ctx.globalAlpha=p.alpha*(.2+.5*(1-v));ctx.fillStyle=k%2?rim:gold;const x=Math.cos(angle)*(r+drift),y=Math.sin(angle)*(r+drift);ctx.beginPath();ctx.ellipse(x,y,k%3===0?2.2:1,1,angle,0,Math.PI*2);ctx.fill();}
 ctx.restore();
}

// 경고 도형은 실제 판정 범위를 유지하고 진행 방향과 발동 순간을 덧그린다.
export function zoneProgress(z,now){return Math.max(0,Math.min(1,(now-(z.warnAt??z.at-1400))/Math.max(1,z.at-(z.warnAt??z.at-1400))));}
export function drawZoneDetails(ctx,z,now,still=false){
 const warn=now<z.at,q=zoneProgress(z,now);ctx.save();ctx.lineCap='round';
 if(z.kind==='circle'||z.kind==='ring'){
  if(warn){ctx.strokeStyle='#fff0d2';ctx.lineWidth=3;ctx.beginPath();ctx.arc(z.x,z.y,z.r,-Math.PI/2,-Math.PI/2+q*Math.PI*2);ctx.stroke();
   if(z.kind==='circle'){ctx.strokeStyle='rgba(255,230,207,.8)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(z.x-9,z.y);ctx.lineTo(z.x+9,z.y);ctx.moveTo(z.x,z.y-9);ctx.lineTo(z.x,z.y+9);ctx.stroke();}
  }else if(!z.puddle){ctx.strokeStyle='rgba(255,242,218,.85)';ctx.lineWidth=3;const r=z.kind==='ring'?(z.r+z.r0)/2:z.r*.82;for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.beginPath();ctx.moveTo(z.x+Math.cos(a)*r*.7,z.y+Math.sin(a)*r*.7);ctx.lineTo(z.x+Math.cos(a)*r,z.y+Math.sin(a)*r);ctx.stroke();}}
 }else if(z.kind==='line'){
  const len=Math.hypot(z.x2-z.x,z.y2-z.y);ctx.translate(z.x,z.y);ctx.rotate(Math.atan2(z.y2-z.y,z.x2-z.x));
  ctx.strokeStyle=warn?'rgba(255,227,204,.75)':'#fff0d9';ctx.lineWidth=warn?2:4;
  if(warn&&['charge','charge2'].includes(z.task)){for(let x=30;x<len-10;x+=48){ctx.beginPath();ctx.moveTo(x-9,-10);ctx.lineTo(x,0);ctx.lineTo(x-9,10);ctx.stroke();}}
  else if(!warn){ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(len,0);ctx.stroke();}
 }
 ctx.restore();
}
// 명중 순간의 중심 섬광과 짧은 파편으로 공격의 접점을 드러낸다.
export function drawImpact(ctx,b,now,still=false){
 const q=Math.max(0,Math.min(1,(now-b.at)/Math.max(1,b.until-b.at))),enemy=b.kind==='burst',r=b.r;
 ctx.save();ctx.translate(b.x,b.y);ctx.globalAlpha=1-q;ctx.strokeStyle=enemy?'#ff9c83':'#fff2bd';ctx.fillStyle=enemy?'#ffd7bc':'#fff9e6';
 ctx.lineWidth=enemy?4:3;ctx.beginPath();ctx.arc(0,0,r*(.3+.7*q),0,Math.PI*2);ctx.stroke();
 if(q<.4){ctx.globalAlpha=(1-q/.4)*.85;ctx.beginPath();ctx.arc(0,0,r*.32,0,Math.PI*2);ctx.fill();}
 if(!still){ctx.globalAlpha=1-q;ctx.lineWidth=enemy?3:2;for(let k=0;k<8;k++){const a=k*Math.PI/4+(enemy?.15:0),d=r*(.35+q*.65);ctx.beginPath();ctx.moveTo(Math.cos(a)*d*.55,Math.sin(a)*d*.55);ctx.lineTo(Math.cos(a)*d,Math.sin(a)*d);ctx.stroke();}}
 ctx.restore();
}

// 영냥이 주변에서 퍼지는 월광 고리: 타로 낙하와 다른 범위 공격 판독을 준다.
export function drawMoonWave(ctx,w,now,still=false){
 const warning=Math.max(0,Math.min(1,(now-w.start)/Math.max(1,w.at-w.start))),hit=Math.max(0,Math.min(1,(now-w.at)/Math.max(1,w.until-w.at)));
 const radius=now<w.at?w.r*(.18+.12*warning):w.r*(.88+.12*hit),alpha=now<w.at?.32+.22*warning:(1-hit)*.9;
 ctx.save();ctx.translate(w.x,w.y);ctx.globalAlpha=alpha;ctx.lineCap='round';
 const glow=ctx.createRadialGradient(0,0,4,0,0,radius);glow.addColorStop(0,'rgba(232,218,255,.24)');glow.addColorStop(.66,'rgba(182,164,240,.12)');glow.addColorStop(1,'rgba(226,195,255,0)');ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fill();
 for(const [scale,color,width,dash] of [[1,'#fff4d2',3,[]],[.82,'#e1d2ff',1.5,[7,8]]]){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.beginPath();ctx.arc(0,0,radius*scale,0,Math.PI*2);ctx.stroke();}
 ctx.setLineDash([]);ctx.strokeStyle='#f7deff';ctx.lineWidth=1.4;
 for(let k=0;k<12;k++){const a=k*Math.PI/6+(still?0:now/1300),inner=radius*(.68+(k%2)*.08);ctx.beginPath();ctx.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);ctx.quadraticCurveTo(Math.cos(a+.12)*radius*.83,Math.sin(a+.12)*radius*.83,Math.cos(a)*radius,Math.sin(a)*radius);ctx.stroke();ctx.save();ctx.translate(Math.cos(a)*radius*.9,Math.sin(a)*radius*.9);ctx.rotate(a);ctx.fillStyle=k%2?'#ffe5a4':'#f3d8ff';ctx.beginPath();ctx.ellipse(0,0,4,8,0,0,Math.PI*2);ctx.fill();ctx.restore();}
 ctx.restore();
}
