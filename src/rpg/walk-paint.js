import {paw} from './stride.js';
import {drawFoe,foePose} from './foes.js';
import {motionRow} from './motion.js';

// 네 방향 원화의 골반 중심과 털색. 좌우 반전은 하지 않아 꽃과 모자의 위치가 보존된다.
const rigs={
 neo_cat:{hip:72,side:6,width:12,stance:9,floor:94,coat:'#fff9f0',shade:'#e7d1d2',edge:'#b8818b'},
 yeoni_pig:{hip:78,side:4,width:12,stance:8,floor:94,coat:'#ffcfbf',shade:'#e98786',edge:'#ad5c5c'},
 luna:{hip:78,side:1,width:12,stance:8,floor:95,coat:'#fff9ed',shade:'#dec4bc',edge:'#b5827a'}
};
export const restFrame=form=>Object.hasOwn(rigs,form)?1:0;
function oval(c,x,y,rx,ry,color){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
}
export function drawFooting(c,s,enemy){
 c.save();c.globalAlpha*=s.moving;
 const high=s.lift+(s.kind==='wing'?8:0);
 const radius=31-high*.44+s.load;
 oval(c,0,31,radius,8,'#25182742');
 oval(c,0,31,radius*.64,5,'#1d0e225c');
 c.lineWidth=2.5;c.strokeStyle=enemy?'#ffa19b':'#a0ffed';
 c.beginPath();c.ellipse(0,30,39,10,0,.14,Math.PI-.14);c.stroke();
 // 접지 직후 흙먼지, 먹깨비는 떨어져 나오는 잉크 방울.
 if(s.contacts&&s.beat<.52&&s.kind!=='wing'){
  const t=s.beat/.52,power=(1-t)*s.action;
  const [dx,dy]=s.direction;
  for(let k=0;k<3;k++){
   const side=(k%2?1:-1)*(8+k*4+t*10);
   const back=s.beat*s.step+5*t;
   oval(c,-dx*back+side,30-dy*back-(7+k*3)*Math.sin(t*Math.PI),power*(4-k*.35),power*2.6,
    enemy?'#c2a4f3bc':'#ffefc5b5');
  }
 }
 c.restore();
}

// 각 다리의 발은 지면에, 무릎은 골반과 발 사이에 둔다. 몸의 높이가 변해도
// 지지하는 발의 위치는 따라 올라가지 않는다. 발굽과 발바닥은 측면·후면에서 다르게 보인다.
function leg(c,rig,s,sign,near){
 const {action,phase,step,dir,lift,load,kind}=s;
 const [dx,dy]=s.direction,side=!!dx;
 const foot=paw(phase+(sign===1?0:1),step);
 const x=(side?-dx*rig.side+sign*2:sign*rig.stance),hip=rig.hip-lift+load;
 const toe=action*foot.offset;
 const fx=x+(side?dx*toe:sign*action*1.2);
 const fy=rig.floor-4+(side?0:dy*toe*.26)-action*foot.lift*(side?10:7);
 const kneeX=x+(fx-x)*.47+dx*(3+foot.lift*action*4);
 const kneeY=(hip+fy)/2-2;
 const w=rig.width-(near?0:1);
 const fur=c.createLinearGradient(x,hip,fx,fy+4);
 fur.addColorStop(0,rig.shade);fur.addColorStop(.68,near?rig.coat:rig.shade);fur.addColorStop(1,rig.shade);
 c.lineCap='round';
 c.beginPath();c.moveTo(x,hip);c.quadraticCurveTo(kneeX,kneeY,fx,fy-1);
 c.lineWidth=w+1.4;c.strokeStyle=rig.edge;c.stroke();
 c.lineWidth=w;c.strokeStyle=fur;c.stroke();
 c.save();c.translate(fx,fy);c.rotate(dx*action*(foot.lift*.75-.24));
 const hoof=kind==='pig';
 oval(c,dx*2,0,side?7:5.6,4.5,rig.edge);
 oval(c,dx*2,-.6,side?6.5:5.2,4.1,hoof?'#ae6356':near?rig.coat:rig.shade);
 if(hoof)oval(c,dx*2-1,-2,3.4,1.3,'#ffbd9585');
 else if((dir===3||side)&&foot.lift*action>.5)oval(c,-dx,1.1,2.9,1.8,'#ed99a1');
 c.restore();
}
function companion(c,img,rig,s){
 const {phase,load,action,lift,dir,ready,land}=s;
 const [dx]=s.direction;
 const cell=img.width/4;
 const sway=Math.sin(phase*Math.PI)*action;
 const drift=dx?dx*(action*1.8-ready*2+land*1.3):sway*1.5;
 c.scale(1.04,1.04);c.translate(0,-63.46);
 const near=dir===1?-1:1;
 leg(c,rig,s,-near,false);
 leg(c,rig,s,near,true);
 // 몸통 위로 이어지는 원화의 네 포즈에 팔·망토·귀가 함께 들어 있다.
 // 둥근 하단 경계는 원화의 다리만 가리고 발은 별도의 관절로 그린다.
 c.save();c.translate(drift,rig.hip-lift+load);
 c.rotate(dx*(.039*action-.045*ready+.035*land)+sway*.013);
 c.translate(0,-rig.hip);
 const x=dx?-dx*rig.side:0,y=rig.hip;
 c.beginPath();c.moveTo(-52,0);c.lineTo(52,0);c.lineTo(52,y-2);
 c.lineTo(x+18,y-2);c.quadraticCurveTo(x+14,y+9,x,y+9);
 c.quadraticCurveTo(x-14,y+9,x-18,y-2);c.lineTo(-52,y-2);c.closePath();c.clip();
 c.drawImage(img,cell*s.frame,dir*cell,cell,cell,-50,0,100,100);
 c.restore();
}
function monster(c,u,s){
 const {kind,dir,beat,phase,load,lift,action}=s;
 const pulse=Math.sin(phase*Math.PI*2)*action;
 const press=kind==='gel'?Math.cos(beat*Math.PI*2)*.14*action+load*.025:0;
 const pull=kind==='hand'?pulse*5:0;
 if(kind==='wing'&&dir===0)c.translate(0,-10*action);
 c.translate(s.direction[0]*pull,31+load-lift+s.direction[1]*pull);
 c.scale(1+press,1-press);
 c.translate(0,-31);
 if(dir!==0||kind==='scout'){
  const pose=foePose(12+dir,0);
  pose.step=kind==='wing'?pulse*.3:pulse;
  pose.flap=.35+action*(Math.sin(phase*2*Math.PI+.6)-.35);
  c.translate(0,38);c.scale(.8125,.8125);
  drawFoe(c,u.form,pose,u.raid);
 }else{
  const strip=motionRow(u,12);
  c.drawImage(strip,s.frame*128,0,128,128,-65,-75,130,130);
 }
}
export function drawWalker(c,img,u,s){
 const rig=rigs[u.form];
 if(rig){
  if(s.moving<.18){
   const size=img.width/4;
   c.drawImage(img,size,s.dir*size,size,size,-52,-66+s.load,104,104);
   return;
  }
  companion(c,img,rig,s);
  return;
 }
 if(['wing','gel','hand','scout'].includes(s.kind))return monster(c,u,s);
 const cell=img.width/4;
 const lean=s.direction[0]*(s.action*.035-s.ready*.038);
 c.translate(0,30);c.rotate(lean);
 c.drawImage(img,s.frame*cell,s.dir*cell,cell,cell,-52,-96+s.load-s.lift,104,104);
}
