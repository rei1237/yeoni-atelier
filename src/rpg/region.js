// 지역별로 높이와 해안을 바꾸는 양피지 지도. 그림의 좌표계는 1000 × 660이다.
export function drawRegion(canvas,zone,points){
 const ctx=canvas.getContext('2d');
 const scale=innerWidth>=1200?3:2;
 canvas.width=1000*scale;canvas.height=660*scale;
 ctx.scale(scale,scale);
 const color=[
 ['#9cc077','#e8d890','#546e49','#649991','#ffd4c6'],
 ['#95b99a','#ead6a3','#385f59','#4a8898','#efd9e8'],
 ['#819973','#ccba8e','#4c604d','#568485','#f8efda'],
 ['#ab8981','#dcbf96','#494457','#535776','#d8a6ae']
 ][zone];
 let state=300+zone;
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const circle=(x,y,r,col)=>{ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,r,0,6.284);ctx.fill()};
 const line=(d,col,w)=>{ctx.lineWidth=w;ctx.strokeStyle=col;ctx.stroke(new Path2D(d))};
 const gradient=ctx.createLinearGradient(0,0,800,730);
 gradient.addColorStop(0,color[3]);gradient.addColorStop(.54,'#bcd8c6');gradient.addColorStop(1,color[3]);
 ctx.fillStyle=gradient;ctx.fillRect(0,0,1000,660);
 const coast=new Path2D();
 for(let i=0;i<=480;i++){
  const t=i*Math.PI/240,k=1.13+.11*Math.sin(7*t+zone)+.068*Math.cos(t*13)+.035*Math.cos(t*36+zone)+random()*.02;
  coast.lineTo(500+492*Math.cos(t)*k,330+300*Math.sin(t)*k);
 }
 coast.closePath();ctx.save();
 for(let i=4;i>0;i--){ctx.strokeStyle='#fff2bc73';ctx.lineWidth=i*10;ctx.stroke(coast)}
 ctx.clip(coast);ctx.fillStyle=color[1];ctx.fillRect(0,0,1000,660);
 for(let j=0;j<1550;j++){
  const x=random()*1000,y=random()*660,r=14+random()*100;
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  const tint=random()<.65?color[0]:random()<.5?color[1]:color[2];
  g.addColorStop(0,tint+'67');g.addColorStop(1,tint+'00');circle(x,y,r,g);
 }
 const water=[
 'M-10 505Q260 545 340 447T670 397T1030 315',
 'M245 -30Q220 190 440 245T525 515T658 700M-20 291Q307 393 420 305T1090 440',
 'M660 -20Q570 175 722 327T505 655',
 'M-30 331Q109 378 270 510T786 490T1030 375'
 ][zone];
 for(const [w,col] of [[32,'#f6e8bf'],[26,color[3]],[16,'#87c2bb'],[2,'#deeee1aa']])line(water,col,w*(zone===1?2:.7));
 for(let i=0;i<34;i++){
  const x=random()*980,y=random()*620;
  for(let j=0;j<42;j++){
   const a=random()*6.28,r=60*Math.sqrt(random()),dx=x+Math.cos(a)*r,dy=y+Math.sin(a)*r*.6;
   circle(dx,dy,5,color[2]+'99');circle(dx-1,dy-3,4,zone===0&&i%3===2?color[4]:color[0]);circle(dx-2,dy-5,2,'#fff0b77a');
  }
 }
 for(let j=0;j<(zone===2?60:24);j++){
  const x=40+random()*920,y=(zone===2?100+random()*430:55+random()*135)+Math.sin(x/130)*50;
  ctx.save();ctx.translate(x,y);const r=.3+random()*.85;ctx.scale(r,r);
  const peak='M-55 32L-23 6L-18 -9L-11 -12L0 -36L23 3L29 5L48 31';
  ctx.fillStyle=color[1];ctx.fill(new Path2D(peak));line(peak,color[2],1.3);
  ctx.fillStyle=color[2]+'ad';ctx.fill(new Path2D('M0 -36L23 3L29 5L48 31L10 14L4 0L-9 14L0 -12Z'));
  ctx.fillStyle='#fff4d3';ctx.fill(new Path2D('M0 -36L10 -17L1 -23L-6 -14L-11 -12Z'));
  for(let k=0;k<8;k++)line('M'+(-8-k*3)+' '+k*2+'l-8 10',color[2]+'88',.7);
  ctx.restore();
 }
 if(zone===3)for(let i=0;i<5;i++){
  const x=235+i*130;ctx.fillStyle='#5a4b53';ctx.fillRect(x,236,28,62);ctx.fillRect(x,288,130,10);
  for(let j=0;j<4;j++)ctx.fillRect(x+j*8,229,5,10);
 }
 ctx.restore();
 for(let i=0;i<42000;i++)circle(random()*1000,random()*660,random()*1.4,i%2?'#382d3115':'#fffede25');
 // 일러스트가 늦게 도착하거나 실패해도 양피지 지도로 이동할 수 있다.
 const paper=new Image();
 paper.onload=()=>{
  if(!canvas.isConnected)return;
  ctx.drawImage(paper,0,0,1000,660);
  if(zone>1){ctx.fillStyle=zone===2?'#203c5159':'#281230aa';ctx.fillRect(0,0,1000,660)}
  route(ctx,points);
 };
 paper.src='assets/illustrated/guides/'+(['world-v2','tutorial-branches','tutorial-branches','world-v2'][zone])+'.webp';
 route(ctx,points);
}
function route(ctx,points){
 ctx.lineCap='round';
 for(let i=0;i<3;i++){
  const [x,y]=points[i],[u,v]=points[i+1];
  const road='M'+x*10+' '+y*6.6+' Q'+(x+u)*5+' '+((y+v)*3.3-49)+' '+u*10+' '+v*6.6;
  const path=new Path2D(road);
  ctx.strokeStyle='#352326aa';ctx.lineWidth=7;ctx.stroke(path);
  ctx.setLineDash([2,8]);ctx.strokeStyle='#ffdd94';ctx.lineWidth=4;ctx.stroke(path);ctx.setLineDash([]);
 }
}
