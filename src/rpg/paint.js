import {labelFont} from '../render/canvas-font.js';
import {drawVitality} from './vitals.js';
import {reaction} from './motion.js';
import {perform,prop} from '../render/lantern-art.js';
import {animated} from './reels.js';
import {scenery,marker} from './field-guide.js';
import {costumedBoss} from './crew.js';
import {drawWalker,drawFooting,restFrame} from './walk-paint.js';
import {motionRow} from './motion.js';
import {restPose,advancePose,strikePose,placeBody} from './field-motion.js';
import {coord,xy,pos,tile,cost,units} from './board.js';
import {imageFor,hdImageFor,fullImageFor} from '../render/assets.js';
export const art=['objects/flower_cart','actors/cheongtokki','crops/tea-2','crops/dew-2','crops/rice-2','objects/hunt_obsidian','tiles/hunt_rabbit','actors/yun@yun_garden','portraits/yun@yun_garden','talking/yun','tiles/hunt_ruins','objects/moon_lamp','backgrounds/farm_ground','buildings/cafe_blossom','talking/cheongtokki','enemies/blue_rabbit','tiles/hunt_heukwol','enemies/heukwol_fragment','backgrounds/cafe_room','objects/basic_table','objects/lotus_pot','objects/garden_bench','objects/bamboo','buildings/cafe_original','talking/yeoni_pig','talking/neo_cat','talking/luna','ui/command-jewels','actors/neo_cat_attack','enemies/shade_bat','enemies/shade_hand','backgrounds/river_night','tiles/hunt_garden','actors/yeoni_pig','actors/neo_cat','actors/luna',
 'portraits/yeoni_pig','portraits/luna','portraits/neo_cat','enemies/clock','enemies/shade_blob'];
