// 원정 전용 측면·등·소멸 원화. 160px 셀의 발끝에서 위로 54px가 몸 중심이다.
// 정면은 기존 시트를 쓴다. 좌우는 같은 측면을 반전하고, 등은 앞쪽 장식을 그리지 않는다.
const ink='#251738',rim='#b797fc',gold='#f1bf68';
const tau=2*Math.PI;

export function foePose(row,i){
 const dir=row%4,action=Math.floor(row/4),t=i/7;
 const strike=action===0?[0,-.12,-.25,.35,1,.78,.3,0][i]:0;
 const hurt=action===1?Math.sin(t*tau)*(1-t):0;
 const fall=action===2?t:0;
 const step=action===3?Math.sin(i*Math.PI/2):0;
 return {dir,side:dir===1||dir===2,back:dir===3,strike,hurt,fall,step,
  flap:action===3?[.35,1,.3,-.65][i]:strike-.65*hurt-1.4*fall};
}

function brush(c){
 c.lineJoin=c.lineCap='round';
 function paint(path,fill,stroke,width=2){
  if(fill){c.fillStyle=fill;c.fill(path)}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(path)}
 }
 const shape=(d,fill,stroke=ink,width)=>paint(new Path2D(d),fill,stroke,width);
 const line=(d,color,width)=>shape(d,null,color,width);
 function oval(x,y,w,h,fill,stroke,angle=0,width){
  const p=new Path2D();p.ellipse(x,y,w,h,angle,0,tau);paint(p,fill,stroke,width);
 }
 function silk(x,y,r,...colors){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
  return g;
 }
 function part(x,y,turn,sx,sy,draw){
  c.save();c.translate(x,y);c.rotate(turn);c.scale(sx,sy);draw();c.restore();
 }
 return {shape,line,oval,silk,part};
}

function drop({shape,oval,line,silk,part},{side,step,strike,fall,hurt}){
 const gel=silk(-12,-17,60,'#f1deff','#bf98ef','#8f64c9','#f3c4ff');
 for(const k of [-1,1])oval(k*(21+step*6),39-step*k*4,13,6,gel,'#704ca4');
 part(0,36,0,1+fall*.36,.99-.55*fall-.13*strike+.06*hurt,()=>{
  shape(side?'M-41 -8 Q-55 -21 -59 -54 Q-45 -43 -30 -54 C11 -103 45 -60 46 -25 C48 11 -37 11 -41 -8Z':
   'M-43 -15 C-64 -23 -42 -30 -38 -45 C-26 -87 22 -88 38 -47 Q42 -34 48 -28 Q56 -17 43 -15 C36 5 -36 6 -43 -15Z',
   silk(-17,-59,71,'#fff7ff','#cca6fd','#a57cdd','#eac2ff'),'#7753a7');
  line('M-27 -54 Q-15 -73 6 -68 M-33 -44 L-31 -47 M-31 -10 Q-14 -1 6 -5','#fff5ffbd',3);
  if(side){
   oval(30,-35,8,11,silk(30,-30,13,'#fffac5','#ffb454','#60213d'), '#764056');
   oval(27,-39,2,3,'white');line('M39 -26 Q41 -23 43 -26','#6c416b');
  }else{
   for(const [x,y,r] of [[16,-31,6],[6,-23,3],[24,-43,2],[-21,-16,4]])
    oval(x,y,r,r,'#854ab72e','#fff7ff9e',0,1.5);
  }
 });
}

