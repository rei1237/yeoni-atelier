import {eventTime} from './rhythm-clock.js';

// 사용자 터치로만 짧은 기준음을 만들고 출력 시계에 가장 가까운 박을 한 번씩 채집한다.
export async function startCalibration(root,{volume,apply,onClose}){
  const controller=new AbortController();
  const context=new AudioContext();
  const bus=context.createGain();bus.gain.value=volume*.24;bus.connect(context.destination);
  let closed=false,timer=0;
  const close=()=>{
    if(closed)return;closed=true;clearTimeout(timer);controller.abort();bus.disconnect();
    void context.close().catch(()=>{});root.remove();onClose();
  };
  try{await context.resume();}catch(e){close();throw e;}
  if(!root.isConnected){close();return close;}
  const step=.5,start=context.currentTime+.55,samples=[],used=new Set();
  root.innerHTML='<h3>터치 박자 보정</h3><p>기준음을 듣고 같은 박자에 여섯 번 이상 누르세요.</p><button class="rh-tap-cal" type="button">박자 누르기</button><p aria-live="polite">준비 중</p><div><button type="button" data-cal="apply" disabled>입력 보정 적용</button> <button type="button" data-cal="close">닫기</button></div>';
  const hint=root.querySelector('[aria-live]'),button=root.querySelector('.rh-tap-cal'),accept=root.querySelector('[data-cal=apply]');
  for(let i=0;i<20;i++){
    const at=start+i*step,osc=context.createOscillator(),volume=context.createGain();
    osc.frequency.value=i%4===0?990:720;
    volume.gain.setValueAtTime(.001,at);volume.gain.exponentialRampToValueAtTime(.8,at+.004);
    volume.gain.exponentialRampToValueAtTime(.001,at+.055);
    osc.connect(volume);volume.connect(bus);osc.start(at);osc.stop(at+.06);
    osc.onended=()=>{osc.disconnect();volume.disconnect();};
  }
  const median=()=>{const values=[...samples].sort((a,b)=>a-b);const i=Math.floor(values.length/2);return Math.max(-240,Math.min(240,Math.round((values[i]+values[Math.floor((values.length-1)/2)])/2)));};
  const tap=e=>{
    if(e.type==='keydown'&&(!['Space','Enter'].includes(e.code)||e.repeat))return;
    e.preventDefault();
    const stamp=eventTime(e.timeStamp);
    const out=context.getOutputTimestamp?.();
    const soundTime=out?.performanceTime>0?out.contextTime+(stamp-out.performanceTime)/1000:context.currentTime-(performance.now()-stamp)/1000;
    const index=Math.round((soundTime-start)/step);
    if(index<0||index>=20||used.has(index))return;
    used.add(index);samples.push((soundTime-start-index*step)*1000);
    hint.textContent='입력 '+samples.length+'회 · 보정값 '+median()+' ms';
    accept.disabled=samples.length<6;
  };
  button.addEventListener('pointerdown',tap,{signal:controller.signal});button.addEventListener('keydown',tap,{signal:controller.signal});
  accept.addEventListener('click',()=>{if(samples.length>=6){apply(median());close();}},{signal:controller.signal});
  root.querySelector('[data-cal=close]').addEventListener('click',close,{signal:controller.signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)close();},{signal:controller.signal});
  timer=setTimeout(()=>{hint.textContent=samples.length>=6?'측정한 보정값 '+median()+' ms를 적용할 수 있어요.':'수집한 입력이 부족해요. 닫고 다시 시도해 주세요.';},10700);
  button.focus();return close;
}
