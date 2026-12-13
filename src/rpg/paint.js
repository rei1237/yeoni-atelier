import {sheet} from './motion.js';
import {coord,xy,pos,tile,cost,at,units} from './board.js';
import {imageFor} from '../render/assets.js';
export const art=['actors/yun@yun_garden','portraits/yun@yun_garden','talking/yun','tiles/hunt_ruins','objects/moon_lamp','backgrounds/farm_ground','buildings/cafe_blossom','talking/cheongtokki','enemies/blue_rabbit','tiles/hunt_heukwol','enemies/heukwol_fragment','backgrounds/cafe_room','objects/basic_table','objects/lotus_pot','objects/garden_bench','objects/bamboo','buildings/cafe_original','talking/yeoni_pig','talking/neo_cat','talking/luna','ui/command-jewels','actors/neo_cat_attack','enemies/shade_bat','enemies/shade_hand','backgrounds/river_night','tiles/hunt_garden','actors/yeoni_pig','actors/neo_cat','actors/luna',
 'portraits/yeoni_pig','portraits/luna','portraits/neo_cat','enemies/clock','enemies/shade_blob'];
export const cam={x:0,y:0,zoom:1};
export const focus=p=>{[cam.x,cam.y]=center(p)};
export function cell(canvas,x,y){
 const r=canvas.getBoundingClientRect();
 return coord(Math.floor((x-r.left-cam.left)/cam.size),Math.floor((y-r.top-cam.top)/cam.size));
}
const center=p=>[(xy(p).x+.5)*100,(xy(p).y+.5)*100];
let terrainCache,cacheKey;
function terrain(s){
 const key=[s.mapId,s.boardChanges.bridge,s.boardChanges.gate].join();
 if(key===cacheKey)return terrainCache;
 cacheKey=key;
 const layer=document.createElement('canvas'),W=layer.width=s.width*100,H=layer.height=s.height*100;
 const c=layer.getContext('2d');
 const grass=imageFor(s.boss?'tiles/hunt_heukwol':s.hunt?'tiles/hunt_ruins':'tiles/hunt_garden');
 c.fillStyle='#9aaf71';c.fillRect(0,0,W,H);
 if(grass){
  c.drawImage(grass,0,0,W,H);
  c.fillStyle=({garden:'#b6ce5570',hill:'#fbc47875',river:'#73ced752',marsh:'#3f9b8c70',keep:'#ba675463',mine:'#63424966'})[s.field]||'#30508540';
  c.fillRect(0,0,W,H);
 }
 if(s.boss){
  c.save();c.translate(W/2-50,H/2-250);
  for(const r of [88,114,243,250]){
   c.strokeStyle='#ca97fb99';c.lineWidth=2;c.beginPath();c.arc(0,0,r,0,7);c.stroke();
  }
  for(let i=0;i<36;i++){
   c.rotate(Math.PI/18);c.fillStyle='#ffdc9b99';c.fillRect(-1,-241,2,i%3?8:23);
  }
  c.restore();
 }else{
  // 마을을 잇는 흙길과 바람에 흩어진 꽃잎
  c.save();c.filter='blur(14px)';c.lineCap='round';
  for(let j=0;j<4;j++){
   c.beginPath();c.moveTo(W*.43+j*17,H);c.bezierCurveTo(W*.13,H*.64,W*.89,H*.28,W*.52,0);
   c.strokeStyle=s.hunt?'#bba4a32e':'#ffdf993b';c.lineWidth=190-30*j;c.stroke();
  }
  c.restore();
  for(let i=0;i<920;i++){
   c.fillStyle=['#fffeda99','#ffb9cfad','#fee19299','#a1dc8199'][i%4];
   c.beginPath();c.ellipse((i*439+i*i)%W,(i*277+17*i*i)%H,2+i%6,2.6,i,0,7);c.fill();
  }
 }

 for(const p of Object.keys(s.board)){
  const [x,y]=center(p),t=tile(s,p);
  c.save();c.translate(x,y);
  if(t==='#'){
   c.shadowColor='#17262288';c.shadowBlur=5;c.shadowOffsetY=6;
   for(const [a,b,w,h] of [[-50,-13,100,13],[-50,12,100,12],...[-42,-11,20].map(a=>[a,-30,18,66])]){
    const g=c.createLinearGradient(a,b,a+w,b);
    ['#683e2c','#dbac67','#98512e'].forEach((v,i)=>g.addColorStop(i/2,v));
    c.fillStyle=g;c.strokeStyle='#593526';c.lineWidth=2;
    c.beginPath();c.roundRect(a,b,w,h,4);c.fill();c.stroke();
    if(h>30){c.fillStyle='#533531';c.fillRect(a+6,-10,5,5)}
   }
   c.restore();continue;
  }
  if(t==='m'){
   c.fillStyle='#1d707aaa';c.strokeStyle='#baffed';c.shadowColor='#1cdab9';c.shadowBlur=8;c.lineWidth=3;
   c.beginPath();c.arc(0,0,43,0,7);c.fill();c.stroke();
   for(let j=0;j<8;j++){
    c.rotate(Math.PI/4);c.strokeRect(-22,-22,44,44);
   }
   c.fillStyle='#ebffec';c.fillRect(-6,-18,12,36);c.fillRect(-18,-6,36,12);
  }
  if(t==='w'){
   c.fillStyle='#392b45bb';c.fillRect(-50,-50,100,100);
   for(let j=0;j<14;j++){
    c.fillStyle=j%2?'#6f524d':'#543c42';c.strokeStyle='#997679';c.lineWidth=2;
    c.beginPath();c.ellipse(-30+(j*37)%60,-40+(j*23)%80,18,7,0,0,7);c.fill();c.stroke();
   }
  }
  if(t==='r'||t==='f'){
   c.shadowColor='#132c26bb';c.shadowBlur=5;
   for(let j=0;j<38;j++){
    const dx=(j*29)%79-39,dy=(j*47)%60-29;
    c.fillStyle=(t==='f'?['#326e58','#56a999','#86ba87']:['#1b4f41','#548443','#86af55','#518139','#bdd978'])[j%(t==='f'?3:5)];
    c.beginPath();c.ellipse(dx,dy,10,18,j,0,7);c.fill();
    if(j%6===1){c.fillStyle='#ffe3b0';c.beginPath();c.arc(dx,dy,4,0,7);c.fill()}
   }
  }
  if('~bvxg'.includes(t)){
   const g=c.createLinearGradient(0,-50,0,50);
   ['#9fceb6','#41878b','#144863','#267779','#8aaea4'].forEach((v,i)=>g.addColorStop(i/4,v));
   c.fillStyle=g;c.fillRect(-50,-50,100,100);
   for(let i=0;i<32;i++){
    c.strokeStyle=i%3?'#eaffef55':'#0a355255';c.lineWidth=1.3;
    const xx=(i*37)%80-48,yy=(i*19)%96-48;
    c.beginPath();c.moveTo(xx,yy);c.quadraticCurveTo(xx+10,yy-3,xx+18,yy);c.stroke();
   }
   if(t==='~'){
    for(const [dx,dy,r] of [[-21,0,18],[7,11,13],[21,-18,11]]){
     c.fillStyle='#377361';c.strokeStyle='#a0ca98';c.beginPath();c.ellipse(dx,dy,r,r*.65,-.4,.3,5.8);c.closePath();c.fill();c.stroke();
    }
    c.save();c.translate(-12,-10);
    for(let i=-2;i<=2;i++){
     c.save();c.rotate(i*.6);
     c.fillStyle=i%2?'#ea91ae':'#ffd9da';c.beginPath();c.ellipse(0,-9,5,11,0,0,7);c.fill();c.restore();
    }
    c.restore();
   }
   if(t==='b'||t==='v'||t==='x'){
    c.fillStyle='#132c45aa';c.fillRect(-39,-50,78,100);
    for(let i=0;i<5;i++){
     if(t==='x'&&i>0&&i<4)continue;
     c.fillStyle=t==='v'?'#9abb70':i%2?'#cab497':'#e8d9b8';
     c.beginPath();c.roundRect(-35,-50+i*20,70,17,4);c.fill();
    }
    if(t==='b'){
     for(const edge of [-37,37]){
      c.fillStyle='#6b4439';c.fillRect(edge-5,-50,10,100);
      c.fillStyle='#c19868';c.fillRect(edge-3,-50,5,100);
      for(const yy of [-40,0,40]){
       c.fillStyle='#613c37';c.beginPath();c.arc(edge,yy,8,0,7);c.fill();
       c.fillStyle='#ecc68a';c.beginPath();c.arc(edge-1,yy-3,6,0,7);c.fill();
      }
     }
    }
    if(t==='v'){
     for(const j of [-32,32]){
      c.strokeStyle='#34774e';c.lineWidth=8;c.beginPath();c.moveTo(j,-50);c.bezierCurveTo(j-18,-20,j+18,20,j,50);c.stroke();
      c.fillStyle='#ffadc9';c.beginPath();c.arc(j,0,9,0,7);c.fill();
     }
    }
   }
  }
  if(t==='h'){
   c.shadowBlur=8;c.shadowColor='#17233d';
   for(const [dx,dy,r] of [[-23,16,.64],[15,19,.8],[-3,11,1]]){
    c.save();c.translate(dx,dy);c.scale(r,r);
    for(const [color,points] of [
     ['#3c4853',[-35,12,-12,-28,2,-45,15,-21,37,11,12,6,0,12]],
     ['#c5ad7e',[-35,12,-8,-34,2,-45,-4,-14,-16,1,-17,-5]],
     ['#918269',[-10,5,2,-39,9,-16,23,2,5,-4]],
     ['#fbe6c4',[-15,-20,2,-45,15,-21,4,-28,1,-23,-4,-27]]
    ]){
     c.fillStyle=color;c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);c.fill();
    }
    c.restore();
   }
  }
  c.strokeStyle=!s.boss?'#693a3350':'#0a213455';c.lineWidth=3;c.strokeRect(-50,-50,100,100);
  c.strokeStyle=!s.boss?'#ffefc99a':'#d6efdf70';c.lineWidth=1.5;c.strokeRect(-50,-50,100,100);c.restore();
 }
 terrainCache=layer;return layer;
}
export function draw(canvas,s,ui,fx={}){
 const r=canvas.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio),w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);
 if(!w||!h)return;
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const c=canvas.getContext('2d'),size=cam.size=Math.min(96,Math.max(43,r.height/9.5,r.width/17))*cam.zoom;
 const point=fx.point||fx.p&&center(fx.p)||fx.b;
 if(point){
  const clamp=(v,n)=>Math.sign(v)*Math.max(0,Math.abs(v)-Math.max(0,n/size/2-1.7)*100);
  cam.x+=clamp(point[0]-cam.x,r.width);cam.y+=clamp(point[1]-cam.y,r.height);
 }
 function offset(key,n,max){
  const half=n*50/size;
  cam[key]=half*2>=max?max/2:Math.min(max-half,Math.max(half,cam[key]));
  return n/2-cam[key]*size/100;
 }
 const left=cam.left=offset('x',r.width,s.width*100),top=cam.top=offset('y',r.height,s.height*100);
 c.resetTransform();c.clearRect(0,0,w,h);c.setTransform(size*dpr/100,0,0,size*dpr/100,left*dpr,top*dpr);
 c.drawImage(terrain(s),0,0);
 c.lineWidth=6;c.strokeStyle='#f3c578';c.strokeRect(0,0,s.width*100,s.height*100);
 if(!fx.flow)mini(s,r);
 function label(text,x,y,color='#fff3d1',size=23,bg='#14223bf2'){
  c.font='bold '+size+'px "Malgun Gothic",sans-serif';c.textAlign='center';c.textBaseline='middle';
  const width=c.measureText(text).width+14;
  x=Math.max(width/2,Math.min(s.width*100-width/2,x));
  if(bg){c.fillStyle=bg;c.beginPath();c.roundRect(x-width/2,y-size*.63,width,size*1.26,7);c.fill()}
  c.fillStyle=color;c.fillText(text,x,y);
 }
 const board=ui.projection||ui.preview?.state||s;
 const danger=new Set(board.intents.filter(i=>!ui.inspect||ui.inspect===i.id).flatMap(i=>i.hits.map(h=>h.p)));
 for(const p of Object.keys(s.board)){
  const [x,y]=center(p);
  if(tile(s,p)==='#')continue;
  if(danger.has(p)){
   c.save();c.beginPath();c.rect(x-49,y-49,98,98);c.clip();
   c.fillStyle='#bd394b77';c.fillRect(x-50,y-50,100,100);
   c.strokeStyle='#ff999978';c.lineWidth=5;
   for(let j=-90;j<100;j+=19){c.beginPath();c.moveTo(x+j-50,y+50);c.lineTo(x+j+50,y-50);c.stroke()}
   c.restore();label('!',x+34,y-31,'#fff',23,'#a72640');
  }
  if(ui.stops?.[p]){
   c.fillStyle='#30998f80';c.fillRect(x-48,y-48,96,96);
   c.strokeStyle='#caffeee0';c.lineWidth=3;c.strokeRect(x-47,y-47,94,94);
   c.fillStyle='#d5fff3';
   for(const j of [-1,1]){
    c.beginPath();c.ellipse(x+j*8,y+j*6,5,10,j*.3,0,7);c.fill();
    c.beginPath();c.arc(x+j*8,y+j*6+14,4,0,7);c.fill();
   }
  }
  if(ui.coords)label(p,x-31,y-34,'#fff',19,'#102438bd');
  if(!at(s,p)){
   const t=tile(s,p);
   if(t==='x')label('덩굴',x,y,'#fff3cc',22);
   if(t==='b'&&cost(s,p)===3)label('밀물 3',x,y,'#c1fcff',22);
   if(t==='g')label('수문',x,y,'#ffdfa4',24);
   if((ui.coords||ui.stops?.[p]||'mw'.includes(t))&&'rhmwf'.includes(t))label(({r:'엄폐',h:'고지',m:'회복',w:'늪 3',f:'회피'})[t],x,y+29,'#fff',21);
  }
 }
 function path(points,color,dashed=false){
  if(points.length<2)return;
  c.save();c.beginPath();c.lineJoin='round';c.lineCap='round';
  points.forEach((p,i)=>i?c.lineTo(...center(p)):c.moveTo(...center(p)));
  c.lineWidth=12;c.strokeStyle='#14243acc';c.stroke();
  if(dashed){c.setLineDash([10,14]);c.lineDashOffset=-(fx.flow||0)}c.strokeStyle=color;c.lineWidth=6;c.stroke();c.restore();
 }
 for(const i of board.intents)if(!ui.inspect||ui.inspect===i.id){
  path([pos(s.units[i.id]),...i.route],'#ff9b88',true);
  if(i.route.length&&ui.inspect){
   const [x,y]=center(i.route.at(-1));label('도착',x,y-23,'#fff',20,'#9b3645');
  }
  if(ui.inspect&&i.hits.length<=4)for(const hit of i.hits)label(hit.amount===null?'조준':'−'+hit.amount,...center(hit.p),'#fff',23,'#ac3042');
 }
 if(ui.preview)path([pos(s.units[ui.id]),...ui.preview.path],'#ffe39a');
 function ring(p,color,fill){
  const [x,y]=center(p);
  if(fill){c.fillStyle=fill;c.fillRect(x-44,y-44,88,88)}
  c.lineWidth=5;c.strokeStyle=color;c.beginPath();c.roundRect(x-46,y-46,92,92,12);c.stroke();
 }
 for(const p of ui.targets||[]){
  ring(p,'#ffbdcf','#fc82a330');
  if(s.pendingLink)label('↗ '+p,...center(p),'#ffdbed',22);
 }
 if(ui.id)ring(pos(s.units[ui.id]),'#aaf6de');
 if(ui.preview){
  const dest=ui.preview.p,unit=ui.preview.state.units[ui.id];
  ring(dest,'#ffe196','#ffe88c55');
  if(dest!==pos(s.units[ui.id])){
   const [x,y]=center(dest),actor=sheet(unit);
   c.save();c.globalAlpha=.9;c.shadowColor='#fff59f';c.shadowBlur=11;
   if(actor)c.drawImage(actor,0,(16+unit.facing)*128,128,128,x-62,y-69,124,124);
   c.restore();
  }
 }
 if(s.objective.ground){
  const [x,y]=center(s.objective.ground);
  c.save();c.translate(x,y-8);c.fillStyle='#342644c9';c.beginPath();c.arc(0,0,39,0,7);c.fill();c.rotate(.7);c.shadowColor='#ffcc4a';c.shadowBlur=18;
  c.strokeStyle='#ffda73';c.lineWidth=10;c.lineCap='round';
  c.beginPath();c.arc(0,-18,16,0,7);c.stroke();
  c.beginPath();c.moveTo(0,0);c.lineTo(0,33);c.lineTo(14,33);c.moveTo(0,18);c.lineTo(10,18);c.stroke();
  c.restore();label('열쇠',x,y+34,'#ffe4a3',21);
 }
 for(const u of units(s)){
  const moving=fx.move===u.id, [x,y]=moving?fx.point:center(pos(u));
  const img=imageFor((u.enemy?'enemies/':'actors/')+u.form);
  c.save();c.translate(x,y);
  c.fillStyle='#09172caf';c.beginPath();c.ellipse(0,28,39,12,0,0,7);c.fill();
  if(u.id==='eclipse'){
   c.shadowColor='#bd6aff';c.shadowBlur=22;c.strokeStyle='#f1c0ff';c.lineWidth=2;
   c.beginPath();c.arc(0,-8,51,0,7);c.stroke();c.scale(1.19,1.19);
  }
  c.shadowColor=u.enemy?'#ef647d':'#b5fff1';c.shadowBlur=8;
  if(u.acted&&!moving)c.globalAlpha=.68;
  if(ui.preview&&u.id===ui.id&&ui.preview.p!==pos(u))c.globalAlpha=.32;
  if(fx.cast===u.id||fx.hurt===u.id){
   const atlas=sheet(u),i=Math.min(7,Math.floor(fx.t*8));
   const row=fx.cast===u.id?fx.dir:(fx.down?8:4)+u.facing;
   if(fx.cast===u.id){
    const t=[0,-.06,-.1,0,.18,.2,.08,0][i];
    c.translate((fx.b[0]-fx.a[0])*t,(fx.b[1]-fx.a[1])*t);
   }
   if(atlas)c.drawImage(atlas,i*128,row*128,128,128,-62,-72,124,124);
  }else if(img){
   const dir=moving?fx.dir:u.facing;
   if(moving||u.enemy){
    c.drawImage(sheet(u),moving?fx.frame*128:0,((moving?12:16)+dir)*128,128,128,-65,-75,130,130);
   }else{
    const frame=img.width/4;
    c.drawImage(img,0,dir*frame,frame,frame,-52,-60,104,104);
   }
  }else{c.restore();label(u.name,x,y);continue}
  c.restore();
  c.fillStyle='#0d1931';c.fillRect(x-38,y+33,76,12);
  c.fillStyle=u.enemy?'#ff8f89':'#85efc7';c.fillRect(x-35,y+36,70*u.hp/u.maxHp,6);
  if(s.objective.holder===u.id)label('열쇠',x-23,y-28,'#ffd785',20);
  if(u.id==='eclipse'||u.enemy&&ui.targets?.includes(pos(u)))label(u.hp,x+25,y+20,'#ffebe5',22,'#892941');
  if(u.acted)label('✓',x+31,y+18,'#bcfbea');
  if(u.bound||u.shield||u.guard)label(u.bound?'묶임':u.shield?'막 '+u.shield:'방어',x,y-35,'#fff',19);
 }
 if(fx.cast){
  const {a,b,t,skill}=fx,amount=Math.min(1,t*1.6);
  const x=a[0]+(b[0]-a[0])*amount,y=a[1]+(b[1]-a[1])*amount;
  c.save();c.globalAlpha=Math.sin(Math.PI*t);
  c.strokeStyle=skill==='attack'?'#ffcf89':skill==='pass'?'#ffef9e':'#95ffbc';c.lineWidth=7;
  c.shadowColor=c.strokeStyle;c.shadowBlur=12;
  c.beginPath();c.moveTo(...a);c.quadraticCurveTo((a[0]+x)/2,(a[1]+y)/2-25,x,y);c.stroke();
  c.beginPath();c.arc(x,y,10+20*t,t*4,5+t*4);c.stroke();c.restore();
 }
 if(fx.pulse?.length){
  const r=Math.sin(fx.t*Math.PI);
  c.save();c.globalAlpha=r;
  for(const p of fx.pulse){
   const [x,y]=center(p);
   c.fillStyle='#cc76e9aa';c.strokeStyle='#f6c7ff';c.lineWidth=4;
   c.beginPath();c.arc(x,y,10+35*fx.t,0,7);c.stroke();c.fill();
  }
  c.restore();
 }
 if(ui.cursor)ring(ui.cursor,'white');
 if(fx.text)label(fx.text,...center(fx.p),'#ffdfa8',30);
}
export {center};

function mini(s,r){
 const m=document.getElementById('mini'),z=10;
 if(!m)return;
 m.width=s.width*z;m.height=s.height*z;
 const c=m.getContext('2d');c.drawImage(terrain(s),0,0,m.width,m.height);
 c.fillStyle='#12233777';c.fillRect(0,0,m.width,m.height);
 for(const u of units(s)){
  c.fillStyle=u.enemy?'#ff6362':'#73faff';c.fillRect(u.x*z,u.y*z,z,z);
 }
 c.lineWidth=3;c.strokeStyle='#fff5c6';
 c.strokeRect(-cam.left*z/cam.size,-cam.top*z/cam.size,r.width*z/cam.size,r.height*z/cam.size);
}
