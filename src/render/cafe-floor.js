// 움직이지 않는 바닥만 화면 크기의 캔버스 한 장에 보관한다.
// 배율·카메라·타일 이미지 로드가 달라지면 다시 그린다. 배우·가구·편집 표시는 매 프레임 원래 순서대로 그린다.
import {imageFor} from './assets.js';
const caches=new WeakMap();
export function drawCafeFloor(ctx,v){
 const floor=imageFor('tiles/cafe_floor'),wall=imageFor('tiles/cafe_wall');
 const {width,height}=ctx.canvas,dpr=ctx.getTransform().a;
 let c=caches.get(ctx);
 if(!c){c={canvas:ctx.canvas.ownerDocument.createElement('canvas')};caches.set(ctx,c);}
 const {tile:T,ox,oy,cols,rows}=v;
 if(c.width!==width||c.height!==height||c.dpr!==dpr||c.T!==T||c.ox!==ox||c.oy!==oy||c.cols!==cols||c.rows!==rows||c.floor!==floor||c.wall!==wall){
  Object.assign(c,{width,height,dpr,T,ox,oy,cols,rows,floor,wall});
  if(c.canvas.width!==width)c.canvas.width=width;
  if(c.canvas.height!==height)c.canvas.height=height;
  const g=c.canvas.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,width/dpr,height/dpr);
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  const x0=Math.max(0,Math.floor((-ox-1)/T)),y0=Math.max(0,Math.floor((-oy-1)/T));
  for(let y=y0;y<rows&&oy+y*T<v.h;y++)for(let x=x0;x<cols&&ox+x*T<v.w;x++){
   const px=ox+x*T,py=oy+y*T,img=y===0?wall:floor;
   g.fillStyle=y===0?'#e8dbc8':'#f3e8d9';g.fillRect(px,py,T+.5,T+.5);
   if(img){g.globalAlpha=y===0?.5:.22;g.drawImage(img,2,2,img.width-4,img.height-4,px,py,T+.5,T+.5);g.globalAlpha=1;}
   else{g.fillStyle=y===0?'#e9dccb':(x+y)%2?'#f6ead9':'#f1e2cd';g.fillRect(px,py,T+.5,T+.5);}
  }
 }
 // 같은 물리 픽셀에 복사해 소수점 배율에서도 재샘플링하지 않는다.
 ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(c.canvas,0,0);ctx.restore();
}