export const cam={x:0,y:0,zoom:1};
export const focus=p=>{[cam.x,cam.y]=center(p)};
// 조준을 시작할 때만 이동한다. 모든 목표가 안 들어오면 가장 가까운 적 한 명을 온전히 보인다.
export function aimCenter(origin,targets,rect,size){
 const from=center(origin);
 if(!targets.length||!size)return from;
 const points=targets.map(center);
 const distance=p=>Math.abs(p[0]-from[0])+Math.abs(p[1]-from[1]);
 const near=points.reduce((a,b)=>distance(a)<=distance(b)?a:b);
 return from.map((v,i)=>{
  const room=Math.max(0,(i?rect.height:rect.width)*50/size-75);
  const values=points.map(p=>p[i]);
  const min=Math.min(...values),max=Math.max(...values),all=max-min<=room*2;
  return Math.max((all?max:near[i])-room,Math.min(v,(all?min:near[i])+room));
 });
}
export function cell(canvas,x,y){
 const r=canvas.getBoundingClientRect();
 return coord(Math.floor((x-r.left-cam.left)/cam.size),Math.floor((y-r.top-cam.top)/cam.size));
}
const center=p=>[(xy(p).x+.5)*100,(xy(p).y+.5)*100];
import {boundary,stepTile,stepMarker,stepCorner,threatTile,brackets,rangeTile,forecastLayer,fallbackTile,attackStopTile,effectArea} from './tactical-tiles.js';
import {pinnedTile} from './range-pins.js';
import {landscape as terrain,meadow,gardenEdges} from './landscape.js';
// 이동할 때에는 같은 위치에 발밑 효과가 그려지므로 정지 발판만 서서히 지운다.
function footing(c,enemy,active){
 const shade=c.createRadialGradient(0,0,5,0,0,55);
 shade.addColorStop(0,'#101a2fcf');shade.addColorStop(.74,'#14223a88');shade.addColorStop(1,'#15233600');
 c.save();c.translate(7,22);c.rotate(-.11);c.scale(1,.5);
 c.fillStyle=shade;c.fillRect(-55,-55,110,110);c.restore();
 const rim=active?'#ffe791':enemy?'#ffafa8':'#c1ffff';
 c.beginPath();c.ellipse(0,25,42,14,0,0,Math.PI*2);
 c.lineWidth=8;c.strokeStyle=enemy?'#591d34':'#102f59';c.stroke();
 c.lineWidth=4;c.strokeStyle=rim;c.stroke();
 c.fillStyle=enemy?'#a42a42':'#186fa0';c.fill();
 c.beginPath();c.ellipse(0,23,36,11,0,0,Math.PI*2);
 c.fillStyle='#151732bb';c.fill();
}
export function draw(canvas,s,ui,fx={}){
 const origin=ui.preview&&pos(s.units[ui.id]);
 if(ui.preview)s=ui.preview.state;
 const r=canvas.getBoundingClientRect(),dpr=Math.min(3,Math.max(devicePixelRatio,r.width>=980?1.5:1),Math.sqrt(6200000/Math.max(1,r.width*r.height))),w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);
 if(!w||!h)return;
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const c=canvas.getContext('2d'),size=cam.size=Math.min(124,Math.max(44,r.height/10.4,r.width/17.4))*cam.zoom;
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
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 c.resetTransform();c.clearRect(0,0,w,h);c.setTransform(size*dpr/100,0,0,size*dpr/100,left*dpr,top*dpr);
 if(fx.shake)c.translate(fx.shake,-fx.shake*.55);
 const illustrated=scenery(c,s,r,left,top,size);
 if(!illustrated&&top>0)meadow(c,s);
 if(!illustrated&&left>0)gardenEdges(c,s,left*100/size);
 c.drawImage(terrain(s,size*dpr,illustrated,!!(ui.id||ui.inspect)),0,0,s.width*100,s.height*100);
 c.lineWidth=3;c.strokeStyle='#f7da9b';c.strokeRect(0,0,s.width*100,s.height*100);
 if(!fx.flow)mini(s,r,fx);
 function label(text,x,y,color='#fff3d1',font=23,bg='#14223bf2',keepVisible=false,commander=false){
  c.font=labelFont(font,text);c.textAlign='center';c.textBaseline='middle';
  const mark=commander?20:0;
  const width=Math.min(r.width*100/size-6,c.measureText(text).width+14+mark);
  x=Math.max(width/2,Math.min(s.width*100-width/2,x));
  if(keepVisible)x=Math.max(width/2-left*100/size,Math.min((r.width-left)*100/size-width/2,x));
  if(bg){c.fillStyle=bg;c.beginPath();c.roundRect(x-width/2,y-font*.63,width,font*1.26,7);c.fill()}
  if(commander){
   const a=x-width/2+13;
   c.beginPath();c.moveTo(a,y-10);c.lineTo(a+8,y);c.lineTo(a,y+10);c.lineTo(a-8,y);c.closePath();
   c.fillStyle='#ffca47';c.fill();c.strokeStyle='#fff4b4';c.lineWidth=2;c.stroke();
   c.fillStyle='#833722';c.fillRect(a-2,y-2,4,4);
  }
  c.fillStyle=color;c.fillText(text,x+mark/2,y,Math.max(1,width-14-mark));
 }
 const board=ui.projection||ui.preview?.state||s;
 const actors=units(s),occupied=new Set(actors.map(pos));
 const {danger,fallback,routes,detailed}=forecastLayer(board,ui);
 const aimed=Object.fromEntries([...danger].map(p=>[p,true]));
 const retarget=Object.fromEntries([...fallback].map(p=>[p,true]));
 const markers=[],stepCorners=[];
 for(const p of Object.keys(s.board)){
  const [x,y]=center(p);
  if(x*size/100+left < -size||y*size/100+top < -size||x*size/100+left>r.width+size||y*size/100+top>r.height+size)continue;
  const t=tile(s,p);
  if(t==='#')continue;
  if(ui.zones?.now[p])rangeTile(c,x,y,boundary(ui.zones.now,p),'#cf492e70','#ffb090');
  if(ui.zones?.later[p])rangeTile(c,x,y,boundary(ui.zones.later,p),'#6134b792','#edcaff');
  if(ui.extra?.[p])rangeTile(c,x,y,boundary(ui.extra,p));
  else if(!ui.extra&&ui.range?.[p])rangeTile(c,x,y,boundary(ui.range,p));
  const mark=marker(s,p);
  const step=stepMarker(ui,p,occupied.has(p),danger.has(p)||fallback.has(p),mark||p===s.objective.ground||t==='b'&&cost(s,p)===3);
  if(step){
   stepTile(c,x,y,boundary(ui.stops,p),size<35,step==='center');
   if(step!=='center')stepCorners.push([x,y,step]);
  }
  if(fallback.has(p))fallbackTile(c,x,y,boundary(retarget,p));
  if(danger.has(p)){
   threatTile(c,x,y,occupied.has(p),fx.flow||0,boundary(aimed,p),detailed);
  }
  const pin=ui.pins?.cells[p];
  if(pin)pinnedTile(c,x,y,pin,danger.has(p)||fallback.has(p)||!!ui.zones?.now[p]||!!ui.zones?.later[p]);
  if(mark){
   c.save();c.strokeStyle='#ffedaa';c.lineWidth=4;c.fillStyle=mark[1]+'55';
   c.beginPath();c.roundRect(x-46,y-46,92,92,13);c.fill();c.stroke();c.restore();
   if(!occupied.has(p))markers.push([mark[0],x,y,'#fff7df',23,mark[1]]);
  }
  if(!occupied.has(p)){
   if(t==='x')label('덩굴',x,y,'#fff3cc',22);
   if(t==='b'&&cost(s,p)===3)label('밀물 3',x,y,'#c1fcff',22);
   if(t==='g')label('수문',x,y,'#ffdfa4',24);
   if((p===ui.hover||p===ui.cursor||'mw'.includes(t)&&!ui.stops)&&'rhmwf'.includes(t))label(({r:'엄폐',h:'고지',m:'회복',w:'늪 3',f:'회피'})[t],x,y+29,'#fff',21);
  }
 }
 function path(points,color,dashed=false,ally=false){
  if(points.length<2)return;
  c.save();c.beginPath();c.lineJoin='round';c.lineCap='round';
  const nodes=points.map(center);
  c.moveTo(...nodes[0]);
  for(let i=1;i<nodes.length-1;i++)c.arcTo(...nodes[i],...nodes[i+1],ally?24:12);
  c.lineTo(...nodes.at(-1));
  c.lineWidth=ally?13:10;c.strokeStyle=ally?'#744016':'#59253bcc';c.stroke();
  if(ally){
   const gold=c.createLinearGradient(...nodes[0],...nodes.at(-1));
   gold.addColorStop(0,'#f5ae54');gold.addColorStop(.55,'#fff6b7');gold.addColorStop(1,'#ffba43');
   c.strokeStyle=gold;c.lineWidth=9;c.stroke();
   c.strokeStyle='#fffbe6';c.lineWidth=3;c.stroke();
   for(let i=1;i<nodes.length;i++){
    const [x,y]=nodes[i-1],[a,b]=nodes[i];
    c.save();c.translate((x+a)/2,(y+b)/2);c.rotate(Math.atan2(b-y,a-x));
    c.translate(9*Math.sin((fx.flow||0)/8-i),0);
    c.beginPath();c.moveTo(-6,-8);c.lineTo(4,0);c.lineTo(-6,8);
    c.strokeStyle='#80511b';c.lineWidth=8;c.stroke();
    c.strokeStyle='#fff9c8';c.lineWidth=4;c.stroke();c.restore();
   }
   const [sx,sy]=center(points[0]);
   c.beginPath();c.arc(sx,sy,9,0,7);c.fillStyle='#fff6ca';c.fill();
   c.strokeStyle='#975d23';c.lineWidth=3;c.stroke();
   const [a,b]=center(points.at(-2)),[x,y]=center(points.at(-1));
   c.translate(x,y);c.rotate(Math.atan2(y-b,x-a));c.translate(-22,0);
   c.beginPath();c.moveTo(-15,-13);c.lineTo(1,0);c.lineTo(-15,13);
   c.strokeStyle='#a56910';c.lineWidth=12;c.stroke();
   c.strokeStyle='#fff6bc';c.lineWidth=7;c.stroke();c.restore();return;
  }
  if(dashed){c.setLineDash([10,14]);c.lineDashOffset=-(fx.flow||0)}c.strokeStyle=color;c.lineWidth=6;c.stroke();
  if(dashed){
   const [a,b]=nodes.at(-2),[x,y]=nodes.at(-1);
   c.translate(x,y);c.rotate(Math.atan2(y-b,x-a));c.setLineDash([]);
   c.beginPath();c.moveTo(-12,-10);c.lineTo(3,0);c.lineTo(-12,10);
   c.strokeStyle='#731832';c.lineWidth=10;c.stroke();
   c.strokeStyle='#ffddba';c.lineWidth=5;c.stroke();
  }
  c.restore();
 }
 for(const i of routes){
  path([pos(s.units[i.id]),...i.route],'#ff9b88',true);
  if(i.route.length&&ui.inspect){
   const [x,y]=center(i.route.at(-1));label('도착',x,y-23,'#fff',20,'#9b3645');
  }
 }
 if(ui.route)path(ui.route,'#ffe39a',false,true);
 else if(ui.preview&&!ui.inspect)path([origin,...ui.preview.path],'#ffe39a',false,true);
 else if(ui.stops&&!ui.inspect){
  const hover=ui.stops[ui.hover]||ui.stops[ui.cursor]||ui.stops[ui.beacon];
  if(hover)path([pos(s.units[ui.id]),...hover.path],'#ffe9a7',false,true);
 }
 for(const mark of markers)label(...mark);
 function ring(p,color,fill){
  const [x,y]=center(p);
  if(fill){c.fillStyle=fill;c.fillRect(x-44,y-44,88,88)}
  c.lineWidth=5;c.strokeStyle=color;c.beginPath();c.roundRect(x-46,y-46,92,92,12);c.stroke();
 }
 if(ui.effect?.length)effectArea(c,ui.effect);
 if(ui.inspect&&!ui.recon)brackets(c,...center(pos(s.units[ui.inspect])),true);
 if(ui.attackTarget&&s.units[ui.attackTarget]?.hp)brackets(c,...center(pos(s.units[ui.attackTarget])),true);
 for(const p of ui.targets||[]){
  const enemy=actors.some(u=>u.enemy&&pos(u)===p);
  ring(p,enemy?'#ff8893':'#b5ffda',enemy?'#ff4d5d33':'#1ad6ad40');
  brackets(c,...center(p),enemy);
  if(s.pendingLink)label('↗',...center(p),'#ffdbed',22);
 }
 if(ui.id&&!ui.preview){const p=pos(s.units[ui.id]);ring(p,'#fff1a7','#ffd6724d');brackets(c,...center(p))}
 if(ui.preview&&!ui.inspect){
  ring(ui.preview.p,'#fff1b3','#ffe88c55');brackets(c,...center(ui.preview.p));
 }
 if(s.objective.ground){
  const [x,y]=center(s.objective.ground);
  if(!prop(c,15,x,y-6,75)){
  c.save();c.translate(x,y-8);c.fillStyle='#342644c9';c.beginPath();c.arc(0,0,39,0,7);c.fill();c.rotate(.7);c.shadowColor='#ffcc4a';c.shadowBlur=18;
  c.strokeStyle='#ffda73';c.lineWidth=10;c.lineCap='round';
  c.beginPath();c.arc(0,-18,16,0,7);c.stroke();
  c.beginPath();c.moveTo(0,0);c.lineTo(0,33);c.lineTo(14,33);c.moveTo(0,18);c.lineTo(10,18);c.stroke();
  c.restore()}label('열쇠',x,y+34,'#ffe4a3',21);
 }
 // 아군을 통과할 때 이동 중인 동료와 발끝을 가리지 않는다.
 if(fx.move)actors.sort((a,b)=>Number(a.id===fx.move)-Number(b.id===fx.move));
 let identified;
 for(const u of actors){
  const motion=fx.partner?.move===u.id?fx.partner:fx;
  const moving=motion.move===u.id, [x,y]=moving?motion.point:center(pos(u));
  if(x*size/100+left < -size||y*size/100+top < -size||x*size/100+left>r.width+size||y*size/100+top>r.height+size)continue;
  const overlap=fx.move&&!moving?Math.max(0,1-Math.hypot(x-fx.point[0],y-fx.point[1])/94):0;
  const key=(u.enemy&&!costumedBoss(u)?'enemies/':'actors/')+u.form;
  const img=(size*dpr>96&&(hdImageFor(key,size*dpr/116)||fullImageFor(key)))||imageFor(key);
  c.save();c.translate(x,y);

  c.globalAlpha=1-overlap*.78;
  if(moving)drawFooting(c,motion.stride,u.enemy);
  if(!moving||motion.stride.moving<1){
   c.save();
   if(moving)c.globalAlpha*=1-motion.stride.moving;
   footing(c,u.enemy,ui.id===u.id||ui.attackTarget===u.id);c.restore();
  }
  if(u.id==='eclipse'){
   c.shadowColor='#bd6aff';c.shadowBlur=22;c.strokeStyle='#f1c0ff';c.lineWidth=2;
   c.beginPath();c.arc(0,-8,51,0,7);c.stroke();c.scale(1.19,1.19);
  }
  if(ui.id===u.id||ui.attackTarget===u.id||ui.targets?.includes(pos(u))){c.shadowColor=u.enemy?'#ef647d':'#b5fff1';c.shadowBlur=8}
  if(u.acted&&!moving)c.globalAlpha*=.68;

  const sequence=!u.enemy&&imageFor('expedition/'+u.id);
  const victory=fx.victory&&!u.enemy,evading=fx.evade===u.id;
  if(evading)c.translate(29*Math.sin(fx.t*Math.PI),-16*Math.sin(fx.t*Math.PI));
  if(fx.guard===u.id)c.translate(0,6*Math.sin(fx.t*Math.PI));
  if(victory)c.translate(0,-10*Math.abs(Math.sin(fx.t*Math.PI*2)));
  if(fx.hurt===u.id&&fx.recoil){
   const power=u.enemy?reaction(fx.t,fx.down).shift*100:Math.sin(fx.t*Math.PI)*(1-fx.t)*20;
   c.translate(fx.recoil[0]*power,fx.recoil[1]*power);
  }
  if(fx.down&&fx.hurt===u.id)c.globalAlpha*=reaction(fx.t,true).alpha;
  const casting=fx.cast===u.id;
  const clip=casting?fx.special?'special':'attack':fx.hurt===u.id?fx.down?'fall':'hit':fx.guard===u.id||evading?'guard':moving?'walk':'idle';
  const atRest=clip==='idle'&&!victory;
  const pose=atRest?restPose(u,fx.flow,ui.id===u.id):null;
  // 대기할 때는 동료의 얼굴이 보이도록 한다. 이동과 공격, 도착 미리보기 중에는 실제 방향을 쓴다.
  const direction=casting?fx.dir:moving?motion.stride.dir:atRest&&!u.enemy&&!(ui.preview&&ui.id===u.id)?0:u.facing;
  const progress=pose?pose.progress:moving?motion.stride.phase%2/2:casting?fx.castT??fx.t:fx.t;
  c.save();
  if(pose){
   placeBody(c,pose);
   if(u.enemy&&direction===1&&pose.clip==='idle')c.scale(-1,1);
  }else if(moving)placeBody(c,advancePose(motion.stride));
  else if(casting&&fx.a&&fx.b)placeBody(c,strikePose(fx.a,fx.b,progress));
  const played=victory?perform(c,u.form,0,'happy',fx.t,0,36,128):animated(c,u,direction,pose?.clip||clip,u.enemy&&fx.hurt===u.id?reaction(progress,fx.down).pose:progress,0,36,128);
  c.restore();
  if(!played){
  if(fx.cast===u.id||fx.hurt===u.id||victory||evading){
   const i=Math.min(7,Math.floor((fx.cast===u.id?fx.castT??fx.t:fx.t)*8));
   const row=fx.cast===u.id?fx.dir:(fx.down?8:4)+u.facing;
   if(fx.cast===u.id){
    const t=[0,-.05,-.1,0,.18,.2,.08,0][i]/Math.max(1,Math.hypot(fx.b[0]-fx.a[0],fx.b[1]-fx.a[1])/125);
    c.translate((fx.b[0]-fx.a[0])*t,(fx.b[1]-fx.a[1])*t);
   }
   const facing=fx.cast===u.id?fx.dir:u.facing;
   if(sequence&&(victory||evading||fx.down||facing===1||facing===2)){
    const pose=victory?9:evading?6:fx.down?8:fx.hurt===u.id?7:fx.special?5:fx.skill==='attack'?2:3;
    if(facing===1)c.scale(-1,1);
    c.drawImage(sequence,i*80,pose*80,80,80,-58,-71,116,116);
   }else{
    const atlas=motionRow(u,row);
    if(atlas)c.drawImage(atlas,i*128,0,128,128,-62,-72,124,124);
    else label(u.name,0,0);
   }
  }else if(img){
   const dir=moving?motion.stride.dir:u.facing;
   if(moving){
    drawWalker(c,img,u,motion.stride);
   }else if(u.enemy){
    const strip=motionRow(u,16+dir);
    c.drawImage(strip,0,0,128,128,-65,-75,130,130);
   }else{
    const frame=img.width/4;
    c.drawImage(img,restFrame(u.form)*frame,dir*frame,frame,frame,-52,-66,104,104);
   }
  }else{c.restore();label(u.name,x,y);continue}
  }
  c.restore();
  if(fx.down&&fx.hurt===u.id)continue;
  if(!moving&&u.enemy&&(ui.inspect?ui.inspect===u.id:pos(u)===(ui.hover||ui.cursor)))identified={u,x,y};
  const badge=marker(s,pos(u));
  if(badge&&!moving)label(badge[0],x,y-45,'#fff6db',20,badge[1]);
  if(moving&&motion.stride.moving===1)continue;
  c.save();
  c.globalAlpha=moving?1-motion.stride.moving:Math.max(0,1-overlap*2);
  drawVitality(c,u,x,y,size,ui.projection?.units[u.id]);
  if(s.objective.holder===u.id)label('열쇠',x-23,y-28,'#ffd785',20);
  const escort=board.operation?.carrier===u.id;
  if(escort)label(board.operation.kind==='cargo'?'짐':'호위',x-25,y+16,'#fff1c2',20,'#13504c');
  if(u.commander||u.role==='boss'||u.id==='eclipse'||u.id===ui.attackTarget||u.enemy&&ui.targets?.includes(pos(u))){
   label(u.hp,x+(u.commander?13:25),y+18,u.commander?'#fff0bc':'#ffebe5',22,u.commander?'#5e2334':'#892941',false,u.commander);
  }
  if(u.acted)label('✓',x+31,y+18,'#bcfbea');
  if(ui.pins?.ids.has(u.id)&&!moving)label('◆',x-33,y+(escort?-13:17),'#f4d4ff',20,'#542876');
  if(u.bound||u.shield||u.guard||u.aura)label(u.bound?'묶임':u.shield?'막 '+u.shield:u.guard?'방어':'가호',x,y-35,'#fff',19);
  c.restore();
 }
 // 얼굴 중앙과 오른쪽 위험 표식을 비우고, 세로 대열에서는 초상을 안쪽으로 줄인다.
 if(!ui.inspect)for(const p of ui.attackStops||[])attackStopTile(c,...center(p),ui.preview?.p===p,ui.positions?.find(o=>o.p===p));
 if(!fx.move&&!fx.cast&&!fx.text&&board.prep?.retarget===1){
  for(const i of board.intents){
   if(!i.retargeted||ui.inspect&&ui.inspect!==i.id)continue;
   for(const hit of i.hits){
    const [x,y]=center(hit.p);
    c.save();c.translate(x+36,y-14);
    c.beginPath();c.arc(0,0,16,0,Math.PI*2);c.fillStyle='#b62043';c.fill();
    c.strokeStyle='#fff6d7';c.lineWidth=3;c.stroke();
    c.beginPath();c.arc(0,0,6,0,Math.PI*2);c.stroke();
    c.fillStyle='#fff6d7';c.fillRect(-2,-2,4,4);c.restore();
   }
  }
 }
 if(ui.inspect&&!ui.recon){
  for(const hit of board.intents.find(i=>i.id===ui.inspect)?.hits||[]){
   if(hit.amount===null)continue;
   const [x,y]=center(hit.p);
   const loss=hit.loss??hit.amount;
   label(loss?'−'+loss:hit.absorbed?'막음':'회피',x,y-42,'#fff8e4',24,'#962440');
  }
 }
 if(!ui.recon&&identified&&!fx.hurt&&!fx.cast&&!fx.victory){
  const {u,x,y}=identified;
  label(u.name,x,top+y*size/100<size*.67+12?y+65:y-67,'#fff5d8',Math.max(22,Math.min(33,1250/size)),'#57203af5');
 }
 if(!fx.move&&!fx.cast&&!fx.hurt&&!fx.victory&&!fx.pulse)for(const u of actors){
  if(u.enemy||u.hp<=0||u.id!==ui.id||!ui.preview||u.facing!==3)continue;
  const face=imageFor('badges/'+u.form),plate=face||imageFor('portraits/'+u.form);
  if(!plate)continue;
  const [x,y]=center(pos(u)),above=coord(u.x,u.y-1);
  const carrying=s.objective.holder===u.id||board.operation?.carrier===u.id;
  const crowded=y*size/100+top<size||occupied.has(above)||ui.beacon===above||ui.preview?.p===above||carrying;
  const active=ui.id===u.id;
  if(carrying&&danger.has(pos(u)))continue;
  const R=crowded?16:active?23:20;
  c.save();c.translate(x+(carrying?38:-38),y-(crowded?31:48));
  c.beginPath();c.moveTo(-R,0);c.lineTo(0,-R);c.lineTo(R,0);c.lineTo(0,R);c.closePath();
  c.lineJoin='round';c.strokeStyle=active?'#ffdb52':'#231a2d';c.lineWidth=active?10:7;c.stroke();
  c.fillStyle=u.acted?'#5e6068':active?'#fff3cb':'#514257';c.fill();
  c.strokeStyle=active?'#fffbe4':'#f8cb96';c.lineWidth=3;c.stroke();
  c.clip();if(u.acted)c.globalAlpha=.65;
  const person=u.id==='yun',w=face?Math.min(face.width,face.height):plate.width*(person?.51:.8),dx=(plate.width-w)/2,dy=face?(face.height-w)/2:person?0:plate.height*.21;
  c.drawImage(plate,dx,dy,w,w,-R,-R,R*2,R*2);
  c.restore();
 }
 if(ui.beacon){
  const [x,y]=center(ui.beacon);
  brackets(c,x,y,ui.targets?.includes(ui.beacon));
  if(!occupied.has(ui.beacon)&&ui.preview?.p!==ui.beacon)label('◆',x,y,'#422939',24,'#fff0b0');
 }
 if(fx.enemyStrike&&fx.cast){
  const {a,b}=fx,t=fx.castT??fx.t;
  const k=Math.min(1,t/.6),x=a[0]+(b[0]-a[0])*k,y=a[1]+(b[1]-a[1])*k;
  c.save();c.globalAlpha=Math.min(1,t*7,(1-t)*3);c.lineCap='round';c.lineJoin='round';
  c.beginPath();c.moveTo(...a);c.lineTo(x,y);
  c.translate(x,y);c.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
  c.moveTo(-20,-13);c.lineTo(0,0);c.lineTo(-20,13);
  c.strokeStyle='#872341';c.lineWidth=14;c.stroke();
  c.strokeStyle='#ff9a82';c.lineWidth=8;c.stroke();
  c.strokeStyle='#fff3be';c.lineWidth=3;c.stroke();c.restore();
 }else if(fx.cast){
  const {a,b,skill}=fx,t=fx.castT??fx.t,amount=Math.min(1,t*1.6);
  const x=a[0]+(b[0]-a[0])*amount,y=a[1]+(b[1]-a[1])*amount;
  c.save();c.globalAlpha=Math.sin(Math.PI*t);
  c.strokeStyle=skill==='attack'?'#ffcf89':skill==='pass'?'#ffef9e':'#95ffbc';c.lineWidth=7;
  c.shadowColor=c.strokeStyle;c.shadowBlur=12;
  c.beginPath();c.moveTo(...a);c.quadraticCurveTo((a[0]+x)/2,(a[1]+y)/2-25,x,y);c.stroke();
  c.beginPath();c.arc(x,y,10+20*t,t*4,5+t*4);c.stroke();c.restore();
  if(skill!=='attack'){
   c.save();c.translate(...b);c.globalAlpha=Math.sin(Math.PI*t);c.lineWidth=4;
   c.strokeStyle=skill==='cut'?'#c8fcff':skill==='break'?'#ffdf89':'#b0ffe6';
   if(skill==='bind'||skill==='bridge'){
    for(let i=0;i<5;i++){
     c.rotate(Math.PI*.4);c.beginPath();c.ellipse(0,-23,9,19+t*10,.4,0,Math.PI*2);c.stroke();
    }
   }else if(skill==='cut'||skill==='break'){
    for(const k of [-1,1]){
     c.beginPath();c.moveTo(-46*k,-48);c.lineTo(11*k,-6);c.lineTo(-8*k,4);c.lineTo(44*k,42);c.stroke();
    }
   }else if(skill==='heal'){
    for(const dy of [-24,8,36]){
     c.translate(0,-9*t);c.beginPath();c.moveTo(-11,dy);c.lineTo(11,dy);c.moveTo(0,dy-11);c.lineTo(0,dy+11);c.stroke();
    }
   }else{
    c.beginPath();c.ellipse(0,25,47-30*t,16-10*t,0,0,Math.PI*2);c.stroke();
   }
   c.restore();
  }
 }
 if(fx.special&&fx.b){
  const [x,y]=fx.b,phase=fx.castT??fx.t,r=phase*85;
  c.save();c.translate(x,y);c.globalAlpha=Math.sin(Math.PI*phase);
  const color={neo:'#93eaff',yeoni:'#ff9aad',luna:'#fff4b6',yun:'#ffcb6a'}[fx.cast]||'#d4b2fc';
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
 if(fx.guard||fx.hurt){
  const [x,y]=center(fx.p);
  c.save();c.translate(x,y);c.globalAlpha=Math.max(0,1-fx.t*1.8);
  if(fx.guard){
   c.fillStyle='#b5feff99';c.strokeStyle='#e4ffff';c.lineWidth=4;
   c.beginPath();c.moveTo(0,-45);c.lineTo(37,-29);c.quadraticCurveTo(37,17,0,39);
   c.quadraticCurveTo(-37,17,-37,-29);c.closePath();c.fill();c.stroke();
  }else{
   c.fillStyle=fx.special?'#fffcd0':'#ffda90';
   for(let i=0;i<9;i++){
    c.rotate(2.4);const d=12+fx.t*(74+i*8);
    c.beginPath();c.moveTo(d,0);c.lineTo(d+18,-4);c.lineTo(d+29,0);c.lineTo(d+18,4);c.fill();
   }
  }
  c.restore();
 }
 const pointer=ui.hover||ui.cursor;
 if(pointer){
  const bad=ui.blocked;
  const alert=ui.arrival?.risk;
  const warn=bad||alert==='lethal';
  ring(pointer,warn?'#ff7975':alert==='hit'?'#ffbf73':alert==='clear'?'#b1ffe4':'#fff2a7',warn?'#c51e3d50':'#fffab328');
  for(const id of ui.arrival?.threats||[]){
   ring(pos(s.units[id]),'#ff906f','#b6272925');
  }
  if(bad){
   const [x,y]=center(pointer);
   c.save();c.translate(x,y);c.lineWidth=7;c.strokeStyle='#fff';c.fillStyle='#96253b';
   c.beginPath();c.arc(0,0,25,0,7);c.fill();c.stroke();
   c.beginPath();c.moveTo(-16,-16);c.lineTo(16,16);c.stroke();c.restore();
  }
 }
 // 경로와 조준점, 귀환·봉쇄 표지, 포인터를 모두 그린 뒤에도 도달 여부가 보이게 한다.
 for(const [x,y,side] of stepCorners)stepCorner(c,x,y,side,size<35);
 if(fx.enemyStrike&&fx.text){
  const [x,y]=center(fx.p),font=Math.max(26,Math.min(48,1550/size));
  const line=font*1.45;
  const base=y-25*Math.sin(fx.t*2.1);
  const safeY=Math.max(-top*100/size+line*(fx.blocked?1.6:.6),base);
  label(fx.text,x,safeY,'#fff9ef',font,fx.hurt?'#922743':'#175654',true);
  if(fx.blocked)label(fx.blocked,x,safeY-line,'#cefff2',font*.9,'#143f48',true);
 }else if(fx.text){
  const [x,y]=center(fx.p);
  label(fx.text,x,y-28*Math.sin((fx.t||0)*2.1),fx.guard?'#bbffff':fx.hurt?'#fff6dd':'#ffdfa8',fx.special?39:31,fx.hurt?'#8a263b':'#14223bf2');
 }
}
export {center};

