// 인물의 윤곽은 원본 그대로 둔다. 빛의 경계가 어깨에서 이마로 지나가며 아래쪽부터 새 모습을 드러낸다.
const tau=Math.PI*2;
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t)};
function leafStamp(){
 const stamp=document.createElement('canvas');stamp.width=96;stamp.height=200;
 const g=stamp.getContext('2d'),tint=g.createLinearGradient(0,0,48,200);
 tint.addColorStop(0,'#fff9ef');tint.addColorStop(.34,'#ffcad7');tint.addColorStop(.78,'#cd6289');tint.addColorStop(1,'#733e79');
 g.beginPath();g.moveTo(48,3);g.bezierCurveTo(10,55,-40,133,48,197);
 g.bezierCurveTo(128,143,80,66,48,3);g.fillStyle=tint;g.fill();
 g.strokeStyle='#ffeab9';g.lineWidth=2;g.stroke();
 g.strokeStyle='#fff4e888';
 for(const bend of [-25,0,25]){
  g.beginPath();g.moveTo(48,188);g.quadraticCurveTo(47+bend,114,48,14);g.stroke();
 }
 return stamp;
}
function star(g,x,y,r){
 g.save();g.translate(x,y);g.scale(r*.72,r);
 g.beginPath();g.moveTo(0,-1);
 for(let i=0;i<4;i++){g.quadraticCurveTo(.05,-.05,1,0);g.rotate(Math.PI/2)}
 g.fillStyle='#fff4c4';g.fill();g.restore();
}
export function bloomScene(g,lotus){
 const surface=document.createElement('canvas');surface.width=720;surface.height=900;
 const front=surface.getContext('2d');
 const leaf=lotus?leafStamp():null;
 const blush=lotus?'255,174,192':'255,207,124';
 const haze=g.createRadialGradient(360,446,50,360,446,352);
 haze.addColorStop(0,'#372845');haze.addColorStop(.72,'#1e1d40cc');haze.addColorStop(1,'#13163800');
 const fade=g.createLinearGradient(0,624,0,752);
 fade.addColorStop(0,'#fff');fade.addColorStop(1,'#fff0');
 return (t,actor,from,target)=>{
  const power=Math.sin(t*Math.PI),phase=smooth((t-.29)/.39),edge=790-740*phase;
  const veil=smooth(t/.16)*(1-smooth((t-.89)/.11));
  g.save();
  // 한 줄기 빛을 기준으로 나눠 그려 두 얼굴이 겹치지 않는다.
  if(phase===0)actor(from,1);
  else if(phase===1)actor(target,1);
  else{
  actor(from,1);
  const mask=g.createLinearGradient(0,edge-58,0,edge+58);
  mask.addColorStop(0,'#fff');mask.addColorStop(1,'#fff0');
  g.globalCompositeOperation='destination-in';g.fillStyle=mask;g.fillRect(0,0,720,900);
  g.globalCompositeOperation='source-over';
  front.clearRect(0,0,720,900);
  actor(target,1,1,front);
  front.globalCompositeOperation='destination-out';front.fillStyle=mask;front.fillRect(0,0,720,900);
  front.globalCompositeOperation='source-over';g.drawImage(surface,0,0);
  }
  g.globalCompositeOperation='destination-in';g.fillStyle=fade;g.fillRect(0,0,720,900);
  g.globalCompositeOperation='destination-over';g.fillStyle=haze;g.fillRect(0,0,720,900);
  g.strokeStyle=lotus?'#ffcfac':'#ffe395';
  for(const r of [265,272,298]){
   g.lineWidth=r===272?2:1;g.globalAlpha=veil*.68;
   g.beginPath();g.arc(360,420,r,0,tau);g.stroke();
  }
  for(let i=0;i<32;i++){
   const a=tau*i/32+t*.38;
   star(g,360+Math.cos(a)*285,420+Math.sin(a)*285,i%4?3:12);
  }
  if(!lotus){
   g.fillStyle='#ffdf91';g.globalAlpha=veil*.87;
   g.beginPath();g.arc(360,107,49,0,tau);g.arc(376,93,42,0,tau);g.fill('evenodd');
  }
  g.globalCompositeOperation='source-over';g.globalAlpha=veil;
  for(let i=0;i<34;i++){
   const a=i*2.39996+t*(1+i%3),f=(i*.618+t*.78)%1;
   const x=360+(197+(i%5)*26)*Math.cos(a),y=794-720*f;
   g.globalAlpha=veil*Math.sin(f*Math.PI);
   if(lotus&&i%3===0){
    g.save();g.translate(x,y);g.rotate(a*2);g.scale(Math.cos(a),1);
    g.drawImage(leaf,-9,-20,18,40);g.restore();
   }else star(g,x,y,2+(i%5)*1.6);
  }
  if(lotus)for(let row=0;row<2;row++)for(let i=-4;i<=4;i++){
   const spread=(i+row*.5)/4.5,open=smooth((t-.06-Math.abs(spread)*.11)/.5);
   g.save();g.globalAlpha=veil*(row?.96:.76);
   g.translate(360+spread*95*open,757+row*22-30*open);
   g.rotate(spread*(.42+open*1.14));
   const h=(row?94:158)*(.42+.58*open)*(1+.22*Math.abs(spread));
   g.drawImage(leaf,-h*.32,-h,h*.64,h);g.restore();
  }
  g.globalCompositeOperation='lighter';
  const beam=Math.sin(Math.PI*phase);
  if(beam>0){
   g.globalAlpha=beam;
   g.save();g.translate(360,edge);g.scale(1,.36);
   const light=g.createRadialGradient(0,0,1,0,0,310);
   for(const [k,v] of [[0,.9],[.38,.67],[.75,.15],[1,0]])light.addColorStop(k,'rgba('+blush+','+v+')');
   g.fillStyle=light;g.fillRect(-310,-310,620,620);g.restore();
   for(let i=0;i<16;i++)star(g,90+36*i,edge+Math.sin(i*53+t*18)*25,5+i%4*4);
  }
  g.globalAlpha=power*.66;g.strokeStyle='#ffdeac';
  for(let i=0;i<3;i++){
   const a=t*7+i*2.1;
   g.beginPath();g.ellipse(360,693,241+i*25,33+i*9,0,a,a+3.8);g.stroke();
   star(g,360+(241+i*25)*Math.cos(a),693+(33+i*9)*Math.sin(a),9);
  }
  g.globalCompositeOperation='destination-in';g.globalAlpha=1;
  const rim=g.createLinearGradient(0,0,720,0);
  for(const [k,v] of [[0,0],[.09,1],[.91,1],[1,0]])rim.addColorStop(k,'rgba(255,255,255,'+v+')');
  g.fillStyle=rim;g.fillRect(0,0,720,900);g.restore();
 };
}
