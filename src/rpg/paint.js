import {sheet} from './motion.js';
import {coord,xy,pos,tile,cost,at,units} from './board.js';
import {imageFor} from '../render/assets.js';
export const art=['actors/cheongtokki','crops/tea-2','crops/dew-2','crops/rice-2','objects/hunt_obsidian','tiles/hunt_rabbit','actors/yun@yun_garden','portraits/yun@yun_garden','talking/yun','tiles/hunt_ruins','objects/moon_lamp','backgrounds/farm_ground','buildings/cafe_blossom','talking/cheongtokki','enemies/blue_rabbit','tiles/hunt_heukwol','enemies/heukwol_fragment','backgrounds/cafe_room','objects/basic_table','objects/lotus_pot','objects/garden_bench','objects/bamboo','buildings/cafe_original','talking/yeoni_pig','talking/neo_cat','talking/luna','ui/command-jewels','actors/neo_cat_attack','enemies/shade_bat','enemies/shade_hand','backgrounds/river_night','tiles/hunt_garden','actors/yeoni_pig','actors/neo_cat','actors/luna',
 'portraits/yeoni_pig','portraits/luna','portraits/neo_cat','enemies/clock','enemies/shade_blob'];
export const cam={x:0,y:0,zoom:1};
export const focus=p=>{[cam.x,cam.y]=center(p)};
export function cell(canvas,x,y){
 const r=canvas.getBoundingClientRect();
 return coord(Math.floor((x-r.left-cam.left)/cam.size),Math.floor((y-r.top-cam.top)/cam.size));
}
const center=p=>[(xy(p).x+.5)*100,(xy(p).y+.5)*100];
import {landscape as terrain} from './landscape.js';
export function draw(canvas,s,ui,fx={}){
 const r=canvas.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio),w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);
 if(!w||!h)return;
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const c=canvas.getContext('2d'),size=cam.size=Math.min(118,Math.max(44,r.height/10.2,r.width/15.5))*cam.zoom;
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
 c.lineWidth=3;c.strokeStyle='#f7da9b';c.strokeRect(0,0,s.width*100,s.height*100);
 if(!fx.flow)mini(s,r);
 function label(text,x,y,color='#fff3d1',size=23,bg='#14223bf2'){
  c.font='700 '+size+'px AtelierSans,sans-serif';c.textAlign='center';c.textBaseline='middle';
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
  if(ui.preview?.actions.some(a=>a.action==='attack'&&pos(ui.preview.state.units[a.target])===p)){
    c.lineWidth=5;c.strokeStyle='#ffdd86';c.strokeRect(x-46,y-46,92,92);
   }
   if(ui.stops?.[p]){
   c.fillStyle='#1a90bb7c';c.fillRect(x-48,y-48,96,96);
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
  c.lineWidth=4;c.strokeStyle=u.enemy?'#ff8284':'#92fcfb';c.beginPath();c.ellipse(0,27,43,14,0,0,7);c.stroke();c.fillStyle='#09172caf';c.beginPath();c.ellipse(0,28,39,12,0,0,7);c.fill();
  if(u.id==='eclipse'){
   c.shadowColor='#bd6aff';c.shadowBlur=22;c.strokeStyle='#f1c0ff';c.lineWidth=2;
   c.beginPath();c.arc(0,-8,51,0,7);c.stroke();c.scale(1.19,1.19);
  }
  c.shadowColor=u.enemy?'#ef647d':'#b5fff1';c.shadowBlur=8;
  if(u.acted&&!moving)c.globalAlpha=.68;
  if(ui.preview&&u.id===ui.id&&ui.preview.p!==pos(u))c.globalAlpha=.32;
  const sequence=!u.enemy&&imageFor('expedition/'+u.id);
  const victory=fx.victory&&!u.enemy,evading=fx.evade===u.id;
  if(evading)c.translate(29*Math.sin(fx.t*Math.PI),-16*Math.sin(fx.t*Math.PI));
  if(victory)c.translate(0,-18*Math.abs(Math.sin(fx.t*Math.PI*2)));
  if(fx.cast===u.id||fx.hurt===u.id||victory||evading){
   const i=Math.min(7,Math.floor(fx.t*8));
   const row=fx.cast===u.id?fx.dir:(fx.down?8:4)+u.facing;
   if(fx.cast===u.id){
    const t=[0,-.06,-.1,0,.18,.2,.08,0][i];
    c.translate((fx.b[0]-fx.a[0])*t,(fx.b[1]-fx.a[1])*t);
   }
   const facing=fx.cast===u.id?fx.dir:u.facing;
   if(sequence&&(victory||evading||fx.special||facing===1||facing===2||fx.hurt===u.id)){
    const pose=victory?1:evading?2:fx.down?8:fx.hurt===u.id?5:fx.special?6:fx.skill==='attack'?2:3;
    if(facing===1)c.scale(-1,1);
    c.drawImage(sequence,i*80,pose*80,80,80,-58,-71,116,116);
   }else{
    const atlas=sheet(u);
    if(atlas)c.drawImage(atlas,i*128,row*128,128,128,-62,-72,124,124);
   }
  }else if(img){
   const dir=moving?fx.dir:u.facing;
   if(u.form==='blue_rabbit'&&imageFor('actors/cheongtokki')){
    const rabbit=imageFor('actors/cheongtokki'),n=rabbit.width/4;
    c.drawImage(rabbit,(moving?fx.frame:0)*n,dir*n,n,n,-51,-60,102,102);
   }else if(moving||u.enemy){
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
 if(fx.special&&fx.b){
  const [x,y]=fx.b,r=fx.t*85;
  c.save();c.translate(x,y);c.globalAlpha=Math.sin(Math.PI*fx.t);
  const color={neo:'#93eaff',yeoni:'#ff9aad',luna:'#fff4b6',yun:'#ffcb6a'}[fx.cast];
  c.shadowColor=color;c.shadowBlur=10;c.strokeStyle='#fffdf3';c.lineWidth=4;c.fillStyle=color;
  for(let j=0;j<12;j++){
   c.rotate(Math.PI/6);
   c.beginPath();
   if(fx.cast==='yeoni')c.ellipse(r,-5,19,7,.25,0,7);
   if(fx.cast==='luna')c.arc(r,0,j%2?8:4,0,7);
   if(fx.cast==='yun'){c.moveTo(0,0);c.lineTo(r*.42,6);c.lineTo(r*.58,-3);c.lineTo(r*1.3,0)}
   if(fx.cast==='neo'&&j%4===0)c.arc(-32,8,r+5,0,1.9);
   c.fill();c.stroke();
  }
  c.restore();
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