const miniTerrain={'#':'#a68869','~':'#2c7f9f',g:'#b78953',x:'#2c7f9f',b:'#ffdea7',v:'#ffdea7',m:'#59af9d',f:'#456548',w:'#426d7c',h:'#6b7659',r:'#526d53'};
function mini(s,r,fx){
 const m=document.getElementById('mini'),z=20;
 if(!m)return;
 if(m.width!==s.width*z||m.height!==s.height*z){m.width=s.width*z;m.height=s.height*z}
 const c=m.getContext('2d');c.fillStyle='#243c4b';c.fillRect(0,0,m.width,m.height);
 for(const p of Object.keys(s.board)){
  const {x,y}=xy(p);
  c.fillStyle=miniTerrain[tile(s,p)]||'#304e58';
  c.fillRect(x*z,y*z,z-1,z-1);
 }
 const left=Math.max(0,-cam.left*z/cam.size),top=Math.max(0,-cam.top*z/cam.size);
 const width=Math.min(m.width,r.width*z/cam.size),height=Math.min(m.height,r.height*z/cam.size);
 c.beginPath();c.rect(0,0,m.width,m.height);c.rect(left,top,width,height);
 c.fillStyle='#08183268';c.fill('evenodd');
 const o=s.operation,goal=s.objective.ground||(o?.carrier?o.exit:o?.kind!=='boss'?o?.site:null);
 if(goal){
  const {x,y}=xy(goal);
  c.save();c.translate((x+.5)*z,(y+.5)*z);c.rotate(Math.PI/4);
  c.fillStyle='#ffce63';c.fillRect(-10,-10,20,20);
  c.strokeStyle='#fff2b0';c.lineWidth=3;c.strokeRect(-10,-10,20,20);c.restore();
 }
 for(const u of units(s)){
  const motion=fx.partner?.move===u.id?fx.partner:fx;
  const [x,y]=motion.move===u.id?motion.point:center(pos(u));
  c.save();c.translate(x*z/100,y*z/100);
  c.beginPath();
  if(u.enemy){c.moveTo(-11,9);c.lineTo(0,-12);c.lineTo(11,9);c.closePath()}
  else c.arc(0,0,10,0,Math.PI*2);
  c.strokeStyle='#102233';c.lineWidth=5;c.stroke();
  c.fillStyle=u.enemy?'#ff7177':'#8cf7ff';c.fill();c.restore();
 }
 c.lineWidth=3;c.strokeStyle='#fff5c6';c.strokeRect(left+1.5,top+1.5,width-3,height-3);
}
