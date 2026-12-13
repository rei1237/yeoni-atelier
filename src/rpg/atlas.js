// 원정 지도의 해안과 음영은 고정된 지형 함수에서 그린다. 전투 난수와 독립이다.
const hash=(x,y)=>{
 let a=Math.imul(x,1103515245)^Math.imul(y,1234567);
 a=Math.imul(a^(a>>>16),0x45d9f3b);return ((a^(a>>>16))>>>0)/4294967296;
};
const mix=(a,b,v)=>a+(b-a)*v;
const ease=t=>t*t*(3-2*t);
function noise(x,y){
 const a=Math.floor(x),b=Math.floor(y),u=ease(x-a);
 return mix(mix(hash(a,b),hash(a+1,b),u),mix(hash(a,b+1),hash(a+1,b+1),u),ease(y-b));
}
function height(x,y){
 const d=Math.hypot((x-.51)*1.55,(y-.5)*1.52);
 const lake=Math.hypot((x-.51)*1.23,y-.49);
 const peaks=.18*Math.cos(x*13+y*12)+.14*Math.sin(y*8-x*17);
 let n=0;for(let i=4;i<=256;i*=2)n+=(noise(x*i+7,y*i+6)-.5)*Math.pow(4/i,.78);
 return Math.min(.69-d+.36*n+.15*peaks,(lake-.108)*3+n*.43,.34+peaks+n*.44);
}
export function atlas(canvas,places,roads){
 const W=canvas.width=780,H=canvas.height=930,c=canvas.getContext('2d'),img=c.createImageData(W,H),arr=img.data;
 const elevations=new Float32Array(W*H);
 for(let i=0;i<W*H;i++)elevations[i]=height((i%W)/W,Math.floor(i/W)/H);
 for(let i=0;i<W*H;i++){
  const x=i%W,y=Math.floor(i/W),n=elevations[i],light=Math.max(-65,Math.min(65,((elevations[i-W-1]||n)-n)*4200));
  const color=n<-.09?[30,86,108]:n<-.015?[38,126,141]:n<0?[126,188,176]:n<.017?[238,215,159]:n<.09?[196,182,121]:n<.2?[151,161,100]:n<.31?[94,130,88]:n<.42?[117,116,89]:n<.5?[160,143,118]:[222,218,196];
  const amount=(hash(x,y)-.5)*16+(n<0?light*.13+20*Math.cos(n*12):light)+5*Math.sin((x+y)/95);
  for(let j=0;j<3;j++)arr[4*i+j]=color[j]+amount;
  arr[4*i+3]=255;
 }
 c.putImageData(img,0,0);
 c.scale(W/100,H/100);
 // 가는 등고선, 도로와 이정표
 for(const [a,b] of roads){
  const [x,y]=places[a], [u,v]=places[b];
  c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+(u-x)*.5,y+1,u-(u-x)*.5,v-1,u,v);
  c.strokeStyle='#513736bb';c.lineWidth=.72;c.stroke();c.strokeStyle='#f5dfac';c.lineWidth=.36;c.stroke();
  for(const t of [.25,.75]){
   const z=t*t*(3-2*t),cx=x+(u-x)*(1.5*t-1.5*t*t+t*t*t),cy=y+(v-y)*z+3*t*(1-t)*(1-2*t);
   c.beginPath();c.arc(cx,cy,.48,0,7);c.fillStyle='#fee3aa';c.fill();
  }
 }
 c.save();c.translate(10,13);
 for(let i=0;i<8;i++){
  c.rotate(Math.PI/4);c.beginPath();c.moveTo(-.9,0);c.lineTo(0,i%2?5.6:3.3);c.lineTo(.9,0);c.fillStyle=i%2?'#f6e1b8':'#af9564';c.fill();c.strokeStyle='#614134';c.lineWidth=.16;c.stroke();
 }
 c.restore();
}
