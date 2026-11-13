// 좌우 한 칸, 위아래 두 칸의 여유로 공연 버튼 줄이 사라져도 같은 바닥을 옮겨 그린다.
import {imageFor} from './assets.js';
const caches=new WeakMap();
export function drawCafeFloor(ctx,v){
 const floor=imageFor('tiles/cafe_floor'),wall=imageFor('tiles/cafe_wall');
 const {width,height}=ctx.canvas,dpr=ctx.getTransform().a;
 let c=caches.get(ctx);
 if(!c){c={canvas:ctx.canvas.ownerDocument.createElement('canvas')};caches.set(ctx,c);}
 const {tile:T,ox,oy,cols,rows}=v;
 let dx=(ox-c.ox)*dpr,dy=(oy-c.oy)*dpr;
 if(c.dpr!==dpr||c.T!==T||c.cols!==cols||c.rows!==rows||c.floor!==floor||c.wall!==wall||
    dx>0||dy>0||c.canvas.width+dx<width||c.canvas.height+dy<height||
    c.canvas.width>width+4*T*dpr||c.canvas.height>height+6*T*dpr){
  const padX=Math.ceil(T*dpr),padY=Math.ceil(2*T*dpr);
  Object.assign(c,{dpr,T,ox:ox+padX/dpr,oy:oy+padY/dpr,cols,rows,floor,wall});
  dx=-padX;dy=-padY;
  if(c.canvas.width!==width+2*padX)c.canvas.width=width+2*padX;
  if(c.canvas.height!==height+2*padY)c.canvas.height=height+2*padY;
  const w=c.canvas.width/dpr,h=c.canvas.height/dpr;
  const g=c.canvas.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  const x0=Math.max(0,Math.floor((-c.ox-1)/T)),y0=Math.max(0,Math.floor((-c.oy-1)/T));
  for(let y=y0;y<rows&&c.oy+y*T<h;y++)for(let x=x0;x<cols&&c.ox+x*T<w;x++){
   const px=c.ox+x*T,py=c.oy+y*T,img=y===0?wall:floor;
   g.fillStyle=y===0?'#e8dbc8':'#f3e8d9';g.fillRect(px,py,T+.5,T+.5);
   if(img){g.globalAlpha=y===0?.5:.22;g.drawImage(img,2,2,img.width-4,img.height-4,px,py,T+.5,T+.5);g.globalAlpha=1;}
   else{g.fillStyle=y===0?'#e9dccb':(x+y)%2?'#f6ead9':'#f1e2cd';g.fillRect(px,py,T+.5,T+.5);}
  }
 }
 ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(c.canvas,dx,dy);ctx.restore();
}