function flyer({shape,line,oval,silk,part},{side,flap,strike,step,fall,back},clock){
 const edge=clock?'#997351':'#574279',coat=silk(-7,-15,44,'#8175ac','#37335d','#181730');
 const wing=()=>{
  shape(clock?'M0 0 C16 -46 51 -47 63 -25 Q49 -30 56 -11 Q40 -25 46 5 Q30 -12 33 17 Q17 3 13 21Z':
   'M0 7 Q21 -51 59 -29 Q43 -28 50 2 Q32 -13 33 18 Q20 3 12 24Z',
   silk(28,-10,35,clock?'#665579':'#b577b4','#4b406d','#1c1a38'));
  line('M3 4 Q24 -31 51 -31 M5 3 Q29 -24 47 -1 M5 4 Q22 -7 31 14',edge,2.7);
  if(clock){oval(32,-24,5,6,ink,gold);line('M25 -20 Q35 -14 41 -27',gold,1)}
 };
 function wings(near){
  const k=near?-1:1;
  part(side?(near?-9:4):8*k,-4,-k*(flap*.54+.1),k*(side&&!near?.67:1),.96,wing);
 }
 wings(false);if(!side)wings(true);
 if(clock){
  part(0,24,step*.3+strike*.5,1,1,()=>{
   line('M0 0V25',gold,4);shape('M0 8L5 16L0 27L-5 16Z',gold);
  });
  oval(0,-30,6,7,null,gold);
  oval(0,0,side?14:24,26,silk(-10,-10,35,'#fbe6a6','#a77644','#553230'),ink);
  part(side?7:0,0,fall*2,side?.53:1,1,()=>{
   oval(0,0,19,21,'#382439',gold);
   for(let j=0;j<12;j++)part(0,0,j*tau/12,1,1,()=>line('M0 -19V-15',gold,3));
   if(back){
    oval(0,0,11,11,null,gold);oval(0,0,4,4,gold);
    line('M-6 -2 Q0 -10 6 -2 Q1 -1 0 6 Q-2 -2 -6 -2',gold);
   }else line('M-6 -10L0 0L9 -6',gold,3);
  });
 }else{
  shape('M-18 -4 Q-28 16 -10 31 L-4 26 L2 35 L8 26 L14 29 Q23 9 15 -6Z',coat);
  part(side?11:0,-7+strike*6,fall*.58,1,1,()=>{
   for(const k of [-1,1])part(k*(side?8:12),-7,k*.23,k,1,()=>{
    shape('M-9 3 Q-4 -9 5 -28 Q17 -1 6 8Z',coat);
    line('M-2 -4L5 -18L6 -6',back?'#796ba1':'#db86bd',3);
   });
   oval(0,0,20,17,coat,ink);
   if(side){
    shape('M4 -1 L18 -6 Q18 10 4 -1Z','#95faff');
    oval(13,-1,2,4,ink);line('M14 9L17 12L19 8','#fff');
   }else line('M-9 9L-3 14L0 11L5 15L11 9',rim);
  });
 }
 if(side)wings(true);
}

function shadow({shape,line,oval,silk,part},{side,back,strike,step,fall},moon){
 const haze=silk(0,-5,53,'#9a4ddd','#4c257f','#200f37','#0f0d25');
 const gem=(x,y,w,h)=>{
  oval(x,y,w,h,silk(x,y,h+3,'#fff','#dc8fff','#783fcf','#321652'),rim);
  if(!back)oval(x+2,y,2,h*.74,ink);
 };
 if(moon){
  for(const k of [-1,1])part(k*13,18,k*(.15+fall*.62),k,1,()=>{
   shape('M-13 0 Q-6 14 -8 27 L10 28 L7 17 L14 1Z',haze);
   shape('M7 -20 Q37 -18 31 4 Q40 16 23 20 Q28 12 16 8Z',haze);
   line('M22 -12L27 -3L21 1',rim);
  });
  oval(0,6,23,22,haze,ink);
  part(0,-13,-.12+fall,side?.7:1,1,()=>{
   oval(0,0,63,9,null,'#7f58ba',-.27,4);
   shape('M-10 -46 C-59 -19 -44 27 0 27 Q42 24 37 -16 C26 12 -29 16 -10 -46Z',haze,ink);
   line('M-23 -29L-30 -10L-18 -3L-25 9L-10 15 M20 19L29 8L24 4',rim,2.4);
   gem(side?21:0,-8,side?9:16,17);
  });
  return;
 }
 part(0,0,side?1.38:back?0:Math.PI,1,1,()=>{
  shape('M-22 2 Q-43 33 -19 41 Q-27 22 -10 25 C16 28 -3 57 28 50 C8 45 50 18 20 -4Z',haze,'#50306e');
  line('M0 13C-11 33 27 21 18 38 M-12 10Q-28 22 -23 30',rim);
  for(let j=-2;j<=2;j++)part(j*10,-6,.46*j*(1+strike*.4-fall*.6)+step*.11,1,(1-.11*Math.abs(j))*(1+strike*.23-fall*.7),()=>{
   shape('M-9 9 Q-15 -26 4 -46 Q2 -33 9 -21 L9 3Z',haze);
   line('M-7 -8L-5 -23L0 -34','#ab70ea');
  });
  oval(0,0,26,22,haze);
  if(back)line('M-18 -10L-8 4L0 -12L7 4L17 -10 M0 -10V14',rim,3);
  else gem(0,0,11,14);
 });
}

