// 프레임마다 관절 위치에서 윤곽과 색을 다시 그린다. 기존 시트나 이미지를 입력하지 않는다.
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
export const {createCanvas,Path2D}=require('@napi-rs/canvas');
export const sharp=require('sharp');
export const ink='#24192f',gold='#f5c873',light='#fff1b8',milk='#fff9ee';
export const tau=2*Math.PI, sin=Math.sin, cos=Math.cos;
let ctx;
export function start(c){ctx=c;ctx.lineJoin='round';ctx.lineCap='round'}
export function group(x,y,angle,fn,sx=1,sy=1){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(sx,sy);fn();ctx.restore();
}
export function shade(x,y,r,...colors){
 const g=ctx.createRadialGradient(x,y,0,x,y,r);
 colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));return g;
}
export function wash(a,b,...colors){
 const g=ctx.createLinearGradient(0,a,0,b);
 colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));return g;
}
export function path(shape,paint,edge=ink,width=1.65){
 const p=new Path2D(shape);
 if(paint){ctx.fillStyle=paint;ctx.fill(p)}
 if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke(p)}
}
export const line=(shape,col=ink,width=1.3)=>path(shape,null,col,width);
export function oval(x,y,w,h,paint,edge=null,width=1.5,angle=0){
 ctx.beginPath();ctx.ellipse(x,y,w,h,angle,0,tau);
 if(paint){ctx.fillStyle=paint;ctx.fill()}
 if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke()}
}
export function star(x,y,n,color=light,a=0){
 group(x,y,a,()=>path('M0 -1.4Q.1 -.16 1 0Q.1 .15 0 1.4Q-.1 .12 -1 0Q-.14 -.16 0 -1.4',color,null),n,n);
}
export function jewel(x,y,r,col='#9026ab'){
 oval(x,y,r+1,r+1,gold,ink,1);
 oval(x,y,r-.65,r-.65,shade(x,y+2,r,col,col,ink));
 oval(x-r*.28,y-r*.33,r*.25,r*.19,'white');
}
export function glow(x,y,r,color='#f9c775'){
 oval(x,y,r,r,shade(x,y,r,color+'ea',color+'55',color+'00'));
}
export const sides=fn=>[-1,1].forEach(i=>group(0,0,0,()=>fn(i),i,1));
// 앞뒤 다리가 서로 다른 지지기와 유각기를 갖는다.
export function pose(id,dir,clip,i,n){
 const walk=clip==='walk',atk=clip==='attack',spell=clip==='special',down=clip==='fall',hit=clip==='hit';
 const t=i/(walk||clip==='idle'?n:n-1),a=t*tau;
 const side=dir==='left'||dir==='right',back=dir==='up',flip=dir==='left'?-1:1;
 const beat=walk?sin(a):0;
 const strike=atk||spell;
 const impact=spell?6:id==='neo_cat'?3:6;
 const pre=strike&&i<impact?sin(i/impact*Math.PI*.78):0;
 const thrust=strike&&i>=impact?[1,1,.84,.56,.29,.12,.04,0,0][i-impact]:0;
 const recoil=hit?[.3,.92,1,.83,.53,.25,.095,0][i]:down?[.5,1,.87,.54,.24,.12,0,0,0,0,0,0][i]:0;
 const fold=down?[0,0,.02,.09,.23,.43,.64,.88,1,.92,.98,1][i]:0;
 const pitch=thrust*.2-pre*.12-recoil*.28;
 const bob=walk?-4*beat**2:clip==='idle'?1.45*sin(a):4*pre-5*thrust-6*recoil;
 return {id,dir,clip,i,t,a,walk,atk,spell,down,hit,side,back,flip,beat,strike,pre,thrust,recoil,fold,pitch,bob};
}
