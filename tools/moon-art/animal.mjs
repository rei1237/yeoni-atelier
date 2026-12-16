import {group,path,line,shade,wash,oval,star,jewel,glow,sides,ink,gold,light,milk,sin,cos} from './ink.mjs';

const plum='#5d3653',violet='#393256',rose='#e598a3';
const fur=(tiger,blue)=>tiger?['#5b5263','#352f44','#1e192d']:blue?['#a0bfdd','#6486b5','#394574']:['#fffef6','#fff1e0','#d2afbf'];
function crescent(x,y,r){
 group(x,y,-.28,()=>{
  path('M1 0.35 A1 1 0 1 1 -.28 -1 Q-.93 .49 1 .35',gold,'#6b4364',.075);
  line('M-.74 -.72 Q-1.53 .56 -.33 .81',light,.15);
 },r,r);
}
function cord(x,y,angle,silk=false){
 group(x,y,angle,()=>{
  line('M0 0Q-1 5 1 9',ink,2.2);line('M0 0Q-1 5 1 9',gold,.95);
  oval(0,4,2.5,2.6,light,ink,.9);
  path('M0 7 Q7 12 5 20 Q0 23 -5 20 Q-6 12 0 7',silk?'#ba2141':wash(7,21,'#754034','#ffda75','#ad512f'),ink,1.15);
  line('M-2 12L-3 19M1 14L1 20',silk?'#ff7a61':light,.9);
  oval(0,9,3,1.7,gold,ink,.7);
 });
}
function ear(m,tiger,shadeColor,x,y,tilt,reverse=false){
 group(x,y,tilt,()=>{
  if(tiger){
   oval(0,0,11,11,shadeColor[1],ink,2);
   if(!reverse)oval(0,0,7.5,7.5,wash(-6,7,rose,milk));
  }else{
   path('M-13 6 Q-9 -9 5 -21 Q9 -24 10 -19 Q14 -3 9 12',wash(-20,10,milk,'#e7cbd0'),plum,1.35);
   if(!reverse){
    path('M-9 3 Q0 -11 6 -17 Q10 -8 6 7 L4 1 L1 7 L0 1 L-4 5 L-4 1',wash(-18,5,'#de859a','#ffcaca'),null);
    line('M-6 4L-2 -3M1 1L5 -5','#fff4e1',1.2);
   }
  }
 });
}
function eye(m,tiger,x,y,lateral){
 const closed=m.fold>.39||m.recoil>.7||m.clip==='idle'&&m.i===3;
 group(x,y,(m.strike?-.12:.03),()=>{
  if(closed){
   line('M-8 3 Q-1 -1 9 2',ink,2.2);line('M5 2L9 4',ink,1);return;
  }
  path('M-9 -1 Q-8 8 1 7 Q8 6 9 -4 Q2 -5 -9 -1',milk,ink,1.15);
  oval(-.4,1.2,5.8,5.7,wash(-4,7,ink,tiger?'#b62238':'#77417e','#ffc55b'),ink,.85);
  oval(-.35,.8,2.4,4.1,ink);
  oval(-2.9,-1.7,1.7,1.6,'#fff');oval(2.2,4.1,.92,.88,light);
  path('M-10 -1Q-3 -1 12 -6L8 -2 Q1 -2 -9 1Z',ink,ink,.6);
  line('M-9 -4Q-2 -4 7 -8',tiger?milk:'#ad7e8d',tiger?2.8:1.1);
 },lateral?.84:1,1);
}
function hat(m){
 const wobble=sin(m.a+.5)*.08-m.recoil*.32+m.thrust*.3+m.fold*.75;
 const s=m.side?1:m.flip;
 group(0,0,0,()=>{
  path('M-42 8 Q-42 -19 -19 -35 C-1 -49 17 -36 28 -24 C12 -27 -10 -13 -38 12 Z',shade(-7,-29,35,'#484064','#231e3b','#110f21'),ink,1.8);
  path('M-42 8 Q-41 12 -20 9 L-29 -2Z','#6e4c83',ink,.95);
  line('M-41 9 Q-14 -16 11 -23 Q18 -25 27 -24',gold,1.45);
  line('M-36 -11Q-30 -23 -16 -32M-39 4Q-16 -16 -6 -18','#89729d',.75);
  crescent(-10,-22,6.5);
  for(const [x,y,r] of [[-26,-21,2.3],[7,-29,1.8],[2,-23,1],[-34,-6,1.7],[-17,-32,1.3]])star(x,y,r);
  cord(-41,4,wobble);
 },s,1);
}
function catHead(m,tiger,palette){
 const {side,back,fold,thrust,recoil}=m;
 const bend=.08*sin(m.a)+fold*.72+recoil*.46;
 const coat=shade(-7,-9,43,...palette);
 if(back){
  sides(()=>ear(m,tiger,palette,27,-18,.35+bend,true));
  path('M-38 7 Q-41 -26 -10 -28 C21 -35 41 -20 37 9 L41 16 L33 15 C28 29 -24 32 -34 16 L-40 17Z',coat,tiger?ink:plum);
  if(!tiger){
   path('M-39 4Q-39 -36 -6 -39C23 -42 40 -15 40 12Q17 21 -4 15Q-29 9 -39 4Z',shade(-8,-30,56,'#4a4069','#28223e','#171529'),ink);
   line('M-38 1Q8 22 39 9M-36 -2Q15 19 37 6',gold,.95);
   crescent(7,-4,8);star(-19,-16,4);star(18,-23,2);star(25,-3,2);
   cord(39,7,-.38+sin(m.a)*.15);
  }else{
   for(const i of [-1,0,1])path(`M${i*13-5} -22l5 17l6 -17`,ink,null);
   sides(()=>cord(33,-12,-.25,true));
  }
  return;
 }
 if(!side)ear(m,tiger,palette,-27,-15,-1.1-bend);
 else ear(m,tiger,palette,17,-16,.56+bend);
 const outline=side?'M-34 -3 C-33 -29 5 -35 24 -19 Q34 -11 34 2 L40 6 L37 11 Q35 24 10 24 Q-17 28 -28 17 L-36 18 L-32 10 L-39 11Z':'M-36 0 C-32 -31 -6 -33 15 -27 Q36 -21 36 4 L40 10 L35 10 L39 16 L32 15 L35 19 Q26 24 14 24 Q-13 29 -31 20 L-35 20 L-33 15 L-40 16 L-36 10 L-40 11Z';
 path(outline,coat,tiger?ink:'#683e57',1.6);
 if(tiger){
  path(side?'M1 11Q16 15 34 5 L40 7Q36 29 -19 23L-29 14Z':'M-36 10Q-18 16 0 7Q20 17 35 10L31 18Q0 33 -32 18Z',milk,null);
  path(side?'M-25 -9L-7 -3L-28 0M-23 2L-10 8L-27 9':'M-13 -24L-9 -12L-5 -22M7 -25L10 -13L15 -23',ink,null);
  jewel(side?23:0,-14,3,'#ed3654');
 }
 if(!tiger)hat(m);
 if(side)ear(m,tiger,palette,-1,-15,.08+bend);
 else ear(m,tiger,palette,26,-18,.24+bend);
 if(tiger)cord(side?-7:32,-10,-.15+sin(m.a)*.24,true);
 if(!side){
  sides(()=>{eye(m,tiger,16,3,false);oval(23,12,5,2,'#ff929449');
   line('M27 12l12 -2M28 15l11 2','#996c7f',.68)});
 }else{
  eye(m,tiger,22,1,true);oval(13,10,6,2,'#ff92884a');
  line('M10 10l-10 -2M10 13L-2 15','#996c7f',.7);
 }
 group(side?35:0,side?8:10,0,()=>{
  path('M-3 0Q0 -1.3 3 0L0 2.6Z','#e7959d',plum,.65);
  if(thrust>.7||recoil>.6)oval(0,5,2.7,2.4,'#933654',ink,.8);
  else line('M0 2L0 4L-3 5M0 4L2 5',plum,.85);
 });
}
function bunnyHead(m,uniform){
 const {side,back,recoil,fold,pre,thrust,a}=m;
 const rim='#202037';
 const moving=m.walk?sin(a-.5)*.19:sin(a)*.06;
 for(const i of [-1,1]){
  const bent=(m.id==='rabbit_scout'?i===1:i===-1);
  const base=(bent?.94:.31)+moving*i+fold*.85+pre*.21+recoil*.38;
  group(i*(side?9:13),-18,side?-(bent?1.29:.26)-moving*.75-.89*thrust-.41*fold:i*base,()=>{
   path('M-6 5Q-12 -28 -3 -39C7 -54 13 -29 8 -12L7 3',wash(-44,6,'#aecbe9','#708ebd','#4b5e8d'),rim,2);
   if(!back)path('M-3 -1Q-7 -29 -1 -34Q7 -37 4 -8L4 0',wash(-34,-2,'#92546e','#d29cb4'),null);
   if(bent)group(0,-36,(side?-1:1)*(.91+.23*sin(a-.8)),()=>{
    path('M-9 2Q-8 -17 11 -13Q27 -10 18 6Q15 11 9 6Q6 -3 -7 3',wash(-11,7,'#94b2da','#485e89'),rim,1.6);
   });
   if(m.id!=='blue_rabbit')line('M-7 -7L7 -7',uniform,4);
  });
 }
 oval(0,0,side?26:30,26,shade(-7,-10,41,'#a1bddb','#6888b4','#394675'),rim,2.2);
 if(back){
  line('M-22 -4Q-14 10 7 12M-17 -3L-23 2M-12 2L-17 7M-7 7L-11 11',rim,1.55);
  oval(15,-9,4,2,'#9bb1d977');
 }else{
  line('M-16 -18Q-12 -11 -5 -9M-11 -18L-17 -13M-8 -15L-13 -10M-4 -12L-9 -7',rim,1.5);
  for(const i of side?[1]:[-1,1]){
   group(side?13:i*12,2,-i*(.1+.2*thrust),()=>{
    if(fold>.35||recoil>.85){line('M-7 1L7 -2M-1 -5L4 5',rim,2.2);return}
    oval(0,0,8,7,'#b4c5cf',rim,2);
    oval(-1,1,5,5,thrust||pre?'#f47d81':'#e7e4e2');
    oval(side?2:0,1,2.3,3,rim);
    path('M-9 -2Q-6 -11 2 -8Q7 -8 9 -2Z','#647ba2',rim,1.55);
    line('M-9 -2H9',rim,2.2);
    oval(2,0,1,1,'#fff');
   });
  }
  group(side?24:0,11,0,()=>{
   oval(0,-2,2.5,1.7,'#735469',rim,1);
   oval(0,3,5,thrust||recoil?5:2.5,'#5a2c49',rim,1.2);
   path('M-3 1H3V6H-3Z',milk,rim,.9);line('M0 2V6',rim,.65);
  });
 }
 if(m.id==='boss_brute')group(side?4:0,-22,.16+recoil*.34,()=>{
  path('M-16 2L-21 -16L-7 -8L0 -23L8 -8L20 -17L15 2Q0 7 -16 2',wash(-20,2,'#fff3a6','#cf8a32','#734639',gold));
  jewel(0,-6,4,'#e53455');line('M-13 0Q0 4 13 0',light,1);
 });
}
function limb(x,y,ex,ey,r,col,foot,pad=false){
 const d=Math.hypot(ex-x,ey-y),angle=Math.atan2(ey-y,ex-x)-Math.PI/2;
 group(x,y,angle,()=>{
  const paint=shade(-3,d*.6,d*.82+7,...col);
  path(`M${-r} 0 Q0 ${-1.3*r} ${r} 0 Q${r*.8} ${d*.45} ${r*.98} ${d} Q0 ${d+1.65*r} ${-r} ${d} Q${-r*.65} ${d*.5} ${-r} 0`,paint,col[0]===milk?'#72445a':ink,1.45);
 },1,1);
 oval(ex,ey,r*1.08,r*.91,shade(ex-2,ey-4,r*1.8,...col),col[0]==='#fffef6'?'#986278':ink,1.1);
 if(pad){
  oval(ex,ey+1,3.6,2.9,rose);for(let i=-1;i<=1;i++)oval(ex+i*3.5,ey-2.5-(i===0?1:0),1.38,1.7,'#efa4a1');
 }else if(foot)line(`M${ex+1} ${ey+5}l1 -3m2 3l1 -2`,col[0]==='#fffef6'?'#dfb3b5':'#24203d',.75);
}
function swish(m,coat,tiger,bunny){
 const {a,side,fold,thrust}=m;
 const x=(side?-13:0)+m.rootX,y=-31+fold*14+m.bob;
 const tip=-13-14*fold+sin(a+.6)*6;
 group(x,y,side?0:sin(a)*.21-.33,()=>{
  if(bunny){oval(-5,1,8,8,shade(-11,-1,12,'#dee3eb','#7591b3'),ink,1.2);return}
  const curve=`M0 -3C-14 2 -20 4 -24 -6 Q-28 ${tip-18} -42 ${tip-10}Q-56 ${tip-1} -42 ${tip+6}C-33 ${tip+6} -35 10 -18 11Q-8 13 2 7`;
  path(curve,wash(tip-9,14,...coat),tiger?ink:'#744459',1.6);
  if(tiger){line('M-29 -5L-36 1M-22 1L-26 8',ink,3);
   group(-38,tip+4,thrust*.4,()=>{line('M-7 0L6 -6',gold,4);cord(-5,1,.2,true)});
  }else line(`M-43 ${tip-6}Q-34 ${tip-10} -32 ${tip+1}`,'white',1.7);
 },!side&&m.flip===1?-.94:1,side?1:.81);
}
function cloak(m,u,tiger,bunny){
 const {side,back,a,walk,thrust,recoil,fold}=m;
 const drag=sin(a-.7)*(walk?5:2.3)+thrust*10;
 if(bunny&&!back)return;
 const tail=side?-47-drag:-33, end=side?11-drag*.8:21;
 const seam=`M${tail} ${end}Q-15 ${end+11} ${side?7:34} ${side?10:end-3}`;
 path(`M-13 -15Q${tail*.7} 2 ${tail} ${end} `+seam.slice(seam.indexOf('Q'))+`L14 -14Q0 -22 -13 -15`,shade(0,-10,42,tiger?'#763047':'#53416c',u,'#141023'),ink,1.8);
 line(seam,gold,1.5);
 line(`M-10 -9Q-11 2 ${tail+9} ${end-1}`,tiger?'#c44951':'#8473a1',1.1);
 if(side&&!tiger&&!bunny){
  // 망토 끝의 두 갈래 리본은 몸보다 반 박자 늦게 흐른다.
  group(tail+5,end-2,-.13*cos(a-.7)+.18*thrust,()=>{
   path('M7 -3Q-3 -1 -16 -9L-13 -1L-22 1Q-13 6 -6 4L-11 11Q3 10 8 1Z',u,gold,1.1);
   line('M-15 1Q-6 4 3 0','#ca9fbc',.85);
   star(3,1,2.7);
  });
  star(-27,5,1.8);star(-21,-1,1.1);
 }
 star(side?-17:0,6,4);
 if(back){crescent(0,0,7);star(21,9,2.8);star(-10,-7,1.9)}
}
function arcane(m,spread){
 const {spell,side,i,back}=m;
 const ring=spell?i>0&&i<10:i>=2&&i<8;
 if(!ring)return;
 const s=spell?sin(i/11*Math.PI):sin((i-1)/7*Math.PI);
 const y=back?-63:-34;
 if(spell)group(side?30+i*4:0,-91+i*4,1-i*.11,()=>{
  glow(0,0,28*s);crescent(0,0,12*s);
  for(let k=0;k<5;k++)star(18*cos(k*1.24+i*.3),17*sin(k*1.24+i*.3),3*s);
 });
 else group(0,y,side?-.32:.04,()=>{
  path(`M-42 -13C-26 15 47 19 66 -28C64 18 -17 29 -42 -13`,wash(-18,19,'#ffbe4755','#fa982ea0','#fff7cd'),gold,.8);
  line('M-29 5C-4 24 51 14 68 -19',light,1.4);
  star(57,-6,5,light);star(29,14,2.6);
 },s*spread,s);
}
export function animal(m){
 const {side,back,walk,flip,beat,pre,thrust,recoil,bob,fold,pitch,id,spell,a,hit,i}=m;
 const tiger=id==='boss_hanbi',bunny=id!=='neo_cat'&&!tiger;
 const heavy=id==='rabbit_brute'||id==='boss_brute';
 const col=fur(tiger,bunny),u=tiger?'#5a1c2e':bunny?(heavy?'#933552':id==='rabbit_scout'?'#22847e':'#42375b'):'#27213d';
 // 타점에서 상체가 발보다 먼저 나간다.
 const lean=side?pitch*1.25+.78*fold:(.055*beat-.18*recoil+.47*fold)*flip;
 const dash=id==='rabbit_scout'?1.45:1;
 const x=side?(thrust*12*dash-pre*6-recoil*10-8*fold):flip*(3*beat+fold*10);
 const y=bob+(back?-4:5)*thrust+fold*15;
 m.rootX=x;

 const leg=k=>{
  const step=walk?k*cos(a):0;
  const swing=Math.max(0,-beat*k);
  const footX=side?k*((walk?0:10)+thrust*7)+step*(bunny?21:25)+fold*(k*13-8):k*(11+5*thrust+7*fold);
  const footY=side?-7-swing*9+fold*3:-8-swing*8+(back?-1:1)*5*step+fold*5;
  limb((side?6:9)*k+x,-28+y,footX+x*.34,footY,9.2,col,true,!bunny&&!side&&walk&&swing>.2&&step*(back?-1:1)>.15);
 };
 if(!back)swish(m,col,tiger,bunny);
 leg(-1);leg(1);
 const arm=k=>{
  const follow=walk?cos(a)*k:0,lead=side?k===1:k===flip;
  const swing=lead?thrust:thrust*.62;
  const wind=pre*(lead?1:.5);
  let fx=side?6-19*follow+31*swing-14*wind:k*(23+11*wind+7*recoil)-flip*thrust*(lead?24:31);
  let fy=side?13-18*swing-7*wind:13-4*follow-18*swing-8*wind;
  if(heavy&&m.atk){
   // 양팔을 머리 위로 들어 찍는다. 대장은 팔을 벌렸다가 모은다.
   const captain=id==='boss_brute';
   const raise=[0,.27,.65,.96,1,.39,0,0,0,0,0,0][i];
   const smash=[0,0,0,0,0,.46,1,.99,.75,.45,.14,0][i];
   fx=side?11+26*smash+(lead?11:-6)+(captain?16:4)*raise:k*(23+(captain?23:10)*raise+(captain?-6:5)*smash);
   fy=13-(captain?47:35)*raise+smash*(back?-24:16);
  }else if(id==='rabbit_scout'&&m.atk){
   // 한쪽 앞발로 방향을 잡고 뒷팔은 등 뒤로 젖힌다.
   const reach=i===5?.44:thrust;
   fx=side?10+4*k+(lead?35:-45)*reach-15*pre:k*(22+pre*10-reach*(lead?15:-8));
   fy=9+(lead?-14:8)*thrust+6*pre;
  }
  if(spell){fx=side?12+32*thrust:k*(17+6*thrust);fy=-26*pre-12+thrust*15}
  if(bunny&&walk){fx=side?26-follow*6:k*16;fy=1+follow*4}
  fx+=side?fold*8:fold*k*8;fy-=recoil*18+fold*4;
  limb(k*(side?3:16),-5,fx,fy,heavy?10:8.1,col,false,hit&&recoil>.4);
  if(heavy){
   if(m.atk){
    group(fx,fy,-.45*k*pre,()=>{
     oval(0,0,11,10,shade(-4,-6,18,'#d7bed9','#736887','#38233e'),ink,1.5);
     line('M-9 0Q0 6 10 0',gold,1.8);
     jewel(0,0,3.5,'#ca2351');
    });
   }
   // 돌격대의 어깨 갑옷
   path(`M${k*14} -14l${k*10} -6l${k*5} 17l${-k*14} 4Z`,wash(-19,4,gold,'#5b405d',ink),ink,1.5);
   line(`M${k*15} -10l${k*12} 2`,gold,1.6);
  }
 };
 const torsoY=-44+y, headX=x+(side?lean*22:0)+flip*fold*9;
 const headY=-87+bob+fold*60+pre*5+recoil*2+(back?-1:1)*thrust*5+(bunny?4:0);
 if(back&&(m.atk||spell)&&!bunny)arcane(m,1);
 group(x,torsoY,lean,()=>{
  if(!bunny&&!back)cloak(m,u,tiger,bunny);
  if(side)arm(-1);
  oval(0,5,20,22,shade(5,1,31,...col),bunny||tiger?ink:'#734558',1.5);
  if(!bunny&&!tiger&&!back){
   path('M-10 -5L-9 2L-6 0L0 6L4 1L10 2L9 -6Z','#fff7e4',null);
   if(side)path('M-17 -13Q-8 -4 -12 8L-29 11L-24 3L-22 4Z',u,gold,1.1);
  }
  if(tiger&&!back)oval(side?12:0,6,10,15,milk);
  if(!back&&!side&&!bunny)sides(()=>path('M12 -15Q19 7 30 20L22 21Q15 10 11 -5',u,gold,1.35));
  if(!side)arm(-1);
  if(back)arm(1);
  if(back&&(!bunny||heavy))cloak(m,u,tiger,bunny);
  if(!back||bunny){
   if(bunny&&id!=='blue_rabbit'){
    const v=sin(a-.5)*7+thrust*8;
    path(`M-13 -12Q-25 -6 -41 ${-6-v}L-35 ${1-v}L-43 ${7-v}Q-20 9 -11 -4Z`,u,ink);
   }
   if(!bunny||id!=='blue_rabbit'){
    path('M-21 -15 Q-2 -4 21 -15 L18 -7Q-2 1 -20 -9Z',u,ink,1.3);
    line('M-19 -10Q0 0 18 -9',gold,1);
    jewel(side?16:0,-6,4.2,tiger?'#fb2046':bunny?'#58cbb9':'#ae52f1');
   }
  }
 });
 if(back)swish(m,col,tiger,bunny);
 group(headX,headY,side?pitch+.62*fold:flip*(.045*beat-.16*recoil+.6*fold),()=>{
  if(bunny)bunnyHead(m,u);
  else catHead(m,tiger,col);
 });
 if(!back)group(x,torsoY,lean,()=>arm(1));
 if(heavy&&thrust>.1){
  group(side?31:0,back?-64:-6,0,()=>{
   sides(()=>{path('M8 1L43 -18L36 -5L56 -7L43 1Z','#ffbb715d',null);star(38,-11,5,gold)});
  },.6+thrust*.4,thrust);
 }
 if(id==='rabbit_scout'&&thrust>.1){
  if(side)for(let j=0;j<3;j++)line('M'+(-43-19*thrust-7*j)+' '+(-67+j*13)+'l'+(24*thrust)+' -1','#99ffda',1.7);
  else sides(()=>line('M34 -41l3 '+((back?1:-1)*33*thrust),'#99ffda',1.8));
 }
 if(m.down&&m.fold>.25&&!bunny)for(let j=0;j<4;j++)star(-38+j*23,-28-46*(m.fold-.25)-8*sin(j),2+cos(j+m.a));
 if(!back&&(m.atk||spell)&&!bunny)arcane(m,tiger?1.11:1);
}
