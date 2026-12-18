// 앨범 채보 추출. PCM은 여기서만 쓰고 박 시각·악센트·무대 배역만 남긴다.
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const alphabet='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
const members=['solv','bambi','lune','raven'],names=['솔브','밤비','루네','레이븐'];

// 한 프레임씩 겹쳐 읽는 Hann 창 FFT. 같은 소리가 이어지는 동안은 세지 않고
// 저음·중음·고음 각각에서 새로 커진 성분을 모은다.
function spectrum(samples,rate,hop){
 const size=512,half=size/2,n=Math.ceil(samples.length/hop);
 const reverse=[],window=[],cos=[],sin=[];
 for(let i=0;i<size;i++){
  const phase=i*2*Math.PI/size;
  window.push(.5-.5*Math.cos(phase));cos.push(Math.cos(phase));sin.push(-Math.sin(phase));
  let x=0;
  for(let k=1;k<size;k*=2)x=2*x+Number(!!(i&k));
  reverse.push(x);
 }
 const re=new Float64Array(size),im=new Float64Array(size),last=new Float64Array(half);
 const bands=[0,1,2].map(()=>new Float32Array(n)),energy=new Float32Array(n);
 const bass=Math.round(size*190/rate),middle=Math.round(size*1700/rate);
 for(let frame=0;frame<n;frame++){
  const start=frame*hop-half;
  im.fill(0);
  let power=0;
  for(let i=0;i<size;i++){
   const sample=(samples[start+i]||0)*window[i];
   re[reverse[i]]=sample;power+=sample*sample;
  }
  energy[frame]=Math.sqrt(power/size);
  for(let step=1;step<size;step*=2){
   const stride=half/step;
   for(let base=0;base<size;base+=2*step){
    for(let a=base,k=0;a<base+step;a++,k+=stride){
     const b=a+step,r=cos[k]*re[b]-sin[k]*im[b],j=cos[k]*im[b]+sin[k]*re[b];
     re[b]=re[a]-r;im[b]=im[a]-j;
     re[a]+=r;im[a]+=j;
    }
   }
  }
  for(let i=1;i<half;i++){
   const mag=Math.log1p(2*Math.sqrt(re[i]*re[i]+im[i]*im[i]));
   const onset=mag-last[i];last[i]=mag;
   if(onset>0)bands[i<=bass?0:i<=middle?1:2][frame]+=onset;
  }
 }
 const flux=new Float32Array(n);
 for(const [band,values] of bands.entries()){
  const raw=values.slice(),mean=raw.reduce((a,b)=>a+b,0)/n;
  let sum=0;
  for(let i=-25;i<n;i++){
   sum+=(raw[i+25]||0)-(raw[i-26]||0);
   if(i<0)continue;
   const local=sum/51;
   const ratio=Math.max(0,values[i]-.85*local)/(.001+mean*.4+local);
   values[i]=ratio/(1+ratio*.075);
   flux[i]+=values[i]*[.42,.34,.24][band];
  }
 }
 // 드문 하이햇이 저음보다 커지는 것을 막고, 음량이 작은 도입부의 펄스도 남긴다.
 const loud=energy.slice().sort()[Math.floor(n*.90)]||1;
 for(let i=0;i<n;i++)flux[i]*=.52+.48*Math.min(1.25,Math.max(energy[i],energy[i+1]||0,energy[i+2]||0)/loud);
 return {flux,bass:bands[0],energy,loud};
}

