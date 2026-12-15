import {atlas,prop} from '../render/lantern-art.js';
import {grid} from './tactical-tiles.js';
import {district} from './road.js';
import {imageFor} from '../render/assets.js';
import {tile,xy} from './board.js';

// 밑그림과 별도로 매 전장의 지형 판정 칸에 맞춰 고정된 세부 묘사를 그린다.
const palette={
 garden:['#9ebe62','#f5dfa2','#ffb3c5','garden'],
 hill:['#c5b75c','#ffe9b9','#ffecad','garden'],
 river:['#5fa497','#e7dbaf','#ffbfd9','garden'],
 marsh:['#56867c','#a0c695','#d2c5ff','garden'],
 mine:['#645b66','#d8a678','#fbd498','ruins'],
 hunt:['#456758','#c4b383','#9afaff','garden'],
 keep:['#897b78','#d8ba94','#ffbf80','rabbit'],
 eclipse:['#403953','#8b62b5','#de95ff','heukwol']
};
// 잔디가 시작되는 선을 경계로 카메라 밖 꽃밭과 안쪽의 실제 판을 맞춘다.
export function meadow(c,s){
 if(!['garden','hill'].includes(district(s.field)))return;
 const avenue=s.field==='garden'&&atlas('../salon/avenue');
 if(avenue){
  c.drawImage(avenue,-s.width*8,-s.height*5,s.width*116,s.height*110);
  return;
 }
 const img=imageFor('backgrounds/farm_ground');
 if(img)c.drawImage(img,-s.width*33,-s.height*36,s.width*166,s.height*167);
}
// 칸 밖에는 배경 원화의 가장자리만 이어 붙여 가로 화면에서도 클릭 가능한 경계를 지킨다.
export function gardenEdges(c,s,margin=338){
 const region=district(s.field);
 if(!['garden','hill'].includes(region))return;
 const img=s.field==='garden'&&atlas('../salon/avenue')||imageFor('backgrounds/farm_ground');
 if(!img)return;
 const W=s.width*100,H=s.height*100,edge=Math.max(338,margin+2);
 c.save();
 const border=(right)=>{
  const x=right?W:-edge,sw=img.width*.18;
  c.drawImage(img,right?img.width-sw:0,0,sw,img.height,x,0,edge,H);
  const shade=c.createLinearGradient(x,0,x+edge,0);
  shade.addColorStop(right?0:1,'#163f3f35');shade.addColorStop(right?1:0,'#13223462');
  c.fillStyle=shade;c.fillRect(x,0,edge,H);
 };
 border(false);border(true);
 for(const [id,dx,y,w,h] of [
  ['buildings/cafe_blossom',-330,.33,304,301],['objects/flower_cart',-176,.57,142,136],
  ['objects/moon_lamp',-92,.76,57,117],['objects/moon_lamp',W+43,.52,64,132],
  ['objects/garden_bench',W+56,.68,170,108],['objects/lotus_pot',W+24,.72,82,108]
 ]){
  const art=imageFor(id);if(!art)continue;
  c.beginPath();c.ellipse(dx+w*.5,H*y-h*.042,w*.46,h*.075,0,0,Math.PI*2);c.fillStyle='#3a220c4d';c.fill();
  c.drawImage(art,dx,H*y-h,w,h);
 }
 c.restore();
}
let last,layer;
export function landscape(s,cellSize=100,illustrated=false,focus=false){
 const scale=cellSize>118?Math.min(2,Math.sqrt(820/(s.width*s.height))):1;
 const key=[s.field==='garden'&&!!atlas('../salon/avenue'),!!atlas('tiles'),illustrated,focus,scale,s.field,s.width,s.height,s.boardChanges.bridge,s.boardChanges.gate].join();
 if(key===last)return layer;
 last=key;
 const region=district(s.field);
 const [base,path,flower,texture]=palette[region];
 const dark=['hunt','mine','keep','eclipse'].includes(region);
 layer=document.createElement('canvas');
 const W=s.width*100,H=s.height*100;
 layer.width=Math.round(W*scale);layer.height=Math.round(H*scale);
 const c=layer.getContext('2d');c.scale(layer.width/W,layer.height/H);c.imageSmoothingQuality='high';
 let seed=Object.keys(palette).indexOf(region)+123+(Number(s.field.slice(4))||0);
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 function oval(x,y,w,h,fill,angle=0){
  c.fillStyle=fill;c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fill();
 }
 const stroke=(color,w)=>{c.strokeStyle=color;c.lineWidth=w;c.stroke()};
 function ring(r,color,w){c.beginPath();c.arc(0,0,r,0,Math.PI*2);stroke(color,w)}
 function art(k,x,y,w,h,cut=1){
  const img=imageFor(k);if(!img)return;
  c.drawImage(img,0,0,img.width,img.height*cut,x-w/2,y-h/2,w,h);
 }
 const lawn=['garden','hill'].includes(region);
 if(!illustrated){
 c.fillStyle=base;c.fillRect(0,0,W,H);
 meadow(c,s);
 if(lawn){
  c.fillStyle=region==='garden'?'#35796655':'#a5773c48';c.fillRect(0,0,W,H);
 }

 c.save();c.globalAlpha=dark?.61:lawn?.15:.38;c.globalCompositeOperation=dark?'source-over':'soft-light';
 for(let x=0;x<W;x+=600)for(let y=0;y<H;y+=600)art('tiles/hunt_'+texture,x+300,y+300,600,600);
 c.restore();
 // 겹색으로 굴곡진 흙길과 돌 틈을 연결한다.
 const road=y=>W*(.49+Math.sin(y/H*6.28+seed0)*.12);
 const seed0=rnd()*5;
 for(let j=0;j<6;j++){
  c.beginPath();for(let y=-40;y<H+40;y+=14)c.lineTo(road(y)+rnd()*12,y);
  stroke(path+'20',240-j*28);
 }
 // 돌 사이가 길의 곡선을 따라가도록 한 줄씩 반 칸 엇갈리게 깐다.
 // 지형 소품의 난수 순서와 판정에는 영향을 주지 않는다.
 const groundSeed=seed;
 if(lawn||region==='keep'||region==='river'){
  const stones=dark?['#736684','#575875','#6b657f']:region==='river'?['#bdb398','#e7cfaa','#aeae9a']:['#e0c88e','#efdaa3','#e4bc89','#eed69f'];
  c.save();c.globalAlpha=lawn?.55:.46;
  for(let y=-36,row=0;y<H+32;y+=28,row++){
   for(let i=-2;i<=2;i++){
    const dx=(i+row%2*.5)*48;
    if(Math.abs(dx)>89||Math.abs(dx)>65&&rnd()<.34)continue;
    const x=road(y+14)+dx+4+rnd()*3;
    c.beginPath();c.roundRect(x-22,y+2,42+rnd()*5,22+rnd()*4,4+rnd()*7);
    c.fillStyle=stones[Math.floor(rnd()*stones.length)];c.fill();
    stroke(dark?'#21253b88':'#87512554',1.6);
    c.beginPath();c.moveTo(x-16,y+5);c.lineTo(x+14,y+5);stroke('#fff3d98c',1.6);
   }
  }
  c.restore();
 }
 if(lawn){
  const shade=c.createLinearGradient(0,0,W,0);
  for(const [at,col] of [[0,'#144b3c77'],[.17,'#1a482d19'],[.5,'#ffe7a300'],[.84,'#0e341321'],[1,'#23432b72']])shade.addColorStop(at,col);
  c.fillStyle=shade;c.fillRect(0,0,W,H);
  for(let j=0;j<40;j++){
   const x=j%2?rnd()*96:W-rnd()*96,y=rnd()*H;
   for(let k=0;k<13;k++){
    const a=rnd()*6.28,r=rnd()*27;
    oval(x+Math.cos(a)*r,y+Math.sin(a)*r,2.3,4.3,k%3?'#fff2cc94':flower+'b0',a);
   }
  }
 }
 seed=groundSeed;
 for(let i=0;i<W*H/(lawn?430:210);i++){
  const x=rnd()*W,y=rnd()*H,q=rnd();
  if(Math.abs(x-road(y))<85+rnd()*32){
   oval(x,y,1+q*6,1+q*3,q>.5?'#53382924':'#fff9d756',rnd());
   continue;
  }
  if(q<.08)oval(x,y,10+rnd()*60,12+rnd()*26,q<.04?'#142d3810':'#fff8bb11',rnd()*3);
  else if(q<.17)oval(x,y,1.6+rnd()*4,1.6,flower+'d0',rnd()*3);
  else for(let j=0;j<3;j++)oval(x+j*2,y,1,2+q*4,j===0?'#0b413033':'#fffbc339',(j-1)*.45);
 }
 }
 function canopy(x,y,r,blossom=false){
  oval(x+2,y+7,r*1.08,r*.76,'#142e3a44');
  const colors=blossom?['#995072','#cf7193','#efa2b3','#ffd6d5','#fff6df']:dark?['#182f40','#23504e','#39776d','#66a483','#afc87f']:['#153f43','#27664c','#489052','#85b54f','#c0d96e'];
  for(let i=0;i<5;i++){
   for(let j=0;j<33;j++){
    const a=rnd()*6.28,k=Math.sqrt(rnd())*r*(1-i*.13);
    oval(x+Math.cos(a)*k-i,y+Math.sin(a)*k*.67-i*r*.09,r*(.24-i*.035),r*(.17-i*.022),colors[i],a);
   }
  }
  for(let j=0;j<14;j++)oval(x+rnd()*r*1.5-r*.8,y+rnd()*r-r*.85,2.4,1.6,blossom?'#fffbe6':flower,rnd()*6);
 }
 function fence(){
  oval(0,19,49,19,'#2e272c55');
  const stone=region==='keep'||region==='mine';
  for(const [x,y,w,h] of [[-50,-10,100,11],[-50,8,100,10],...[-41,-13,15,39].map(x=>[x,-27,12,58])]){
   const g=c.createLinearGradient(x,y,x+(w>h?0:w),y+(w>h?h:0));
   (stone?['#c8b69d','#837b79','#474454']:['#ffdb94','#b16d3c','#623b31']).forEach((v,i)=>g.addColorStop(i/2,v));
   c.fillStyle=g;c.beginPath();c.roundRect(x,y,w,h,2);c.fill();stroke('#4d3433',2);
   if(w<h){oval(x+6,y,6,3,'#f8d699');oval(x+6,-6,2,2,'#492f38');oval(x+6,12,2,2,'#492f38')}
  }
  for(let j=0;j<22;j++)oval(-48+rnd()*96,21+rnd()*10,2,7,j%2?'#668242':'#afc468',rnd()*2-1);
  for(let i=0;i<8;i++)oval(-43+rnd()*82,18+rnd()*8,3,2,flower);
 }
 // 경사면은 작은 점토층을 쌓고 경계에 풀과 자갈을 흩뿌린다.
 function outcrop(){
  oval(2,19,45,20,'#1a31394d');
  for(const [x,y,r] of [[-14,3,24],[19,14,22],[-1,-10,29]]){
   const edge=Array.from({length:17},(_,i)=>{
    const a=i*6.283/17,d=r*(.83+.23*rnd());
    return [x+d*Math.cos(a),y+d*.58*Math.sin(a)];
   });
   for(let j=22;j>=0;j--){
    c.beginPath();
    for(const [px,py] of edge)c.lineTo(px+j*.12,py+j);
    c.closePath();c.fillStyle=j===0?'#a1aa63':j===1?'#d9cc83':j%7===0?'#665f4d':['#504e42','#7c7159','#9d8862','#bea379'][Math.floor((22-j)/6)];
    c.fill();
   }
   for(let i=0;i<32;i++){
    const angle=rnd()*6.28,d=rnd()*r*.8;
    oval(x+d*Math.cos(angle),y+d*.54*Math.sin(angle),rnd()*4,1.2,i%3?'#d5c67d':'#698346');
   }
   for(const [px,py] of edge)if(py>y&&rnd()<.72){
    oval(px,py+4,2,7,'#6b8b40',rnd()*.6);
    oval(px+3,py+1,2,6,'#adb851',-.4);
   }
  }
 }
 function shrine(){
  const g=c.createRadialGradient(0,0,0,0,0,50);
  g.addColorStop(0,'#e7fff4');g.addColorStop(.5,'#30cdbd');g.addColorStop(1,'#156c79bb');
  oval(0,0,46,46,g);ring(45,'#fff3b9',2.8);ring(39,'#dcfff4',1.5);
  for(let j=0;j<8;j++){
   c.rotate(Math.PI/4);c.beginPath();c.moveTo(0,-38);c.quadraticCurveTo(18,-24,0,-17);c.quadraticCurveTo(-18,-24,0,-38);stroke('#fff6c3',1.6);
  }
  c.fillStyle='#185e65';c.fillRect(-4,-14,8,28);c.fillRect(-14,-4,28,8);
 }
 function water(t){
  const g=c.createLinearGradient(0,-50,0,50);
  ['#62745a','#7bd6cb','#2b849b','#43a9ae','#a5e9d2','#697852'].forEach((v,i)=>g.addColorStop([0,.08,.34,.79,.94,1][i],v));
  c.fillStyle=g;c.fillRect(-50,-50,100,100);
  for(let i=0;i<48;i++)oval(rnd()*90-45,rnd()*96-48,rnd()*7,.8,'#cffffca8');
  if(t==='~'){
   for(let i=0;i<6;i++)oval(-41+rnd()*78,-42+rnd()*76,8+rnd()*6,7,i%2?'#529674':'#85b76a');
   if(rnd()>.4)art('crops/dew-2',0,-9,43,36,.72);
  }else if(t==='g'||t==='x'){if(t==='g')fence()}
  else{
   for(let j=0;j<6;j++){
    c.fillStyle=t==='v'?'#638542':j%2?'#d7c6aa':'#bfb199';
    c.beginPath();c.roundRect(-36,-50+j*16.7,72,16,3);c.fill();stroke('#685949',1.4);
   }
   for(const x of [-35,35]){
    c.fillStyle=t==='v'?'#426f36':'#74503b';c.fillRect(x-4,-50,8,100);
    for(let i=-40;i<=40;i+=20)oval(x,i,6,5,t==='v'?'#ffb9ba':'#d7995b');
   }
  }
 }
 for(const [p] of Object.entries(s.board)){
  const {x,y}=xy(p),t=tile(s,p);
  c.save();c.translate(x*100+50,y*100+50);
  const icon={'#':0,h:1,r:2,f:3,m:4,v:5,b:6,g:7,w:14}[t];
  if(icon!=null&&atlas('tiles')){
   if('bvg'.includes(t))water('~');
   prop(c,icon,0,0,t==='#'?102:96);
   c.restore();continue;
  }
  if(t==='#')fence();
  if(t==='m')shrine();
  if('~bvxg'.includes(t))water(t);
  if(t==='w'){
   oval(0,3,48,41,'#423236aa');
   for(let j=0;j<26;j++)oval(-35+rnd()*70,-33+rnd()*66,9+rnd()*6,4,j%4?'#644859':'#c99a8f');
   art('crops/rice-2',-23,6,40,63,.78);
  }
  if(t==='h'&&!['mine','eclipse'].includes(region))outcrop();
  else if(t==='h'){
   oval(1,27,45,13,'#22384970');
   c.filter=region==='eclipse'?'none':'saturate(.38) sepia(.4) brightness(1.5)';
   art('objects/hunt_obsidian',0,-2,101,96);
   c.filter='none';
  }
  if(t==='r'||t==='f'){
   canopy(15,6,30);canopy(-18,11,26);
   if(t==='f')art('objects/bamboo',0,-7,94,88,.73);
   else art('crops/tea-2',-6,2,88,74,.79);
  }
  if(!lawn&&(x===0||x===s.width-1||y===0||y===s.height-1)&&t==='.'&&rnd()>.45)canopy(x===0?-27:27,5,40,!dark&&rnd()>.5);
  c.restore();
 }
 if(illustrated)c.globalAlpha=focus?.78:.43;
 grid(c,s.width,s.height);
 return layer;
}
