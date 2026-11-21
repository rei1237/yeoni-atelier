// 밤하늘과 무대는 한 번만 그린다. 매 프레임 조명 그라데이션을 만들지 않는다.
let cached;
export function terraceScenery(level,building){
 if(cached?.level===level&&cached.building===building)return cached.canvas;
 const canvas=document.createElement('canvas');canvas.width=640;canvas.height=480;
 const c=canvas.getContext('2d');
 const ellipse=(x,y,rx,ry,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();};
 const sky=c.createLinearGradient(0,0,0,480);sky.addColorStop(0,'#141d38');sky.addColorStop(.45,'#46516b');sky.addColorStop(1,'#203c3a');c.fillStyle=sky;c.fillRect(0,0,640,480);
 const halo=c.createRadialGradient(535,49,15,535,49,105);halo.addColorStop(0,'rgba(255,239,194,.32)');halo.addColorStop(.45,'rgba(233,222,192,.08)');halo.addColorStop(1,'rgba(233,222,192,0)');c.fillStyle=halo;c.fillRect(420,0,220,160);
 for(let i=0;i<44;i++){const x=(i*137+31)%640,y=(i*53+9)%111;ellipse(x,y,i%5===0?1.4:.8,i%5===0?1.4:.8,i%3?'#b6becf':'#fff0cf');}
 const moon=c.createRadialGradient(525,39,2,535,49,27);moon.addColorStop(0,'#fff9df');moon.addColorStop(.7,'#f2e6bd');moon.addColorStop(1,'#cbbb91');ellipse(535,49,26,26,moon);
 for(const [x,y,r]of [[543,40,5],[526,55,7],[544,60,3],[525,36,2]])ellipse(x,y,r,r*.8,'rgba(151,137,110,.10)');
 // 먼 풍경과 화단은 캐릭터 뒤와 무대 바깥에만 둔다.
 c.fillStyle='#293e4b';c.beginPath();c.moveTo(0,119);c.bezierCurveTo(100,55,170,131,265,102);c.bezierCurveTo(410,60,500,124,640,84);c.lineTo(640,480);c.lineTo(0,480);c.fill();
 if(building)c.drawImage(building,11,15,104,74);
 for(const x of [25,615]){c.fillStyle='#a49778';c.fillRect(x-2,61,4,342);ellipse(x,60,5,5,'#e5cf97');}
 c.strokeStyle='#7f806f';c.lineWidth=2;c.beginPath();c.moveTo(25,64);c.quadraticCurveTo(320,122,615,64);c.stroke();
 for(let i=0;i<13;i++){const t=i/12,x=25+590*t,y=64+116*t*(1-t);const g=c.createRadialGradient(x,y+5,1,x,y+5,15);g.addColorStop(0,'rgba(255,222,150,.38)');g.addColorStop(1,'rgba(255,222,150,0)');ellipse(x,y+5,15,15,g);c.fillStyle='#aa9574';c.fillRect(x-1,y,2,6);ellipse(x,y+8,3,4,'#ffe8b2');}
 const bottom=396+level*4;
 c.fillStyle='#242b33';c.fillRect(38,112,564,bottom-98);
 const wood=c.createLinearGradient(0,112,0,bottom);wood.addColorStop(0,level?'#9b7d72':'#677466');wood.addColorStop(1,level?'#66505a':'#465c52');c.fillStyle=wood;c.fillRect(40,112,560,bottom-112);
 for(let y=112,row=0;y<bottom;y+=19,row++){c.strokeStyle='rgba(32,26,39,.24)';c.beginPath();c.moveTo(40,y);c.lineTo(600,y);c.stroke();for(let x=40+(row%2)*86;x<600;x+=172){c.beginPath();c.moveTo(x,y);c.lineTo(x,Math.min(y+19,bottom));c.stroke();}c.fillStyle='rgba(241,211,172,.07)';c.fillRect(40,y+1,560,1);}
 const wash=c.createRadialGradient(336,160,8,336,215,240);wash.addColorStop(0,'rgba(255,237,200,.16)');wash.addColorStop(1,'rgba(255,237,200,0)');c.fillStyle=wash;c.fillRect(40,112,560,bottom-112);
 c.fillStyle='#c3a277';c.fillRect(40,bottom,560,2);c.fillStyle='#443443';c.fillRect(40,bottom+2,560,10);c.fillStyle='#92786a';c.fillRect(238,bottom+12,164,6);
 for(const x of [13,627])for(let i=0;i<12;i++){const y=135+i*23;ellipse(x+(i%2?4:-4),y,15,11,i%2?'#3a5a4e':'#2c493f');if(i%3===0){for(let p=0;p<5;p++)ellipse(x+Math.cos(p*1.26)*4,y+Math.sin(p*1.26)*4,3,3,'#c6a5b2');ellipse(x,y,2,2,'#e8d0a2');}}
 cached={level,building,canvas};return canvas;
}
