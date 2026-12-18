// 타격음은 노래와 따로 연결한다. 가벼운 스틱과 막을 두드리는 소리를 짧게 섞는다.
export function strikeVoice(ctx,bus,lane,judge,volume,combo=0,release=false){
 if(!volume||judge==='Miss')return;
 const now=ctx.currentTime;
 const level=volume*(release?.44:judge==='Perfect'?1:judge==='Great'?.78:.55);
 const stereo=ctx.createStereoPanner();
 stereo.pan.value=(lane-1.5)*.26;
 stereo.connect(bus);
 function pulse(type,frequency,target,amount,seconds,delay=0){
  const osc=ctx.createOscillator(),env=ctx.createGain(),start=now+delay;
  osc.type=type;
  osc.frequency.setValueAtTime(frequency,start);
  osc.frequency.exponentialRampToValueAtTime(target,start+seconds*.76);
  env.gain.setValueAtTime(0,start);
  env.gain.linearRampToValueAtTime(level*amount,start+.0018);
  env.gain.exponentialRampToValueAtTime(.0001,start+seconds);
  osc.connect(env).connect(stereo);
  osc.start(start);osc.stop(start+seconds+.005);
 }
 const tone=[185,228,272,335][lane];
 pulse('sine',tone*2,tone*.46,.23,.085);
 pulse('triangle',tone*10,tone*4,.085,.031);
 if(judge==='Perfect')pulse('sine',tone*14,tone*13,.038,.061,.006);
 if(!release&&combo>0&&combo%25===0){
  pulse('sine',1568,1568,.05,.15,.025);
  pulse('sine',2349,2349,.04,.2,.065);
 }
}
export function stageHits(){
 let ctx;
 return {
  unlock(){
   try{
    if(!window.AudioContext)return;
    ctx??=new AudioContext({latencyHint:'interactive'});
    if(ctx.state==='suspended')void ctx.resume().catch(()=>{});
   }catch{/* 음악과 판정은 효과음 없이도 진행한다. */}
  },
  play(hit,volume,combo,release){
   if(ctx?.state==='running')strikeVoice(ctx,ctx.destination,hit.lane,hit.judge,volume,combo,release);
  },
  close(){if(ctx&&ctx.state!=='closed')void ctx.close().catch(()=>{});ctx=null}
 };
}
