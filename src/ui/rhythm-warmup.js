// 악보·음원·점수와 독립된 손풀기. 판정 시간은 실제 키를 누른 시각부터 잰다.
const letters=['D','F','J','K'];
const prompts=['D를 한 번 눌러요.','J를 꾹 누르다가 불이 차면 놓아요.','F와 K를 함께 눌러요. 마우스는 차례로 눌러도 돼요.'];
const lanes=[[0],[2],[1,3]];
const holdMs=550;
export function warmup(){
 let step=0,flawless=true,started=0;
 const held=new Set();
 const reset=()=>{held.clear();step=0;flawless=true};
 function press(lane,now,mouse=false){
  if(step===3||held.has(lane))return;
  if(!lanes[step].includes(lane)){flawless=false;return '불이 켜진 칸을 찾아봐요.'}
  if(step===0){step++;return}
  held.add(lane);
  if(step===1){started=now;return}
  if(held.size===2){held.clear();step++}
  else if(mouse)return '불이 남은 칸도 눌러요.';
 }
 function release(lane,now,mouse=false){
  if(!held.has(lane)||mouse&&step===2)return;
  held.delete(lane);
  if(step===1&&now-started>=holdMs){step++;return}
  flawless=false;
  return step===1?'조금 더 길게 눌러 봐요.':'첫 손을 떼기 전에 두 번째 칸을 눌러요.';
 }
 return {press,release,reset,held,get step(){return step},get flawless(){return flawless}};
}
export function mountWarmup(guide){
 const game=warmup(),box=document.createElement('div');
 box.className='rh-warm';
 box.innerHTML='<output aria-live="polite"></output><div>'+letters.map((letter,i)=>
  '<button type="button" data-warm="'+i+'">'+letter+'</button>').join('')+'</div><button type="button" hidden>다시 연습</button>';
 guide.lastElementChild.before(box);
 const pads=[...box.querySelectorAll('[data-warm]')],retry=box.lastElementChild;
 const show=hint=>{
  const n=game.step;
  box.querySelector('output').textContent=hint||(n===3?
    game.flawless?'✦ 첫 합주 · 세 동작 모두 한 번에 성공했어요!':'세 동작 성공! 한 번에 모두 맞혀 볼까요?':
    (n+1)+' / 3　'+prompts[n]);
  retry.hidden=n!==3;
  pads.forEach((pad,i)=>{
   const on=lanes[n]?.includes(i)&&!game.held.has(i);
   pad.classList.toggle('next',!!on);
   pad.classList.toggle('held',game.held.has(i));
   pad.setAttribute('aria-label',letters[i]+(on?' 누르기':game.held.has(i)?' 누르는 중':''));
  });
 };
 const press=(lane,mouse)=>show(game.press(lane,performance.now(),mouse));
 const release=(lane,mouse)=>show(game.release(lane,performance.now(),mouse));
 const reset=()=>{game.reset();show()};
 pads.forEach((pad,i)=>{
  pad.onpointerdown=e=>{
   if(e.button!==0)return;
   e.preventDefault();pad.setPointerCapture(e.pointerId);press(i,e.pointerType==='mouse');
  };
  pad.onpointerup=e=>release(i,e.pointerType==='mouse');
  pad.onpointercancel=reset;
  pad.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();if(!e.repeat)press(i,true)}};
  pad.onkeyup=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();release(i,true)}};
 });
 retry.onclick=()=>{reset();pads[0].focus()};
 show();
 return {press,release,reset};
}
