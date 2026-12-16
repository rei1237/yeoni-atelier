import {group,path,line,shade,wash,oval,star,jewel,glow,sides,ink,gold,light,sin,cos,tau} from './ink.mjs';

const dark='#1b112b',lilac='#c396ff',blue='#9bebff';
const amethyst=(x,y,r)=>shade(x,y,r,'#bf92eb','#7b4ca9','#3b225e','#201233');
const night=(x,y,r)=>shade(x,y,r,'#77649b','#40345e','#211a3a','#140d27');
function crystal(x,y,r,color=lilac,edge=gold){
 group(x,y,0,()=>{
  path('M0 -17L10 -3L8 8L0 16L-9 5L-9 -5Z',wash(-15,16,'#fff6fa',color,'#592d86',color),edge,1.4);
  path('M0 -15L5 0L0 13L-5 0Z',color,null);
  path('M0 -13L-5 0L-9 -4Z M1 13L8 6L8 -1Z','#fffefaad',null);
  star(-1,-1,3.7,'white');
 },r/16,r/16);
}
function plume(x,y,tilt,len,w,pigment){
 group(x,y,tilt,()=>{
  path('M0 1Q-1.2 .56 -.72 -.21 Q-.56 .18 -.4 .12 C-.63 -.48 .39 -.53 .1 -1 C.88 -.46 .28 -.26 .59 .08Q.74 .05 .86 -.26Q1.08 .7 0 1',wash(-1,1,'#ad82df66',pigment,'#20102f'),null);
  path('M.03 .7Q-.6 .24 .02 -.06 Q.32 -.16 .18 -.44Q.84 .17 .03 .7','#efd6ff5e',null);
 },w,len);
}
function hand(m){
 const {side,back,id,walk,a,pre,thrust,recoil,fold,t}=m;
 const lord=id==='boss_lord',royal=id==='boss_hand'||lord,elite=id==='elite_hand'||lord;
 const ring=elite?'#e881ff':royal?'#ffc37d':'#b074fb';
 const dir=side?1:0,sign=back?-1:1;
 const aim=side?-.96:back?Math.PI:0;
 const pulse=.13*sin(a);
 if(lord)sides(()=>{
  for(let i=0;i<7;i++){
   const x=26+i*4.8+7*sin(a*.8+i*.34);
   const y=-90+i*10+9*sin(a+i*.5)+fold*19-pre*i*5+thrust*18;
   oval(x,y,i%2?3:5,7,null,'#dd93f8',2.2);
   if(i===6)crystal(x,y+8,10,'#f385ff');
  }
 });
 const at=m.strike?2.2*thrust+m.t:0;
 // 손목의 연기와 갑주, 네 손가락과 안으로 감기는 엄지를 순서대로 그린다.
 group(dir*10*thrust,-59+m.bob+fold*36+sign*thrust*8,aim+recoil*.34+fold*.56+pulse*.25,()=>{
  for(let j=-1;j<=1;j++)plume(j*14,-27+fold*13,j*.33+sin(a+j)*.13,(24+6*sin(a+j))*(1-fold*.32),16,'#60399e');
  path('M-24 -27 Q-12 -12 -29 3L-20 22Q0 37 21 22L30 6Q14 -10 26 -30Q3 -17 -24 -27',night(-10,-13,48),dark,2.3);
  if(royal||elite){
   path('M-27 -22L-30 -43L-13 -32L0 -51L14 -32L31 -43L26 -21L0 -10Z',wash(-48,-11,'#875d9e',dark,'#503575'),gold,1.7);
   line('M-22 -26L0 -16L21 -26',ring,2);crystal(0,-32,12,ring);
  }
  for(const j of [-1.5,-.5,.5,1.5]){
   const root=j*14,span=j*(.18+.27*pre-.16*thrust-.17*recoil);
   const bend=(lord?.65*pre-.17*thrust:0)+(walk?.35*sin(a+j):.13*sin(a+j*2))+.44*recoil+fold*.66;
   const len=(1-.14*Math.abs(j))*(1+thrust*.28-.21*pre);
   group(root,7-Math.abs(j)*2,-span+bend*.4,()=>{
    path('M-9 -2Q-7 -16 6 -7Q12 -2 7 19L-5 19Q-11 7 -9 -2',amethyst(-2,-5,24),dark,1.7);
    if(elite||royal)line('M-8 7Q0 11 9 6',gold,2.2);
    group(1,16,bend+.2-thrust*.28,()=>{
     path('M-8 -1Q-1 -9 7 -2Q14 19 -4 34Q1 14 -9 8Z',wash(-5,34,royal?'#f3e6ff':lilac,'#6b469b',dark,'#ba78f9'),dark,1.8);
     line('M-6 0Q3 -2 4 13',lilac,1.1);
    });
   },1,len);
  }
  group(-25,4,.72+.26*thrust-.64*fold,()=>{
   path('M-6 -6 C-21 2 -14 26 8 30 Q-1 15 7 8L8 -2Z',amethyst(2,0,24),dark,2);
   line('M-11 8L2 11',ring,1.7);
  });
  if(back){
   for(let j=-1;j<=1;j++)line(`M${j*7} -16L${j*13} 3`,ring,2);
   crystal(0,-6,8,ring,ink);
  }else{
   glow(0,-2,23+at,ring);crystal(0,-2,17+2*sin(a)+at,ring,elite?gold:lilac);
  }
 });
}
function wing(m,isClock,j,reach,color){
 const {fold,recoil,walk,pre,thrust,side,a}=m;
 const stroke=walk?sin(a+j*.08):.13*cos(a);
 const angle=fold*.99+recoil*.61+thrust*.38-pre*.83+stroke*.7;
 const trail=cos(a+j*.08)*.29;
 group(0,0,angle,()=>{
  if(isClock){
   for(let i=0;i<5;i++)group(1,0,i*.216-.31+trail*i*.12,()=>{
    const blade=50-3*i+cos(a+i)*2;
    path(`M0 4Q18 -21 ${blade} -6Q32 3 25 10Q8 10 0 4`,wash(-13,9,'#80708f','#3b3455','#1c1930'),dark,1.3);
    line(`M10 3Q24 -4 ${blade-7} -6`,'#bd895b',.9);
   });
  }else{
   path('M-2 4Q10 -24 30 -23L37 -30L37 -22Q52 -19 61 -2 Q45 -7 46 10 Q29 3 28 21Q13 12 8 22Z',shade(25,0,40,'#ad77be','#664980','#302247'),dark,2.3);
   line('M0 4Q13 -21 34 -22Q26 -8 28 20M34 -22Q46 -11 46 9',dark,2.1);
   line('M6 -4Q20 -24 31 -20L36 -25',color,1);
  }
 },reach,1-fold*.35);
}
function flyer(m,clock){
 const {id,side,back,fold,pre,thrust,recoil,a,t}=m;
 const boss=id==='boss_clock';
 const col=clock?gold:blue;
 const lift=m.walk?8*cos(a):2*sin(a);
 group(side?11*thrust-6*recoil:0,-65+lift+fold*20+m.bob,fold*.64+recoil*.24+thrust*.17,()=>{
  function wings(i){group(i*11,0,0,()=>wing(m,clock,i,side?(i===1?.41:.94):.88,col),i,1)}
  wings(-1);wings(1);
  if(clock){
   group(0,17,.44*sin(a)-pre*.5+thrust*.62,()=>{
    line('M0 0V26',gold,2);jewel(0,27,4);star(0,27,3);
   });
   oval(0,-24,9,8,null,'#af7a50',3);
   group(0,0,0,()=>{
    oval(0,0,24,29,shade(-7,-6,33,light,'#d19148','#563148'),ink,2);
    oval(0,0,20,25,night(-2,-7,29),gold,1);
    for(let i=0;i<12;i++)group(0,0,i*tau/12,()=>line('M0 -19V-15',gold,1.5));
    if(back)crystal(0,0,12,blue);
    else{
     group(0,0,a*.5+pre*2+thrust*3,()=>line('M0 -17V3',light,2.5));
     group(0,0,.9+t*.54,()=>line('M0 -12V3',gold,2.7));
     jewel(0,0,3.4,light);
    }
    if(boss)sides(()=>path('M9 -19L27 -31L18 -12L30 -9L21 -4',wash(-31,-12,light,'#a86c3e'),ink));
   },side?.57:1,1);
  }else{
   path('M-10 4Q-23 20 -12 25L-8 22L0 34L8 22L13 25Q23 12 10 4',night(0,10,22));
   oval(0,-2,22,23,night(0,-16,31),dark,2);
   sides(()=>{
    group(14,-12,.37+pre*.29+fold*.52,()=>{
     path('M-8 -1Q-16 -20 6 -32Q4 -20 11 -16Q14 -2 3 4',night(-5,-7,28));
     if(!back)path('M-5 -1Q-11 -16 3 -24Q2 -13 6 -8L3 -1Z','#99638a',null);
    });
   });
   if(!back)group(side?10:0,0,0,()=>{
    for(const i of side?[1]:[-1,1]){
     if(fold>.38||recoil>.5)line(`M${i*4} 2l${i*9} 2`,col,2.3);
     else{oval(i*8,-2,5,7,col,dark,1.5,i*.38);oval(i*8,-2,2,4,ink);oval(i*8+1,-4,1,1,'white')}
    }
    oval(0,9,6,3+4*thrust,ink);
    path('M-5 8L-2 12L-1 8M2 8L3 12L5 8','#fff6e1',null);
   });
   jewel(0,-16,4.6,'#935cce');
  }
 });
}
function elemental(m){
 const {id,walk,side,back,a,thrust,pre,recoil,fold}=m;
 const slime=id.endsWith('blob'),bomb=id==='moon_bomber',boss=id.startsWith('boss');
 const hop=walk?Math.max(0,sin(a)):0;
 const color=slime?'#ffbd68':bomb?'#ff8e3e':'#e2a9ff';
 const b=slime?41:32,h=(slime?33:35)+8*hop-10*pre+8*thrust-19*fold;
 const w=b+6*pre-3*hop+5*fold+(slime&&walk?1.1*cos(a):0);
 const shift=(side?1:0)*(9*thrust-6*recoil)-fold*5;
 group(shift,-h-7-(slime?10*hop:9+6*cos(a))+fold*7,recoil*.3+fold*.2,()=>{
  if(!slime){
   const sideBias=side?-1:1;
   for(let i=-1;i<=1;i++){
    const arc=sin(a-i*.7);
    const lean=sideBias*(side?.76:.3)+arc*.28+i*.31;
    plume(i*13,-28,lean,(32+7*arc+10*pre)*(1-.61*fold),18,bomb?'#ff7d27':'#9553dc');
   }
  }
  if(slime||bomb)for(const i of [-1,1]){
   oval(i*(w-15)+(side?i*12*cos(a):0),h+2-(1+i*sin(a))*4,12,8,slime?'#9876c2':'#511860',ink);
  }
  if(bomb)sides(()=>path('M10 -20L22 -47Q38 -42 28 -9',amethyst(28,-37,26),dark,2));
  const shell=slime?shade(-15,-12,56,'#ffe2fe','#d2b6f7','#9674cb','#573180'):amethyst(-7,-14,56);
  path(`M${-w} 5C${-w-4} ${-h*.55} ${-w*.6} ${-h} 0 ${-h}S${w+6} ${-h/2} ${w} 5 Q${w} ${h+2} 0 ${h}Q${-w} ${h+1} ${-w} 5Z`,shell,dark,2);
  oval(-w*.44,-h*.63,9,3.8,'#fff3ffbd',null,1,-.55);oval(-w*.71,-h*.36,2.7,2.5,'#fffaff99');
  if(!back&&(slime||bomb)){
   for(const i of side?[1]:[-1,1]){
    const x=side?w*.59:i*w*.44;
    if(recoil>.6||fold>.3){line(`M${x-6} 3l11 -3`,ink,2.6);continue}
    oval(x,2,5.9,9.3,wash(-8,11,ink,'#b94624',color),ink,1.3,i*thrust*.38);
    star(x,4,3.8,light);oval(x-1,-2,2.6,2.7,'white');
   }
   oval(side?w*.88:0,8,2.3+thrust*3,1.7+thrust*5,ink);
  }else if(!slime){
   const x=back?0:side?15:0;
   glow(x,1,25+thrust*7,color);
   if(back)crystal(x,0,9,lilac,ink);
   else{
    oval(x,0,14,15,shade(x,0,16,light,lilac,'#6628a5'));
    path(`M${x-4} -13Q${x-15} 6 ${x+12} 4Q${x-4} 25 ${x-14} 2Q${x-15} -8 ${x-4} -13`,'#fff5d8',null);
   }
  }
  if(boss){
   path(`M-23 ${-h+5}L-28 ${-h-16}L-10 ${-h-8}L0 ${-h-23}L12 ${-h-7}L25 ${-h-15}L21 ${-h+4}Q0 ${-h+12} -23 ${-h+5}`,night(0,-h,23),gold,1.4);
   crystal(0,-h,10,color);
  }
 });
}
function bloom(m){
 const {id,a,walk,side,back,pre,thrust,recoil,fold,down}=m;
 const thorn=id==='shade_thorn'||id==='boss_thorn',lord=id.startsWith('boss_');
 const col=thorn?'#ec3c79':'#ae65ff';
 group(side?thrust*9:0,-65+fold*35+m.bob+5*sin(a),-.16*recoil+.18*fold,()=>{
  const arms=thorn?8:6;
  for(let j=0;j<arms;j++){
   const r=j*tau/arms;
   const curl=sin(a+r)*.32+pre*.8-.66*thrust+fold*.8;
   const length=1+thrust*.2-.31*fold+.095*cos(a+r);
   group(0,0,r+sin(a)*.1+thrust*.4,()=>{
    group(0,0,curl*.25,()=>{
     path('M-10 -6C-11 -30 1 -33 -6 -48Q11 -43 9 -12',wash(-44,-6,col,ink,'#120d21'),ink,1.6);
     group(0,-35,curl,()=>{
      path('M-5 4Q-7 -7 -17 -6Q-4 -13 -9 -31Q8 -19 4 -2L14 -2L4 6',wash(-35,4,col,dark),dark,1.4);
      line('M-8 -27Q-4 -17 -2 -14',col,1.4);
     });
    },1,length);
   },side?.76:1,1);
  }
  for(let j=0;j<5;j++){
   const r=j*tau/5;
   group(0,0,r-pre*.42+fold*.72,()=>{
    path('M-12 0Q-30 -24 -1 -41Q25 -22 9 1',shade(-5,-25,24,thorn?'#92234e':'#693690',ink,dark),col,.85);
   },.96,1+thrust*.2);
  }
  if(lord){
   for(let j=0;j<6;j++)group(0,0,j*tau/6+(down?a*.3:a),()=>crystal(0,-61+fold*20,8,col,col));
  }
  group(side?10:0,0,0,()=>{
   oval(0,0,26,26,night(-4,-9,30),col,1.5);
   glow(0,0,pre*14+33,col);
   if(back||thorn)crystal(0,0,back?10:18,col,back?dark:light);
   else{
    const h=Math.max(1,13-12*fold-9*recoil+pre*5);
    path(`M-23 0Q0 ${-2*h} 23 0Q0 ${2*h} -23 0`,wash(-h,h,col,'#ffe3ff',col),dark,1.8);
    oval(0,0,4,h,dark);star(-4,-h*.35,3.6,'white');
   }
  },side?.65:1,1);
 });
}
export function shadeBeast(m){
 const {id,pre,thrust,fold,recoil,a,down,hit,side}=m;
 const boss=id.startsWith('boss_'),kind=id.split('_').at(-1);
 const pigment=kind==='thorn'?'#ff6592':kind==='clock'||id==='moon_bomber'?gold:lilac;
 if(boss)group(0,-63+fold*37,sin(a)*.15+pre*.36,()=>{
  const n=kind==='clock'?12:6;
  for(let i=0;i<n;i++)group(0,0,i*tau/n,()=>{
   const r=68+pre*4-thrust*8-28*fold;
   line(`M${-148/n} ${-r+4}Q0 ${-r-3} ${148/n} ${-r+4}`,pigment,1.15);
   if(i%2===0)star(0,-r,5,pigment);
  });
 });
 if(['hand','lord'].includes(kind))hand(m);
 else if(['bat','clock'].includes(kind))flyer(m,kind==='clock');
 else if(['fragment','core','thorn'].includes(kind))bloom(m);
 else elemental(m);
 if(hit||down){
  for(let j=0;j<5;j++){
   const r=j*1.256+recoil*.28;
   const k=27+recoil*22+fold*20;
   star(k*cos(r),-53+sin(r)*k,2+recoil*4,pigment,r);
  }
 }
 if(m.strike&&pre>.2)star(side?42:7,-63,6*pre,light);
}