// 1~4박 길이의 반복이 같이 맞는 템포를 찾는다. 반 박을 한 박으로 세는 오류를 줄인다.
function pulse(flux,ms,knownPeriod){
 const fastest=60000/(186*ms),slowest=60000/(68*ms);
 const smooth=flux.map((v,i)=>v+.64*((flux[i-1]||0)+(flux[i+1]||0)));
 function estimate(start,end,anchor){
  const corr=new Float64Array(Math.ceil(slowest*4)+4);
  for(let lag=1;lag<corr.length;lag++){
   let dot=0;
   for(let i=start+lag;i<end;i++)dot+=smooth[i]*smooth[i-lag];
   corr[lag]=dot/Math.max(1,end-start-lag);
  }
  const value=d=>{
   const k=Math.floor(d);
   return corr[k]+(d-k)*(corr[k+1]-corr[k]);
  };
  let period=anchor||60000/(120*ms),best=0;
  for(let t=fastest;t<=slowest;t+=.25){
   if(anchor&&Math.abs(Math.log(t/anchor))>.32)continue;
   const score=(value(t)+.55*value(2*t)+.34*value(3*t)+.32*value(4*t)+.24*value(.5*t))*
    Math.exp(-.58*Math.log(t*124*ms/60000)**2-(anchor?1.1*Math.log(t/anchor)**2:0));
   if(score>best){best=score;period=t}
  }
  return period;
 }
 const global=knownPeriod||estimate(0,flux.length);
 const periods=[];
 for(let i=0;i<flux.length+200;i+=200){
  periods.push(estimate(Math.max(0,i-600),Math.min(flux.length,i+600),global));
 }
 return i=>periods[Math.floor(i/200)]*(1-i%200/200)+periods[Math.floor(i/200)+1]*(i%200/200);
}

// 직전 박 후보들을 모두 비교해 강한 당김음 하나 때문에 뒷부분 전체가 밀리지 않게 한다.
function beatPath({flux,bass,energy,loud},ms,fixed){
 // 짧은 편곡과 음원이 일치할 때는 마지막 확정 박에서부터만 경로를 찾는다.
 // 후반부가 반 박 밀리거나 BPM이 절반으로 잡혀도 접합부에서 음표를 겹치지 않는다.
 const span=Math.min(8,fixed.length-1);
 const knownPeriod=span>0?(fixed.at(-1)-fixed.at(-1-span))/(span*ms):null;
 const weighted=flux.map((v,i)=>v*(.5+Math.min(12,(energy[i]+(energy[i+1]||0))/loud)**.7));
 const period=pulse(weighted,ms,knownPeriod),n=flux.length;
 const score=new Float64Array(n),prev=new Int32Array(n);
 const audible=Math.max(.00008,energy.reduce((a,b)=>Math.max(a,b),0)*.012);
 const startFrame=energy.findIndex(v=>v>audible),end=energy.findLastIndex(v=>v>audible);
 if(startFrame<0||end-startFrame<100)throw Error('분석할 수 있는 소리 구간이 너무 짧아요.');
 const first=fixed.length?Math.round(fixed.at(-1)/ms):startFrame;
 if(first>=end)return fixed;
 for(let i=first;i<=end;i++){
  const t=knownPeriod&&i-first<knownPeriod*1.5?knownPeriod:period(i);
  let best=fixed.length&&i>first?-Infinity:0,from=-1;
  for(let j=Math.max(first,Math.ceil(i-1.32*t));j<=i-.74*t;j++){
   const v=score[j]-38*((i-j)/t-1)**2;
   if(v>best){best=v;from=j}
  }
  score[i]=best+.03+flux[i]+.15*bass[i];
  prev[i]=from;
 }
 let last=end;
 const lookback=period(end)*(fixed.length?1.32:1);
 for(let i=Math.max(first,Math.round(end-lookback));i<end;i++)if(score[i]>score[last])last=i;
 const path=[];
 for(let i=last;i>=first;i=prev[i])path.push(i);
 path.reverse();
 if(fixed.length)return fixed.concat(path.slice(1).map(i=>Math.round(i*ms)));
 if(path.length<4)throw Error('박자를 찾을 수 없어요.');
 const accents=[0,0,0,0];
 for(const [k,i] of path.entries()){
  const attack=Math.max(energy[i],energy[i+1]||0,energy[i+2]||0);
  accents[k%4]+=(flux[i]+.6*bass[i])*(.5+Math.min(15,attack/loud));
 }
 const phase=accents.indexOf(Math.max(...accents));
 // 첫 마디보다 앞선 못갖춘마디의 신호도 남기되, 음원 시작 이전에는 음표를 만들지 않는다.
 const start=phase&&path[phase]*ms<1600?phase:0;
 return path.slice(start).map((i,k,a)=>{
  const smooth=k&&k<a.length-1?(a[k-1]+a[k+1])/2:i;
  return Math.round((i+.26*(smooth-i))*ms);
 });
}

