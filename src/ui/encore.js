import {honors,phrase} from '../game/encore.js';

const letters=['D','F','J','K'];
export const ribbons=marks=>'<span class="rh-ribbons">'+honors.map((title,i)=>'<span class="'+(marks?.[i]?'earned':'')+'">'+(marks?.[i]?'★ ':'☆ ')+title+'</span>').join('')+'</span>';

// 손 순서를 먼저 들려주는 짧은 합주. 연습 중에는 본 공연 명령을 보내지 않는다.
export function rehearsal(host,chart,beat,volume){
 let round=0,index=0,sequence,playing=false,timer,audio,errors=0;
 const box=document.createElement('dialog');
 box.className='rh-echo';box.setAttribute('aria-label','루나와 합주 연습');
 host.append(box);
 box.innerHTML='<header><b>루나와 합주 연습</b><button data-echo="close">선곡으로</button></header>'+
 '<p>먼저 루나가 누르는 순서를 보고, 같은 순서로 따라 쳐요. 시간 제한과 공연 수입은 없어요.</p>'+
 '<div class="echo-strip"></div><output aria-live="polite"></output><div class="echo-pads">'+letters.map((k,i)=>'<button data-pad="'+i+'">'+k+'</button>').join('')+
 '</div><footer><button data-echo="listen">다시 듣기</button><button data-echo="next" disabled>다음 소절</button></footer>';
 const pads=[...box.querySelectorAll('[data-pad]')],out=box.querySelector('output'),next=box.querySelector('[data-echo=next]');
 function note(lane){
  if(!volume||!window.AudioContext)return;
  try{
   audio??=new AudioContext();
   if(audio.state==='suspended')void audio.resume();
   const tone=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
   tone.frequency.value=[392,494,587,784][lane];
   gain.gain.setValueAtTime(.001,now);gain.gain.linearRampToValueAtTime(volume*.13,now+.012);
   gain.gain.exponentialRampToValueAtTime(.001,now+.3);
   tone.connect(gain).connect(audio.destination);tone.start(now);tone.stop(now+.32);
  }catch{}
 }
 function light(lane){
  note(lane);
  pads[lane].animate([{backgroundColor:'#ffdf86',color:'#16192d'},{backgroundColor:'#173048',color:'#fff'}],{duration:beat*.82});
 }
 function show(){
  box.querySelector('.echo-strip').innerHTML=sequence.map((v,i)=>'<b>'+(i<index?letters[v]:'·')+'</b>').join('');
 }
 function listen(){
  box.querySelector('[data-echo=listen]').focus({preventScroll:true});
  clearTimeout(timer);sequence=phrase(chart,round);index=0;playing=true;next.disabled=true;show();
  out.textContent='루나　'+(round+1)+' / 3 소절 · 내 손을 봐!';
  let i=0;
  const tick=()=>{
   if(i===sequence.length){playing=false;out.textContent='이제 네 차례야. 천천히 해도 돼!';return}
   light(sequence[i++]);timer=setTimeout(tick,beat);
  };
  timer=setTimeout(tick,beat);
 }
 function hit(lane){
  if(playing||index===sequence.length)return;
  light(lane);
  if(sequence[index]!==lane){errors++;out.textContent='루나　여기는 '+letters[sequence[index]]+'야. 여기부터 다시 해 보자!';return}
  index++;show();
  if(index<sequence.length){out.textContent=index+' / '+sequence.length+'　잘하고 있어!';return}
  next.disabled=false;next.textContent=round===2?'처음부터':'다음 소절';
  out.textContent=round===2?'세 소절 완주! '+(errors?'어려웠던 음도 끝까지 맞췄어.':'한 번도 안 틀렸어!'):'딱 맞았어! 한 소절 더 해 볼까?';
 }
 function close(){clearTimeout(timer);if(audio)void audio.close();box.close();box.remove()}
 box.onclick=e=>{
  const {echo,pad}=e.target.dataset;
  if(echo==='close')close();
  if(echo==='next'){round=(round+1)%3;if(!round)errors=0;listen()}
  if(echo==='listen')listen();
  if(pad!==undefined)hit(Number(pad));
 };
 box.oncancel=e=>{e.preventDefault();close()};
 box.onkeydown=e=>{
  const lane=letters.indexOf(e.code.startsWith('Key')?e.code.slice(3):e.key.toUpperCase());
  if(lane>=0){e.preventDefault();if(!e.repeat)hit(lane)}
 };
 box.showModal();listen();return close;
}
