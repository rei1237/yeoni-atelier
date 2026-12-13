import {sheet} from './motion.js';
import {coord,xy,pos,tile,tide,at,units} from './board.js';
import {imageFor} from '../render/assets.js';
export const art=['ui/command-jewels','actors/neo_cat_attack','enemies/shade_bat','enemies/shade_hand','backgrounds/river_night','tiles/hunt_garden','actors/yeoni_pig','actors/neo_cat','actors/luna',
 'portraits/yeoni_pig','portraits/luna','portraits/neo_cat','enemies/clock','enemies/shade_blob'];
export function cell(canvas,x,y){
 const r=canvas.getBoundingClientRect();
 return coord(Math.floor((x-r.left)*7/r.width),Math.floor((y-r.top)*9/r.height));
}
const center=p=>[(xy(p).x+.5)*100,(xy(p).y+.5)*100];
let terrainCache,cacheKey;
function terrain(s){
 const key=[s.mapId,s.boardChanges.bridge,tide(s.round)].join();
 if(key===cacheKey)return terrainCache;
 cacheKey=key;
 const layer=document.createElement('canvas');layer.width=1400;layer.height=1800;
 const c=layer.getContext('2d');c.scale(2,2);
 c.fillStyle='#355b59';c.fillRect(0,0,700,900);
 const grass=imageFor('tiles/hunt_garden');
 if(grass)c.drawImage(grass,0,0,900,900);
 c.fillStyle='#16384655';c.fillRect(0,0,700,900);
 for(const p of Object.keys(s.board)){
  const [x,y]=center(p),t=tile(s,p);
  c.save();c.translate(x,y);
  if(t==='~'||y===450&&!s.clear){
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
  if(t==='r'){
   for(let i=0;i<14;i++){
    const start=-35+i*5,end=start+8*Math.sin(i),h=-16-(i*37)%26;
    c.strokeStyle='#a9bc7c';c.lineWidth=3;c.beginPath();c.moveTo(start,36);c.quadraticCurveTo(start-10,10,end,h);c.stroke();
    c.strokeStyle=i%3?'#d7b780':'#ffdea1';c.lineCap='round';c.lineWidth=5;c.beginPath();c.moveTo(end,h+12);c.lineTo(end,h);c.stroke();
   }
  }
  c.strokeStyle='#0a213455';c.lineWidth=4;c.strokeRect(-50,-50,100,100);
  c.strokeStyle='#d6efdf70';c.lineWidth=1.5;c.strokeRect(-50,-50,100,100);c.restore();
 }
 terrainCache=layer;return layer;
}
export function draw(canvas,s,ui,fx={}){
 const w=Math.round(canvas.getBoundingClientRect().width*Math.min(3,devicePixelRatio));
 if(!w)return;
 if(canvas.width!==w){canvas.width=w;canvas.height=Math.round(w*9/7)}
 const c=canvas.getContext('2d');c.setTransform(w/700,0,0,canvas.height/900,0,0);
 c.drawImage(terrain(s),0,0,700,900);
 function label(text,x,y,color='#fff3d1',size=23,bg='#14223bf2'){
  c.font='bold '+size+'px "Malgun Gothic",sans-serif';c.textAlign='center';c.textBaseline='middle';
  const width=c.measureText(text).width+14;
  x=Math.max(width/2,Math.min(700-width/2,x));
  if(bg){c.fillStyle=bg;c.beginPath();c.roundRect(x-width/2,y-size*.63,width,size*1.26,7);c.fill()}
  c.fillStyle=color;c.fillText(text,x,y);
 }
 const board=ui.projection||ui.preview?.state||s;
 const danger=new Set(board.intents.flatMap(i=>i.hits.map(h=>h.p)));
 for(const p of Object.keys(s.board)){
  const [x,y]=center(p);
  if(danger.has(p)){
   c.save();c.beginPath();c.rect(x-49,y-49,98,98);c.clip();
   c.fillStyle='#bd394b77';c.fillRect(x-50,y-50,100,100);
   c.strokeStyle='#ff999978';c.lineWidth=5;
   for(let j=-90;j<100;j+=19){c.beginPath();c.moveTo(x+j-50,y+50);c.lineTo(x+j+50,y-50);c.stroke()}
   c.restore();label('!',x+34,y-31,'#fff',23,'#a72640');
  }
  if(ui.stops?.[p]){
   c.fillStyle='#64dfd352';c.fillRect(x-48,y-48,96,96);
   c.strokeStyle='#9bf9e1ae';c.lineWidth=3;c.strokeRect(x-47,y-47,94,94);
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
   if(t==='r'||t==='h')label(t==='r'?'갈대':'언덕',x,y+29,'#fff',21);
   if(!s.clear&&p===tide(s.round))label('≈ 3',x,y,'#97eaff',25);
   else if(!s.clear&&p===tide(s.round+1))label('↑ 3',x,y,'#ffdf99',24);
  }
 }
 function path(points,color,dashed=false){
  if(points.length<2)return;
  c.save();c.beginPath();c.lineJoin='round';c.lineCap='round';
  points.forEach((p,i)=>i?c.lineTo(...center(p)):c.moveTo(...center(p)));
  c.lineWidth=12;c.strokeStyle='#14243acc';c.stroke();
  if(dashed)c.setLineDash([10,14]);c.strokeStyle=color;c.lineWidth=6;c.stroke();c.restore();
 }
 for(const i of board.intents)if(!ui.inspect||ui.inspect===i.id)path([pos(s.units[i.id]),...i.route],'#ff9b88',true);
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
 if(ui.preview)ring(ui.preview.p,'#ffe196','#ffe88c55');
 if(!s.clear)ring('D8','#e8c383');
 if(s.objective.ground){
  const [x,y]=center(s.objective.ground);
  c.save();c.translate(x,y-5);c.shadowColor='#ffc357';c.shadowBlur=25;
  c.fillStyle='#f5d68a';c.beginPath();c.arc(0,0,34,0,7);c.fill();c.shadowBlur=0;
  c.fillStyle='#382d42';c.beginPath();c.arc(0,0,28,0,7);c.fill();
  c.strokeStyle='#ffe4a3';c.lineWidth=4;
  c.beginPath();c.moveTo(0,-20);c.lineTo(0,0);c.lineTo(14,8);c.stroke();
  for(let i=0;i<12;i++){c.rotate(Math.PI/6);c.fillStyle='#fff2c2';c.fillRect(-1,22,2,4)}
  c.restore();label('한 시간',x,y+34,'#ffe4a3',21);
 }
 for(const u of units(s)){
  const moving=fx.move===u.id, [x,y]=moving?fx.point:center(pos(u));
  const img=imageFor((u.enemy?'enemies/':'actors/')+u.form);
  c.save();c.translate(x,y);
  c.fillStyle='#09172caf';c.beginPath();c.ellipse(0,28,39,12,0,0,7);c.fill();
  c.shadowColor=u.enemy?'#ef647d':'#b5fff1';c.shadowBlur=8;
  if(u.acted&&!moving)c.globalAlpha=.68;
  if(fx.cast===u.id||fx.hurt===u.id){
   const atlas=sheet(u),i=Math.min(7,Math.floor(fx.t*8));
   const row=fx.cast===u.id?fx.dir:fx.down?5:4;
   if(fx.cast===u.id){
    const t=[0,-.06,-.1,0,.18,.2,.08,0][i];
    c.translate((fx.b[0]-fx.a[0])*t,(fx.b[1]-fx.a[1])*t);
   }
   if(atlas)c.drawImage(atlas,i*160,row*160,160,160,-62,-72,124,124);
  }else if(img){
   const frame=img.width/4;
   c.drawImage(img,moving?fx.frame*frame:0,moving?(u.enemy?1:fx.dir)*frame:0,frame,frame,-50,-57,100,100);
  }else{c.restore();label(u.name,x,y);continue}
  c.restore();
  c.fillStyle='#0d1931';c.fillRect(x-38,y+33,76,12);
  c.fillStyle=u.enemy?'#ff8f89':'#85efc7';c.fillRect(x-35,y+36,70*u.hp/u.maxHp,6);
  if(s.objective.holder===u.id)label('◷',x-31,y-28,'#ffd785',28);
  if(u.enemy&&ui.targets?.includes(pos(u)))label(u.hp,x+25,y+20,'#ffebe5',22,'#892941');
  if(u.acted)label('✓',x+31,y+18,'#bcfbea');
  if(u.bound||u.shield||u.guard)label(u.bound?'묶임':u.shield?'막 '+u.shield:'방어',x,y-35,'#fff',19);
 }
 if(!s.clear&&!at(s,'D8'))label('돌아올 곳',350,750,'#ffe298',20);
 else if(!s.clear)label('돌아올 곳',350,816,'#ffe298',20);
 if(fx.cast){
  const {a,b,t,skill}=fx,amount=Math.min(1,t*1.6);
  const x=a[0]+(b[0]-a[0])*amount,y=a[1]+(b[1]-a[1])*amount;
  c.save();c.globalAlpha=Math.sin(Math.PI*t);
  c.strokeStyle=skill==='attack'?'#ffcf89':skill==='pass'?'#ffef9e':'#95ffbc';c.lineWidth=7;
  c.shadowColor=c.strokeStyle;c.shadowBlur=12;
  c.beginPath();c.moveTo(...a);c.quadraticCurveTo((a[0]+x)/2,(a[1]+y)/2-25,x,y);c.stroke();
  c.beginPath();c.arc(x,y,10+20*t,t*4,5+t*4);c.stroke();c.restore();
 }
 if(ui.cursor)ring(ui.cursor,'white');
 if(fx.text)label(fx.text,...center(fx.p),'#ffdfa8',30);
}
export {center};