function scout({shape,line,oval,silk,part},{side,back,strike,fall,step},raid){
 const fur=silk(-7,-6,34,'#b7d5eb','#7195bb','#394d76');
 oval(side?-18:0,24,9,9,fur,ink);
 for(const k of [-1,1]){
  oval(k*(10+step*6),44+step*k*4,10,6,fur,ink);
  oval(k*(8+step*4),32,7,10,fur,ink);
 }
 oval(0,21,16,21,fur,ink);
 if(back)oval(0,26,8,8,'#b0c7df',ink);
 else oval(side?10:0,22,8,12,'#c2d3e4');
 for(const k of [-1,1])part(12*k,10,-k*.3-strike*1.2,1,1,()=>oval(0,9,6,12,fur,ink));
 if(raid){
  const hue={runner:'#e54749',guard:'#214584',porter:'#cc7925',signal:'#158582',lurker:'#416d34'}[raid];
  if(raid==='signal')part(-19,10,-.16,1,1,()=>{line('M0 24V-52','#764526',4);shape('M0 -52H-27L-21 -42L-27 -31H0Z',hue,'#ffdf89');oval(-11,-42,4,4,'#ffffdf')});
  if(raid==='lurker')shape('M-17 6L-28 34L0 26L28 34L17 6Z',hue);
  if(raid==='porter')part(side?-20:0,21,-.16,1,1,()=>{
   shape('M-14 -13Q-5 -19 14 -14L18 16H-17Z',silk(-6,-8,36,'#ffe2a6','#b26c35'));
   line('M-16 0H15M0 -15V15','#ffe4ae',3);
  });
  if(raid==='runner')shape('M0 9Q-18 16 -42 6L-36 16L-46 20Q-12 26 5 12Z',hue);
  shape('M-16 8Q0 15 16 8L14 18L0 28L-14 18Z',hue);
  if(raid==='guard')part(side?19:0,25,.12,1,1,()=>{
   shape('M-21 -12L0 -19L21 -12Q20 13 0 21Q-20 13 -21 -12Z',silk(-8,-9,36,'#7cbfec',hue),'#ffd494',3);
   shape('M0 -11L8 0L0 11L-8 0Z','#fff3c0','#d89048');
  });
 }
 part(side?5:0,-9,fall*.53+strike*.12,1,1,()=>{
  for(const k of [-1,1])part(k*9,-16,k*(.2+step*.15+fall*.44)-strike*.45,k,1,()=>{
   shape('M-5 0C-5 -49 41 -48 38 -22Q34 -14 27 -20Q15 -31 7 0Z',fur);
   line('M2 -6Q7 -37 26 -29',back?'#54759e':'#d996ae',5);
  });
  oval(0,0,27,24,fur,ink);
  line('M-9 -14L1 -10 M-7 -10L-5 -15 M-3 -8L-1 -13',ink,1.6);
  if(!back){
   for(const x of side?[15]:[-12,12]){
    oval(x,3,8,6,'#ecf0f5',ink);oval(x+2,4,2,3,ink);
    line('M'+(x-8)+' -2l16 1',ink,3);
   }
   part(side?20:0,13,0,1,1,()=>shape('M-4 -2H4L0 2Z M-2 3H2V7H-2Z','#fbc7c3'));
  }
 });
}

export function drawFoe(c,form,pose,raid){
 const {side,dir,fall,step,hurt,strike}=pose;
 c.save();c.translate(0,-54);
 if(dir===1)c.scale(-1,1);
 c.translate(side?strike*9-hurt*7:0,fall*26-Math.abs(step)*5+(dir===3?-1:1)*strike*5);
 c.rotate((side?.12*strike:0)-hurt*.23+(side?.65:.2)*fall);
 c.scale(1-.25*fall,1-.48*fall);
 if(form==='shade_bat')c.scale(.79,.82);
 if(form==='shade_blob')c.translate(0,7);
 const b=brush(c);
 switch(form){
  case 'shade_blob':drop(b,pose);break;
  case 'shade_bat':flyer(b,pose,false);break;
  case 'clock':flyer(b,pose,true);break;
  case 'shade_hand':shadow(b,pose,false);break;
  case 'heukwol_fragment':shadow(b,pose,true);break;
  case 'blue_rabbit':scout(b,pose,raid);break;
 }
 c.restore();
}
