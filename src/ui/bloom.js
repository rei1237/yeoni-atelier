// 원화 알파를 따라 흩어지는 빛. 초상 자체는 변형하지 않는다.
// 720×900 무대. 빛 입자와 잔광만 저해상도에서 혼합해 전체 프레임 필터를 피한다.
const tau=Math.PI*2;
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t)};
const lerp=(a,b,t)=>a+(b-a)*t;
function surface(w,h,willReadFrequently=false){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;
 return cv.getContext('2d',{willReadFrequently});
}
function spark(g,x,y,r){
 g.save();g.translate(x,y);g.scale(r*.65,r);
 g.beginPath();g.moveTo(0,-1);
 for(let i=0;i<4;i++){g.quadraticCurveTo(.08,-.08,1,0);g.rotate(tau/4)}
 g.fillStyle='#fff6d2';g.fill();g.restore();
}
function radiance(g,x,y,rx,ry,color,power){
 if(power<=.001)return;
 g.save();g.translate(x,y);g.scale(rx,ry);g.globalAlpha=power;
 const halo=g.createRadialGradient(0,0,0,0,0,1);
 halo.addColorStop(0,color);halo.addColorStop(.38,color+'78');halo.addColorStop(1,color+'00');
 g.fillStyle=halo;g.fillRect(-1,-1,2,2);g.restore();
}
function portrait(key,actor,mask){
 const ctx=surface(720,900);
 // 판독용 작은 마스크에는 원화를 직접 그린다. 720×900 GPU 버퍼 동기화를 피한다.
 mask.clearRect(0,0,180,225);
 for(const layer of [mask,ctx]){
  layer.save();
  if(layer===mask)layer.scale(.25,.25);
  actor(key,1,1,layer);
  if(key==='yeoni'||key==='yeoni_pig'){
   const edge=layer.createLinearGradient(0,655,0,745);
   edge.addColorStop(0,'#fff');edge.addColorStop(1,'#fff0');
   layer.globalCompositeOperation='destination-in';layer.fillStyle=edge;layer.fillRect(0,0,720,900);
  }
  layer.restore();
 }
 const data=mask.getImageData(0,0,180,225).data;
 const edge=[],inner=[];
 for(let y=1;y<224;y++)for(let x=1;x<179;x++){
  const i=(y*180+x)*4+3;if(data[i]<88)continue;
  const rim=Math.min(data[i-4],data[i+4],data[i-720],data[i+720])<88;
  if(rim||(x+y)%2===0)(rim?edge:inner).push([4*x+2,4*y+2]);
 }
 if(!inner.length||!edge.length)throw Error('초상화 대기 중');
 return {image:ctx.canvas,edge,inner};
}
// 채색된 두 면을 원근 투영한다. 회전해 뒤집힐 때 능선에 닿는 빛과 폭이 바뀐다.
function petal(g,x,y,size,yaw,pitch,roll){
 g.save();g.translate(x,y);g.rotate(roll);g.scale(size,size);
 const tilt=Math.sin(yaw),facing=Math.cos(yaw),up=Math.sin(pitch),rise=Math.cos(pitch);
 const point=(a,b,z)=>{
  const u=a*facing+z*tilt,w=z*facing-a*tilt;
  const v=b*rise-w*up,d=3.8/(3.8-b*up-w*rise);
  return [d*u,d*v];
 };
 for(const side of [-1,1]){
  const rim=point(side*.65,.12,.26);
  const tint=g.createLinearGradient(0,-1,rim[0],.85);
  tint.addColorStop(0,'#fff3dd');tint.addColorStop(.43,side*tilt>0?'#ffcfdb':'#f593b2');
  tint.addColorStop(1,facing>0?'#ad4479':'#bb7998');
  g.beginPath();g.moveTo(...point(0,-1,.35));
  g.bezierCurveTo(...point(side*.49,-.67,.5),...rim,...point(0,.94,.24));
  g.quadraticCurveTo(...point(0,.05,-.31),...point(0,-1,.35));
  g.fillStyle=tint;g.fill();
  g.strokeStyle='#fff1ce88';g.lineWidth=.026;g.stroke();
 }
 g.restore();
}
function crescent(g,t){
 g.save();g.translate(548+26*Math.sin(t*3),220-65*t);g.rotate(-.23+t*.35);
 radiance(g,0,0,134,134,'#f8c970',.43);
 g.beginPath();g.moveTo(12,-66);
 g.bezierCurveTo(-86,-56,-89,73,15,65);
 g.quadraticCurveTo(53,59,61,16);
 g.bezierCurveTo(13,77,-66,-6,12,-66);
 const metal=g.createLinearGradient(-52,-60,16,55);
 metal.addColorStop(0,'#fffdda');metal.addColorStop(.62,'#ffc77d');metal.addColorStop(1,'#fff5d3');
 g.fillStyle=metal;g.fill();g.strokeStyle='#fff5e0';g.lineWidth=2;g.stroke();
 spark(g,23,-34,11+Math.sin(t*10)*4);spark(g,61,16,8);
 g.restore();
}
export function bloomScene(g,lotus,actor,from,target){
 const low=navigator.deviceMemory<=2||navigator.hardwareConcurrency<=2;
 let lightMode=low,lastTime=0,slowFrames=0;
 const glow=surface(180,225),diffusion=surface(35,44);
 const mask=surface(180,225,true);
 const a=portrait(from,actor,mask),b=portrait(target,actor,mask);
 mask.canvas.width=mask.canvas.height=0;
 // 연출만의 고정 수열. 저장되는 게임의 난수는 읽거나 갱신하지 않는다.
 let seed=lotus?617:901;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const choose=arr=>arr[Math.floor(rand()*arr.length)];
 const points=Array.from({length:low?710:1850},(_,i)=>{
  const rim=i%3!==0,key=rim?'edge':'inner';
  const [x,y]=choose(a[key]),[u,v]=choose(b[key]);
  return {x,y,u,v,seed:rand(),lift:60+rand()*255,turn:(rand()-.5)*5,
   bend:(rand()-.5)*400,r:rand()*(rim?3.2:2.5)+1.3};
 });
 const tint=lotus?'#ff92b7':'#86d6ff';
 const colors=lotus?['#fff6e4','#ffcea5','#ff9fbe']:['#fff6cd','#f7cf90','#a1dfff'];
 function particles(t){
  const light=smooth((t-.08)/.24)*(1-smooth((t-.63)/.24));
  if(!light)return;
  glow.clearRect(0,0,180,225);
  g.save();g.globalCompositeOperation='lighter';
  const stride=lightMode&&!low?2:1;
  for(let i=0;i<points.length;i+=stride){
   const p=points[i];
   const progress=smooth((t-.22-p.seed*.13)/.40);
   const air=Math.sin(progress*Math.PI);
   // 윤곽에서 풀린 빛은 서로 다른 깊이로 떠올랐다가 새 인물의 같은 종류의 표본에 안착한다.
   const x=lerp(p.x,p.u,progress)+air*(p.bend+38*Math.sin(p.turn+progress*5));
   const y=lerp(p.y,p.v,progress)-air*(p.lift-70*Math.sin(p.turn+progress*4));
   const r=p.r*(.85+.18*Math.sin(t*24+p.turn));
   const brightness=i%3?.58+.25*air:.19+.68*air;
   const alpha=light*brightness*(.55+.45*Math.cos(t*11+p.seed*18)**2);
   if(!lightMode&&i%5===0&&air>.15){
    // 한 프레임 전의 곡선과 연결해 속도와 진행 방향을 드러낸다.
    const prev=progress-.038*air,trail=Math.sin(prev*Math.PI);
    g.globalAlpha=alpha*.58;g.lineWidth=1.2;g.strokeStyle=colors[i%3];g.beginPath();
    g.moveTo(lerp(p.x,p.u,prev)+trail*(p.bend+38*Math.sin(p.turn+prev*5)),
     lerp(p.y,p.v,prev)-trail*(p.lift-70*Math.sin(p.turn+prev*4)));
    g.lineTo(x,y);g.stroke();
   }
   g.globalAlpha=alpha;g.fillStyle=colors[i%3];g.fillRect(x-r/2,y-r/2,r,r);
   if(i%37===0)spark(g,x,y,r*2.7);
   if(!lightMode||(i&stride)===0){
    glow.fillStyle=i%3?tint:'#ffe5a5';glow.globalAlpha=alpha*.76;
    glow.fillRect(x*.25-1,y*.25-1,2,2);
   }
  }
  diffusion.clearRect(0,0,35,44);diffusion.drawImage(glow.canvas,0,0,35,44);
  g.globalAlpha=.55;g.drawImage(diffusion.canvas,0,0,720,900);
  g.globalAlpha=.24;g.drawImage(glow.canvas,0,0,720,900);
  g.restore();
 }
 function draw(t,now){
  // 기기 정보가 없는 브라우저에서도 긴 프레임이 이어지면 궤적을 줄인다.
  if(!lightMode&&lastTime&&t>.045){
   const dt=now-lastTime;
   if(dt>25&&dt<160)slowFrames++;
   else slowFrames=Math.max(0,slowFrames-.4);
   if(slowFrames>=3)lightMode=true;
  }
  lastTime=now;
  const swell=Math.sin(Math.PI*t);
  const before=1-smooth((t-.19)/.21),after=smooth((t-.53)/.23);
  const image=before?a.image:b.image;
  g.save();
  radiance(g,360,460,354,463,'#22203c',.83);
  g.globalCompositeOperation='lighter';
  radiance(g,360,413,302,377,tint,.15+.23*swell);
  if(!lotus)crescent(g,t);
  for(let i=0;i<50;i++){
   const q=(i*.618+t*.38)%1;
   const x=360+(145+i%5*31)*Math.cos(i*2.4+t*1.25),y=766-688*q;
   g.globalAlpha=Math.sin(Math.PI*q)*(.57+.43*Math.cos(i+t*7));
   spark(g,x,y,3+i%7);
  }
  g.globalAlpha=1;
  // 수면 반사와 접지. 배경의 강에서 인물이 끝나는 위치까지 잔물결을 잇는다.
  const floor=lotus?746:739;
  radiance(g,360,floor,311,48,'#f7bc8c',.29+swell*.3);
  g.globalCompositeOperation='source-over';
  for(let i=0;i<94;i+=3){
   g.globalAlpha=(before+after)*.48*(1-i/94)**2;
   g.drawImage(image,0,floor-i*2.2-7,720,7,Math.sin(i*7+t*13)*(4+i*.08),floor+i,720,3);
  }
  g.globalCompositeOperation='lighter';
  for(let i=0;i<(lightMode?18:46);i++){
   const off=i*11.17;g.globalAlpha=.25+.23*Math.cos(i+t*17);
   radiance(g,360+Math.sin(off+t*.7)*(135+i%8*17),floor+Math.sin(off*7)*22+17,16+i%4*7,1.9,'#ffdc98',g.globalAlpha);
  }
  g.globalAlpha=1;
  // 첫 인물은 완전히 빛으로 바뀐 뒤에만 다음 인물이 드러난다.
  g.globalCompositeOperation='source-over';
  g.globalAlpha=before+after;g.drawImage(image,0,0);
  g.globalAlpha=1;
  particles(t);
  g.globalCompositeOperation='lighter';
  const flare=smooth((t-.28)/.18)*(1-smooth((t-.48)/.21));
  radiance(g,360,347,214,316,lotus?'#ffc795':'#b6d9ff',.32*flare);
  radiance(g,360,351,104,133,'#ffe9cf',.41*flare);
  if(flare>0){g.globalAlpha=flare;spark(g,360,351,37*flare)}
  g.globalCompositeOperation='source-over';
  if(lotus){
   // 3차원 꽃잎은 얼굴 바깥을 지난다. 몸 앞의 꽃잎은 수면 높이에 둔다.
   for(let i=0;i<(low?12:24);i++){
    const q=(i*.618+t*.53)%1,angle=i*2.399+t*4;
    const x=360+(i%2?1:-1)*(204+52*Math.sin(angle)+i%5*10);
    g.globalAlpha=.78*Math.sin(q*Math.PI);
    petal(g,x,52+q*690,13+i%6*2.3,angle,Math.sin(angle)*.86,i+t*5);
   }
   // 꽃받침을 공유하는 두 겹의 꽃잎. 안쪽부터 벌어져 새 인물의 옷자락을 받친다.
   g.globalAlpha=1;
   radiance(g,360,735,290,52,'#ce7293',.36);
   for(let row=0;row<2;row++)for(let i=-5;i<=5;i++){
    const k=i/5,o=Math.abs(k);
    const open=smooth((t-.04-.18*o)/.55);
    const roll=k*(1.1+.57*open);
    const size=(row?40:62)*(1+o*.42)*(.74+.26*open);
    const anchor=(row?64:106)*k;
    g.globalAlpha=.79-.14*o;
    petal(g,360+anchor+Math.sin(roll)*size*.79,
     758-row*2-Math.cos(roll)*size*.77-18*o,size,
     Math.sin(i*47+t)*.43,.15+.09*Math.sin(k+t*3)+row*.51,roll);
   }
   g.globalAlpha=1;
   g.globalCompositeOperation='lighter';
   radiance(g,360,746,165,33,'#ffbc86',.36);
   for(let i=0;i<18;i++){
    const a=i*2.39996+t*2;
    g.globalAlpha=.45+.42*Math.cos(i+t*16);
    spark(g,360+Math.sin(a)*192,708+Math.cos(a)*32,2+i%5);
   }
  }
  // 무대 바깥으로 나간 빛만 부드럽게 감춘다.
  g.globalAlpha=1;g.globalCompositeOperation='destination-in';
  const fade=g.createLinearGradient(0,0,0,900);
  fade.addColorStop(0,'#fff0');fade.addColorStop(.09,'#fff');fade.addColorStop(.93,'#fff');fade.addColorStop(1,'#fff0');
  g.fillStyle=fade;g.fillRect(0,0,720,900);
  g.restore();
 }
 draw.release=()=>{for(const cv of [a.image,b.image,glow.canvas,diffusion.canvas])cv.width=cv.height=0;points.length=0};
 return draw;
}
