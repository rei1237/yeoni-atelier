// 외전 합주 「장부를 넘겨」. 녹음이나 네트워크 없이 악보에서 직접 만든 PCM을 기존 공연 시계로 재생한다.
import {QUARTET_TRACK,scoreBars,EIGHTH,quartetTime} from '../data/quartet.js';

const rate=24000,tau=Math.PI*2;
const scale=[0,60,62,64,65,67,69,71,72,74,76];
// 저음과 오른손 화음. Fmaj9 – G6 – Em7 – Am7, 두 번째 구절은 Dm7에서 Cmaj9으로 돌아온다.
const chord={
 F:[41,57,60,64,67],G:[43,59,62,64,67],E:[40,55,59,62,64],
 A:[33,55,57,60,64],D:[38,53,57,60,65],C:[36,55,59,62,64]
};
function tone(voice,midi,ms){
 const pcm=new Float32Array(Math.round(rate*ms/1000));
 const freq=440*2**((midi-69)/12),sin=Math.sin;
 const attack=voice==='keys'?.012:voice==='reed'?.022:.003;
 for(let i=0;i<pcm.length;i++){
  const t=i/rate,x=tau*freq*t;
  const env=Math.min(1,t/attack,(pcm.length-i)/(rate*.035));
  let y;
  switch(voice){
   case 'bass': y=(sin(x)+.28*sin(2*x)+.14*sin(3*x))*Math.exp(-4*t);break;
   case 'keys': y=sin(x+.75*Math.exp(-12*t)*sin(2*x)) * Math.exp(-3*t);break;
   case 'bell': y=(sin(x)+.32*sin(x*2.007)+.18*sin(x*3.99))*Math.exp(-6*t);break;
   case 'reed': y=(sin(x+.08*sin(tau*5*t))+.18*sin(3*x))*Math.exp(-1.5*t);break;
   case 'lead': y=(sin(x)+.42*sin(x*1.004)+.21*sin(2*x))*Math.exp(-2.4*t);break;
   case 'kick': y=sin(tau*(48*t+2.1*(1-Math.exp(-60*t))))*Math.exp(-14*t);break;
   default:{
    // 합성 시머와 스네어의 짧은 잡음도 같은 박자마다 똑같이 재생한다.
    const raspy=sin(x*1.73+4*sin(x*.71)+2*sin(x*2.31));
    y=voice==='hat'?(raspy+.48*sin(1.91*x))*Math.exp(-52*t):
     (raspy*.68+.62*sin(tau*185*t))*Math.exp(-20*t);
   }
  }
  pcm[i]=env*y;
 }
 return pcm;
}

function arrange(){
 const length=rate*QUARTET_TRACK.duration/1000;
 const left=new Float32Array(length),right=new Float32Array(length),cache=new Map();
 function play(at,voice,midi,ms,volume,pan=0){
  const k=voice+'/'+midi+'/'+ms;
  if(!cache.has(k))cache.set(k,tone(voice,midi,ms));
  const sound=cache.get(k),start=Math.round(at*rate/1000);
  const l=volume*(1-pan),r=volume*(1+pan);
  for(let i=0;i<sound.length&&start+i<length;i++){
   left[start+i]+=sound[i]*l;right[start+i]+=sound[i]*r;
  }
 }
 // 첫 계산대 종과 네 박의 카운트인.
 for(let n=0;n<4;n++){
  play(n*500,'bell',[76,79,84,83][n],350,.14);
  play(n*500,'hat',92,90,.09,n%2?.3:-.3);
 }
 for(const [bar,[key,melody]] of scoreBars.entries()){
  const part=Math.floor(bar/4),chorus=part>=4;
  const [bass,...keys]=chord[key];
  const voice=['keys','reed','bell','bass','lead','lead'][part];
  for(let step=0;step<8;step++){
   const at=quartetTime(bar,step),last=bar===23&&step>=4;
   if(!last){
    if(step===0||step===4||step===3&&part===3||chorus&&step===6)play(at,'kick',0,320,.39);
    if(step===2||step===6)play(at,'snare',86,225,.19,.06);
    play(at,'hat',92,step%2?135:80,step%2?.058:.034,step%2?.28:-.28);
    if(step===0||step===3||step===4||step===7)
     play(at,'bass',bass+(step===3?7:step===7?12:0),step%2?187:435,.23);
   }
   if(step===0||step===3||step===6){
    keys.forEach((note,k)=>play(at+k*7,'keys',note,step===0?655:310,
     step===0?.048:.033,(k-1.5)*.32));
   }
   if(melody[step]==='.')continue;
   const pitch=scale[parseInt(melody[step],16)];
   let sustain=1;
   while(step+sustain<8&&melody[step+sustain]==='.')sustain++;
   const ms=EIGHTH*sustain-28;
   play(at,voice,pitch-(part===3?12:0),ms,part===2?.22:.166);
   if(chorus&&step%2===0)play(at,'bell',pitch+12,ms,.066,.32);
   if(part===5)play(at,'reed',pitch-12,ms,.075,-.32);
  }
 }
 for(const [i,note] of [48,55,64,72,79].entries())play(quartetTime(24)+i*28,'bell',note,1280,.115,(i-2)*.2);
 return [left,right];
}

// 스테레오 16비트 WAV. 짧은 교차 반향을 더하고 큰 소리의 꼭짓점을 부드럽게 누른다.
function render(){
 const channels=arrange(),size=channels[0].length*4;
 const bytes=new Uint8Array(size+44),view=new DataView(bytes.buffer);
 const text=(offset,s)=>bytes.set(new TextEncoder().encode(s),offset);
 const word=(offset,n)=>view.setUint16(offset,n,true);
 const long=(offset,n)=>view.setUint32(offset,n,true);
 text(0,'RIFF');long(4,size+36);text(8,'WAVEfmt ');long(16,16);
 word(20,1);word(22,2);long(24,rate);long(28,rate*4);word(32,4);word(34,16);
 text(36,'data');long(40,size);
 const delay=rate*.375;
 for(const [c,mix] of channels.entries()){
  for(let i=0;i<mix.length;i++){
   const echo=i>=delay?channels[1-c][i-delay]*.112:0;
   view.setInt16(44+4*i+2*c,Math.round(31600*Math.tanh(1.4*(mix[i]+echo))),true);
  }
 }
 return new Blob([bytes],{type:'audio/wav'});
}
let wave;
// 미리 듣기와 재도전은 파형만 공유하고 URL은 각 재생 화면에서 해제한다.
export function quartetURL(){
 wave??=render();
 return URL.createObjectURL(wave);
}
