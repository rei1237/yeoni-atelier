import {drawFoe,foePose} from './foes.js';
import {imageFor} from '../render/assets.js';
// 원화는 손대지 않고 전투에 들어올 때 필요한 시트만 메모리에 굽는다.
// 128px 셀 8열, 공격·피격·소멸·보행·대기 순으로 각 4방향(앞·좌·우·뒤).
const cache=new Map();
export const frameSize=128;
export function sheet(u){
 if(cache.has(u.form))return cache.get(u.form);
 const src=imageFor((u.enemy?'enemies/':'actors/')+u.form);
 if(!src)return null;
 const atlas=document.createElement('canvas');
 atlas.width=1024;atlas.height=2560;
 const c=atlas.getContext('2d');
 c.scale(.8,.8);
 for(let row=0;row<20;row++)for(let i=0;i<8;i++){
  const attack=row<4,down=row>=8&&row<12,hurt=row>=4&&row<8,walk=row>=12&&row<16,dir=row%4,t=i/7;
  const neo=attack&&u.id==='neo'&&imageFor('actors/neo_cat_attack');
  const img=neo||src,w=img.width/4,h=img.height/(u.enemy?3:4);
  const sy=u.enemy?(attack&&u.id!=='bell'?2:walk?1:0):dir;
  const sx=attack?Math.floor(i/2):walk?i%4:!hurt&&!down&&u.enemy?Math.floor(i/2):0;
  const scale=neo?1:.99;
  c.save();c.translate(i*160,row*160);c.beginPath();c.rect(0,0,160,160);c.clip();
  c.save();c.translate(80,139);
  const drawn=u.enemy&&(dir!==0||down||u.form==='blue_rabbit');
  if(drawn){
   if(down)c.globalAlpha=1-t*t;
   drawFoe(c,u.form,foePose(row,i));
  }else{
   if(down){
    c.translate(0,8*t);c.rotate(-.32*t);c.globalAlpha=1-t*t;
   }else if(hurt)c.rotate(-.11*Math.sin(t*Math.PI*2)*(1-t));
   else if(attack&&!neo){
    const sign=row===1?-1:1;
    c.rotate(sign*[0,-.03,-.09,-.08,.08,.12,.06,0][i]);
    c.translate(0,-Math.sin(Math.PI*t)*7);
   }
   const dw=neo?159:128*scale,dh=neo?132.5:128*scale;
   if(u.enemy&&walk&&(u.form==='shade_bat'||u.id==='bell'))c.translate(0,-6*Math.sin(t*2*Math.PI));
   c.drawImage(img,sx*w,sy*h,w,h,-dw/2,-dh+6,dw,dh);
  }
  c.restore();
  if(attack&&u.id!=='neo'&&i>0&&i<7){
   // 방향에 맞춰 꽃매듭·별가루·먹빛 궤적을 시트에 합친다.
   c.save();c.translate(80,83);
   c.rotate([Math.PI/2,Math.PI,0,-Math.PI/2][row]);
   const ink=u.enemy?'#c28df9':u.id==='yeoni'?'#ff91bd':'#ffe29f';
   const sweep=(t-.5)*2.3;
   c.globalAlpha=Math.sin(t*Math.PI);
   c.lineCap='round';c.strokeStyle=ink;c.lineWidth=3;
   c.shadowColor=ink;c.shadowBlur=6;
   if(u.id==='bell'){
    c.beginPath();c.arc(0,0,30+48*t,0,Math.PI*2);c.stroke();
   }else{
    c.beginPath();c.arc(0,0,56,sweep-1.25,sweep);c.stroke();
    for(let k=0;k<5;k++){
     c.save();c.rotate(sweep-.24*k);c.translate(57+6*Math.sin(k*9),0);
     c.fillStyle=k%2?ink:'#fff9de';c.rotate(t*5+k);
     if(u.id==='yeoni'){
      c.beginPath();c.ellipse(0,0,4,8,.4,0,2*Math.PI);c.fill();
     }else{
      c.fillRect(-2,-7,4,14);c.fillRect(-7,-2,14,4);
     }
     c.restore();
    }
   }
   c.restore();
  }
  if(down&&u.enemy){
   // 발밑부터 잉크가 걷히며 남은 빛이 올라간다.
   const edge=190-220*t,fade=c.createLinearGradient(0,edge-24,0,edge+24);
   fade.addColorStop(0,'#0000');fade.addColorStop(1,'#000');
   c.globalCompositeOperation='destination-out';c.fillStyle=fade;c.fillRect(0,0,160,160);
   c.globalCompositeOperation='source-over';c.globalAlpha=Math.sin(t*Math.PI);
   for(let k=0;k<14;k++){
    const x=80+Math.cos(k*7)*(22+42*t),y=124-(k*31%54)-t*63;
    c.fillStyle=k%2?'#ffe3a1':'#eddfff';
    c.beginPath();c.ellipse(x,y,1.8,5.5,k+t*4,0,Math.PI*2);c.fill();
   }
  }else if(down){
   c.globalCompositeOperation='destination-out';
   for(let y=0;y<160;y+=5)for(let x=0;x<160;x+=5){
    if((160-y)*.65+((x*17+y*13)%67)<t*180)c.fillRect(x,y,5,5);
   }
   c.globalCompositeOperation='source-over';
   c.globalAlpha=Math.sin(t*Math.PI);
   for(let k=0;k<30;k++){
    c.fillStyle=k%2?'#cbb5ff':'#fff0bb';
    c.fillRect(80+Math.cos(k*7)*(25+50*t),130-(k*31%70)-t*52,3,4);
   }
  }
  c.restore();
 }
 cache.set(u.form,atlas);return atlas;
}
