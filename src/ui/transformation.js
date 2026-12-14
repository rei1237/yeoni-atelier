import {bloomScene} from './bloom.js';
import { imageFor, loadAssetImages } from '../render/assets.js';
// One bounded cinematic, no gameplay time or state mutation. Owns and cancels its RAF.
export function playTransformation(root,to='cat',onDone=()=>{},sound){
 const lotus=to==='lotus',from=lotus?'yeoni_pig':to==='cat'?'neo':'neo_cat',target=lotus?'yeoni':to==='cat'?'neo_cat':'neo';
 const layer=document.createElement('div');layer.className='nv-transformation';layer.setAttribute('aria-label',lotus?'꽃돼지 연이가 사람 모습으로 변신합니다':to==='cat'?'네오가 영냥이로 변신합니다':'영냥이가 네오로 돌아옵니다');
 const cv=document.createElement('canvas');cv.width=720;cv.height=900;layer.append(cv);root.append(layer);root.classList.add('transforming');
 const ctx=cv.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,start=performance.now(),duration=reduced?350:2800;
 let raf=0,done=false;const ease=t=>t*t*(3-2*t),clamp=t=>Math.max(0,Math.min(1,t));
 const clean=()=>{if(done)return;done=true;cancelAnimationFrame(raf);layer.remove();root.classList.remove('transforming');cancel.running=false;};
 const cancel=()=>clean();cancel.running=true;
 const art=key=>key==='yeoni_pig'?'expedition/yeoni_letter':'portraits/'+key;
 loadAssetImages(undefined,{keys:[art(from),art(target)]});
 const draw=sound&&!reduced?bloomScene(ctx,lotus):null;
 let bloom=false;
 if(sound){
  const caption=document.createElement('p');
  caption.textContent=lotus?'연꽃이 피어나자, 연이는 두 팔로 루나를 꼭 안았다.':'모자 끝의 달빛이 걷히자 네오가 앞치마를 둘렀다.';
  layer.append(caption);
  sound('rise');
 }
 function actor(key,alpha,scale=1,canvas=ctx){
  const img=imageFor(art(key));if(!img||alpha<=0)return;
  const w=key==='yeoni_pig'?480:img.width,h=key==='yeoni'||key==='neo'?660:420,k=Math.min(610/w,h/img.height)*scale;
  canvas.save();canvas.globalAlpha=alpha;canvas.drawImage(img,0,0,w,img.height,360-w*k/2,750-img.height*k,w*k,img.height*k);canvas.restore();
 }
 function render(now){
  if(done)return;const t=clamp((now-start)/duration),p=ease(t);
  if(!bloom&&t>=.5){bloom=true;sound?.('bloom')}
  ctx.clearRect(0,0,720,900);
  if(draw)draw(t,actor,from,target);
  else{
  const wash=ctx.createRadialGradient(360,490,10,360,490,440);wash.addColorStop(0,'rgba(32,23,65,.74)');wash.addColorStop(1,'rgba(9,13,34,0)');ctx.fillStyle=wash;ctx.fillRect(0,0,720,900);
  actor(from,1-clamp((p-.30)/.26),1-clamp((p-.34)/.22)*.07);
  actor(target,clamp((p-.48)/.25),.94+.06*ease(clamp((p-.5)/.4)));
  if(!reduced){
   const energy=Math.sin(Math.PI*p),glow=ctx.createRadialGradient(360,500,5,360,500,300);
   glow.addColorStop(0,'rgba(255,243,210,'+(energy*.65)+')');glow.addColorStop(.45,'rgba(208,186,255,'+(energy*.23)+')');glow.addColorStop(1,'rgba(208,186,255,0)');ctx.fillStyle=glow;ctx.fillRect(0,100,720,740);
   ctx.save();ctx.globalCompositeOperation='lighter';
   for(let n=0;n<3;n++){
    ctx.beginPath();const phase=p*Math.PI*2.2+n*2.1;
    for(let j=0;j<=90;j++){const a=j/90*Math.PI*1.55+phase,rx=180+n*30,x=360+Math.cos(a)*rx,y=520+Math.sin(a)*60+(j/90-.5)*(-420*(1-p));j?ctx.lineTo(x,y):ctx.moveTo(x,y);}
    ctx.strokeStyle=n%2?'rgba(202,181,255,'+(energy*.8)+')':'rgba(255,220,151,'+(energy*.85)+')';ctx.lineWidth=2.4;ctx.stroke();
   }
   for(let n=0;n<32;n++){
    const a=n*2.399+p*2.8,r=90+(n%9)*20*(1-p*.6),x=360+Math.cos(a)*r,y=650-(p*620+n*27)%620,alpha=energy*(.4+(n%4)*.15);
    ctx.fillStyle='rgba(255,235,193,'+alpha+')';ctx.beginPath();ctx.ellipse(x,y,1.5+n%3,2+n%2,0,0,Math.PI*2);ctx.fill();
   }
   ctx.restore();
  }
  }
  if(t<1)raf=requestAnimationFrame(render);else{clean();onDone();}
 }
 raf=requestAnimationFrame(render);return cancel;
}