function phrases(beats,energy){
 const bars=Math.ceil(beats.length/4),sections=[];
 // 보컬 식별이 아닌 무대 배역이다. 여덟 마디 근처의 음량 변화점에서 담당을 넘긴다.
 const spans=[];
 for(let bar=0;bar<bars;){
  let next=Math.min(bars,bar+8),best=0;
  if(bars<40)next=Math.ceil(bars*(spans.length+1)/Math.min(5,bars));
  else if(bars-next<=3)next=bars;
  else for(let b=bar+6;b<=bar+10&&b<bars-2;b++){
   const e=energy[b]-energy[b-1];
   const score=Math.abs(e)+.075*(b===bar+8)-.02*Math.abs(b-bar-8);
   if(score>best){best=score;next=b}
  }
  const level=energy.slice(bar,next).reduce((a,b)=>a+b,0)/(next-bar);
  spans.push({bar,level});bar=next;
 }
 const loud=spans.map(s=>s.level).sort((a,b)=>b-a)[Math.floor(spans.length/4)];
 let solo=0;
 for(const [i,{bar,level}] of spans.entries()){
  const last=i===spans.length-1;
  const ensemble=last||i>=2&&level>=loud&&sections.at(-1).member&&spans.length-i-2>=members.length-solo;
  const role=solo%members.length;
  sections.push({bar:bar+1,at:beats[bar*4],member:ensemble?null:members[role],
   name:ensemble?(last?'마지막 합창':'후렴'):names[role]});
  if(!ensemble)solo++;
 }
 return sections;
}

export function analyze(samples,rate,ticks=null){
 if(!Number.isFinite(rate)||rate<8000||samples.length<rate*4)throw Error('PCM과 표본 주파수를 확인해 주세요.');
 const hop=Math.round(rate/100),ms=1000*hop/rate;
 const data=spectrum(samples,rate,hop),{flux,energy}=data;
 const duration=Math.round(samples.length*1000/rate);
 if(ticks?.length&&(!Array.isArray(ticks)||ticks.length<7||
  ticks.some((t,i)=>!Number.isInteger(t)||t<0||t>=duration||i>0&&t<=ticks[i-1])))throw Error('기존 채보의 시각을 확인해 주세요.');
 const fixed=(ticks||[]).filter((_,i)=>i%2===0);
 const beats=beatPath(data,ms,fixed);
 const gaps=beats.slice(1).map((t,i)=>t-beats[i]).sort((a,b)=>a-b);
 const median=gaps[Math.floor(gaps.length/2)];
 const steady=gaps.filter(t=>Math.abs(t-median)<median*.13);
 const bpm=Math.round(600000*steady.length/steady.reduce((a,b)=>a+b,0))/10;
 const loud=data.loud;
 const barEnergy=[];
 let accents='';
 for(const [b,t] of beats.entries()){
  const delta=(beats[b+1]??t+median)-t;
  const first=Math.round(t/ms),end=Math.min(energy.length,Math.round((t+delta)/ms));
  let sum=0;
  for(let i=first;i<end;i++)sum+=energy[i];
  const level=clamp(Math.round(15*sum/Math.max(1,end-first)/loud),0,15);
  const bar=Math.floor(b/4);
  barEnergy[bar]=(barEnergy[bar]||0)+level/60;
  // 박당 5글자. 음량·저음 강조와 16분음표 네 자리의 세기 및 박에서 벗어난 시각을 저장한다.
  accents+=alphabet[level+(data.bass[first]>2?16:0)];
  for(let j=0;j<4;j++){
   const center=t+j*delta/4,radius=Math.min(delta*.123,70);
   let peak=0,offset=0;
   for(let i=Math.ceil((center-radius)/ms);i<=(center+radius)/ms;i++){
    if(flux[i]>peak){peak=flux[i];offset=Math.round((i*ms-center)/10)}
   }
   const power=Number(peak>.42)+Number(peak>1.1)+Number(peak>2.4);
   accents+=alphabet[power*16+8+(j===0&&b<fixed.length?0:offset)];
  }
 }
 return {duration,bpm,beats,sections:phrases(beats,barEnergy),accents};
}

