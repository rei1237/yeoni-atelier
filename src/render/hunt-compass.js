import {readingFont} from './canvas-font.js';
// 플레이어가 얻을 수 있는 회복과 이미 발견한 보물만 가리킨다.
export function huntTarget(world,hunt){
 const p=world.player,injured=hunt.hp<hunt.maxHp,urgent=hunt.hp<=hunt.maxHp*.45;
 let best,rank=Infinity,dist=Infinity;
 function consider(o,kind){
  const dx=o.x-p.x,dy=o.y-p.y,d=dx*dx+dy*dy;
  const priority=kind==='fish'?(urgent?0:2):1;
  if(priority>rank||priority===rank&&d>=dist||d>1100**2)return;
  best={dx,dy,kind};rank=priority;dist=d;
 }
 for(let i=0;i<world.drops.count;i++){
  const d=world.drops.items[i];
  if(d.kind==='chest'||injured&&d.kind==='fish')consider(d,d.kind);
 }
 for(const o of world.props||[]){
  if(o.treasure&&hunt.foundTreasure?.[o.id]&&!hunt.brokenProps?.[o.id])consider(o,'treasure');
 }
 return best;
}

export function drawHuntCompass(c,world,hunt,w,h,scale){
 const target=huntTarget(world,hunt);
 if(!target)return;
 const {dx,dy,kind}=target;
 const angle=Math.atan2(dy,dx),length=Math.hypot(dx,dy)*scale;
 if(length<48)return;
 const color=kind==='fish'?'#9affd4':'#ffe09b';
 const near=Math.abs(dx*scale)<w/2-32&&Math.abs(dy*scale)<h/2-36;
 c.save();
 if(near){
  c.translate(w/2+dx*scale,h/2+dy*scale);
  c.strokeStyle=color;c.lineWidth=2;c.beginPath();c.ellipse(0,6,18,11,0,0,Math.PI*2);c.stroke();
 }else{
  const r=Math.min(116,Math.min(w,h)*.29);
  c.translate(w/2+Math.cos(angle)*r,h/2+Math.sin(angle)*r);
  c.fillStyle='#112e32ee';c.strokeStyle=color;c.lineWidth=1.5;
  c.beginPath();c.roundRect(-20,-13,40,26,10);c.fill();c.stroke();
  c.textAlign='center';c.textBaseline='middle';c.font=readingFont(13);
  c.fillStyle=color;c.fillText(kind==='fish'?'회복':kind==='chest'?'상자':'보물',0,0);
  c.rotate(angle);c.beginPath();c.moveTo(34,0);c.lineTo(23,-6);c.lineTo(23,6);c.closePath();c.fill();
 }
 c.restore();
}
