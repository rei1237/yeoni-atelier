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
export function sunRoom(ctx,v,salon){
 const {tile:T,cols,rows}=v,X=v.pitch||T;
 const left=Math.min(0,v.ox-X*.72),w=Math.max(v.w-left,(cols+1.44)*X);
 const top=Math.min(0,v.oy-T*(v.wall||3)),back=v.oy+.46*T-top;
 // 창틀과 마룻바닥의 경계는 기기 비율과 관계없이 주방 바로 뒤에 맞춘다.
 const sw=Math.min(salon.width,Math.max(485,w/back*180)),sx=(salon.width-sw)/2;
 ctx.drawImage(salon,sx,0,sw,176,left,top,w,back+1);
 ctx.drawImage(salon,0,176,salon.width,salon.height-176,left,top+back,w,Math.max(T*(rows-.4),v.h-top-back+1));
 ctx.save();
 for(const offset of [.24,.35]){
  ctx.strokeStyle=offset<.3?'#ae6237a8':'#fff1b49c';ctx.lineWidth=offset<.3?2:1;
  ctx.strokeRect(v.ox-offset*X,v.oy+2*T,(cols+offset*2)*X,(rows-2.5)*T);
 }
 ctx.restore();
}
export function floorShadow(ctx,p,size){
 ctx.save();ctx.translate(p.x,p.y);ctx.scale(size,size*.24);
 const tint=ctx.createRadialGradient(0,0,0,0,0,1);
 tint.addColorStop(0,'#4b21085c');tint.addColorStop(1,'#803c0d00');
 ctx.fillStyle=tint;ctx.fillRect(-1,-1,2,2);ctx.restore();
}