// 한 손이 홀드 중이면 반대 손만 쓴다. 가까운 두 음은 양손을 번갈아 치고
// 같은 레인의 판정 구간(±140ms)은 겹치지 않게 한다.
export function arrange({beats,bpm,duration,accents,sections},difficulty){
 const tier=['easy','normal','hard'].indexOf(difficulty);
 if(tier<0)throw Error('난이도를 확인해 주세요.');
 const notes=[],hand=[0,0],finger=[0,0,0,0],endAt=duration-600;
 const gap=[305,175,108][tier],rest=[240,175,135][tier];
 let previous=-Infinity,lastHand=1,section=0,serial=0;
 const motif=[0,1,1,0,1,0,0,1];
 for(const [b,time] of beats.entries()){
  if(time>endAt+70)break;
  const bar=Math.floor(b/4)+1,beat=b%4;
  if(sections[section+1]?.bar===bar)section++;
  const chorus=sections[section]?.member===null;
  const code=alphabet.indexOf(accents[b*5]),level=code%16,kick=code>=16;
  const delta=(beats[b+1]??time+60000/bpm)-time;
  const marks=[1,2,3,4].map(j=>alphabet.indexOf(accents[b*5+j]));
  const strength=marks.map(x=>x>>4);
  if(!level&&!strength.some(Boolean))continue;
  for(let j=0;j<4;j++){
   const accent=strength[j],strong=accent>=2;
   if(j===0){
    if(!accent&&!level)continue;
    if(tier===0&&beat%2&&!(strong&&beat===3&&chorus&&bar%2===0))continue;
    if(tier===1&&!accent&&beat%2&&level<5)continue;
   }else if(j===2){
    if(!tier||!accent)continue;
    if(tier===1&&!(strong&&(beat===1||beat===3&&chorus)))continue;
   }else if(tier<2||!strong||accent<=strength[2]&&beat!==3||delta<420)continue;
   const at=Math.round(time+delta*j/4)+(accent?marks[j]%16-8:0)*10;
   if(at<1600||at>endAt||at-previous<gap)continue;
   // 2마디씩 손 순서를 반복한 뒤 안쪽과 바깥쪽을 맞바꾼다.
   const inner=motif[(beat*2+(j>0)+section)%8]^(bar%4>=2?1:0)^Number(kick&&j===0);
   const options=[1-lastHand,lastHand].map(side=>{
    if(hand[side]>at)return -1;
    const lane=side?3-inner:inner;
    if(finger[lane]<=at)return lane;
    const other=lane^1;
    return finger[other]<=at?other:-1;
   }).filter(l=>l!==-1);
   if(!options.length)continue;
   const hit=beat===0&&j===0;
   const pair=options.length===2&&strong&&
    (hit&&bar%[8,4,2][tier]===1||tier===2&&chorus&&beat===2&&!j&&kick);
   const hold=!pair&&hit&&bar%[6,4,2][tier]===0;
   const tail=hold?beats[b+(level>=8&&tier!==2?2:1)]:null;
   const end=tail&&tail<=endAt&&tail-at>=300?tail:null;
   const lanes=pair?options.sort((a,b)=>a-b):[options[0]];
   for(const lane of lanes){
    notes.push({id:serial++,lane,at,end,bar});
    lastHand=lane>>1;
    hand[lastHand]=(end??at)+rest;finger[lane]=Math.max(at+300,hand[lastHand]);
   }
   previous=at;
  }
 }
 return notes;
}
