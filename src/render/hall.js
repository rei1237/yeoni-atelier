// 실제 설비가 놓이는 윗벽의 하부장. 판자와 황동 손잡이는 같은 원근에서 그린다.
export function counterRun(ctx,v,end){
 const X=v.pitch||v.tile,T=v.tile,x=v.ox,y=v.oy,w=X*end,h=T*1.54;
 ctx.save();ctx.translate(x,y);
 const wood=ctx.createLinearGradient(0,0,0,h);
 for(const [at,color] of [[0,'#613013'],[.15,'#d39354'],[.29,'#6f351c'],[.4,'#ab6530'],[.9,'#985529'],[1,'#542417']])wood.addColorStop(at,color);
 ctx.fillStyle='#5726094a';ctx.fillRect(-2,T*.1,w+4,h+T*.09);
 ctx.fillStyle=wood;ctx.fillRect(0,0,w,h);
 ctx.fillStyle='#ffdda2';ctx.fillRect(-2,0,w+4,T*.27);
 ctx.fillStyle='#bc743a';ctx.fillRect(-2,T*.27,w+4,2);
 for(let i=0;i<end;i++){
  ctx.strokeStyle='#6f351c';ctx.strokeRect(i*X+2,T*.46,X-4,T*.89);
  ctx.strokeStyle='#f6b76d';ctx.strokeRect(i*X+4,T*.51,X-8,T*.77);
  ctx.fillStyle='#73331955';ctx.fillRect(i*X+5,T*.55,X-10,T*.15);
  const knob=(i+.5)*X;
  ctx.beginPath();ctx.ellipse(knob,T*.81,T*.21,T*.09,0,0,Math.PI*2);
  ctx.fillStyle='#57240f';ctx.fill();
  ctx.lineWidth=1.5;ctx.strokeStyle='#f7c470';ctx.stroke();
  ctx.fillStyle='#ffe8a1';ctx.fillRect(knob-T*.15,T*.72,T*.30,1.6);
 }
 ctx.restore();
}
export function sunRoom(ctx,v,salon,split=176){
 const {tile:T,cols,rows}=v,X=v.pitch||T;
 const left=Math.min(0,v.ox-X*.72),w=Math.max(v.w-left,(cols+1.44)*X);
 const top=Math.min(0,v.oy-T*(v.wall||3)),back=v.oy+.46*T-top;
 // 창틀과 마룻바닥의 경계는 기기 비율과 관계없이 주방 바로 뒤에 맞춘다.
 const sw=Math.min(salon.width,Math.max(485,w/back*180)),sx=(salon.width-sw)/2;
 ctx.drawImage(salon,sx,0,sw,split,left,top,w,back+1);
 ctx.drawImage(salon,0,split,salon.width,salon.height-split,left,top+back,w,Math.max(T*(rows-.4),v.h-top-back+1));
 ctx.save();
 for(const offset of [.24,.35]){
  ctx.strokeStyle=offset<.3?'#ae6237a8':'#fff1b49c';ctx.lineWidth=offset<.3?2:1;
  ctx.strokeRect(v.ox-offset*X,v.oy+2*T,(cols+offset*2)*X,(rows-2.5)*T);
 }
 if(v.w>=830&&cols===12&&rows===16){
  // 주방에서 내려오는 낮빛과 매장 문양은 바닥 재질에만 얹는다.
  const glow=ctx.createLinearGradient(0,v.oy,0,v.oy+12*T);
  glow.addColorStop(0,'#fff6ca4a');glow.addColorStop(1,'#fff6ca00');
  ctx.fillStyle=glow;
  for(const j of [2.25,4.65,7.1,9.55])for(const pane of [0,.76]){
   const x=v.ox+(j+pane)*X;
   ctx.beginPath();ctx.moveTo(x,v.oy+.5*T);ctx.lineTo(x+.67*X,v.oy+.5*T);
   ctx.lineTo(x-3.33*X,v.oy+12*T);ctx.lineTo(x-4*X,v.oy+12*T);ctx.fill();
  }
  const radius=Math.min(X*1.96,T*4);
  ctx.translate(v.ox+X*9.6,v.oy+T*8.6);
  ctx.scale(radius/160,radius/244);
  ctx.globalAlpha=split===176?.74:.29;
  ctx.drawImage(medallion(),-168,-168,336,336);
 }
 ctx.restore();
}
// 재사용할 세공 무늬만 두 배 크기로 굽는다. 가구나 이동 경로를 차지하지 않는다.
let motif;
function medallion(){
 if(motif)return motif;
 motif=document.createElement('canvas');motif.width=motif.height=672;
 const c=motif.getContext('2d'),turn=Math.PI*2;
 c.translate(336,336);c.scale(2,2);
 function ring(r,w,color){
  c.beginPath();c.arc(0,0,r,0,turn);c.lineWidth=w;c.strokeStyle=color;c.stroke();
 }
 function petal(y,w,h,fill,edge){
  c.beginPath();c.moveTo(0,y);c.bezierCurveTo(-w,y-h*.41,-w*.45,y-h*.8,0,y-h);
  c.bezierCurveTo(w*.45,y-h*.8,w,y-h*.41,0,y);c.closePath();
  c.fillStyle=fill;c.fill();c.strokeStyle=edge;c.lineWidth=1.45;c.stroke();
 }
 const gold='#ffda93',ivory='#fff2c9',walnut='#9a4d2f',wine='#883d32',green='#39625a';
 ring(145,29,walnut);ring(145,22,green);ring(145,17,'#284941');
 ring(160,2,gold);ring(156,2,ivory);ring(134,2,gold);ring(127,2,walnut);ring(124,1.5,ivory);
 for(let j=0;j<48;j++){
  petal(-138,7,14,j%2?gold:'#d99e50',ivory);
  c.rotate(turn/48);
 }
 for(let j=0;j<12;j++){
  petal(-47,33,73,'#a35e3a99',ivory);petal(-58,19,50,'#f6db95ad',walnut);
  c.rotate(turn/24);petal(-73,12,26,green,gold);c.rotate(turn/24);
 }
 ring(50,9,wine);ring(54,1.7,ivory);ring(46,1.7,gold);
 for(let j=0;j<8;j++){
  petal(-5,17,37,ivory,walnut);c.rotate(turn/8);
 }
 ring(8,12,wine);ring(14,2,gold);
 return motif;
}
export function floorShadow(ctx,p,size){
 ctx.save();ctx.translate(p.x,p.y);ctx.scale(size,size*.24);
 const tint=ctx.createRadialGradient(0,0,0,0,0,1);
 tint.addColorStop(0,'#4b21085c');tint.addColorStop(1,'#803c0d00');
 ctx.fillStyle=tint;ctx.fillRect(-1,-1,2,2);ctx.restore();
}
