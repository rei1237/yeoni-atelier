import {costumedBoss} from './crew.js';
import {drawFoe,foePose} from './foes.js';
import {imageFor,hdImageFor} from '../render/assets.js';
// 공격·피격·소멸·보행·대기 순으로 각 4방향(앞·좌·우·뒤).
// 플레이 중엔 사용한 행만 굽는다. 검수용 전신 시트는 캐시하지 않는다.
const cache=new Map();
export const frameSize=128;
export const motionBytes=()=>[...cache.values()].reduce((total,row)=>total+row.width*row.height*4,0);
export function motionRow(u,row,pixels=frameSize){
 const key=pixels+':'+(u.enemy?'enemy:':'ally:')+u.form+':'+(u.raid||'')+':'+row;
 if(cache.has(key)){
  const data=cache.get(key);
  cache.delete(key);cache.set(key,data);return data;
 }
 const data=makeRow(u,row,row>=16?1:row>=12?4:8,pixels);
 if(!data)return null;
 cache.set(key,data);
 while(motionBytes()>12*1024*1024){
  const oldest=cache.keys().next().value;
  cache.get(oldest).width=0;cache.delete(oldest);
 }
 return data;
}
export function sheet(u){
 const atlas=document.createElement('canvas');atlas.width=1024;atlas.height=2560;
 const c=atlas.getContext('2d');
 for(let row=0;row<20;row++){
  const strip=makeRow(u,row,8);if(!strip)return null;
  c.drawImage(strip,0,row*frameSize);strip.width=0;
 }
 return atlas;
}
function makeRow(u,row,columns,pixels=frameSize){
 const foe=u.enemy&&!costumedBoss(u);
 const key=(foe?'enemies/':'actors/')+u.form;
 const src=(pixels>frameSize&&hdImageFor(key,pixels/frameSize))||imageFor(key);
 if(!src)return null;
 const atlas=document.createElement('canvas');
 atlas.width=pixels*columns;atlas.height=pixels;
 const c=atlas.getContext('2d');
 c.scale(pixels/160,pixels/160);c.imageSmoothingQuality='high';
 for(let i=0;i<columns;i++){
  const attack=row<4,down=row>=8&&row<12,hurt=row>=4&&row<8,walk=row>=12&&row<16,dir=row%4,t=i/7;
  const neo=attack&&u.id==='neo'&&imageFor('actors/neo_cat_attack');
  const img=neo||src,w=img.width/4,h=img.height/(foe?3:4);
  const sy=foe?(attack&&u.id!=='bell'?2:walk?1:0):dir;
  const sx=attack?Math.floor(i/2):walk?i%4:!hurt&&!down&&u.enemy?Math.floor(i/2):0;
  const scale=neo?1:.99;
  c.save();c.translate(i*160,0);c.beginPath();c.rect(0,0,160,160);c.clip();
  c.save();c.translate(80,139);
  const drawn=foe&&(dir!==0||down||u.form==='blue_rabbit');
  if(drawn){
   if(down)c.globalAlpha=1-t*t;
   drawFoe(c,u.form,foePose(row,i),u.raid);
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
  if(u.enemy){
   // 기존 정면 일러스트와 측면·후면의 광원, 바닥 반사광을 맞춘다.
   const light=c.createLinearGradient(34,12,114,147);
   light.addColorStop(0,'#fff1d896');light.addColorStop(.42,'#dcd8ff08');
   light.addColorStop(.8,'#3a184959');light.addColorStop(1,'#f19cba80');
   c.globalCompositeOperation='source-atop';c.fillStyle=light;c.fillRect(0,0,160,160);
   c.globalCompositeOperation='source-over';
  }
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
 return atlas;
}

// 접촉 직후 빠르게 밀린 뒤 일반 피격은 발을 다시 딛고, 격파는 착지 자세를 남긴 뒤 걷어낸다.
export function reaction(t,down){
 const push=1-(1-Math.min(1,t/.28))**3;
 const settle=Math.max(0,(t-.28)/.72);
 const shift=down?.19*push-.04*settle:.16*push*(1-settle)**2;
 const pose=down?Math.min(1,t/.76):Math.min(1,t*1.08);
 const alpha=down?Math.min(1,Math.max(0,(1-t)/.14)):1;
 return {shift,pose,alpha};
}
