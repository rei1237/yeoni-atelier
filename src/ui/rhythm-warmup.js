// 손풀기는 선택한 곡에 나오는 입력 종류만 연습한다. 악보와 무관한 손동작으로 소리·기록 없이 진행한다.
const letters=['D','F','J','K'];
const holdMs=550;
export function warmupPlan(notes,difficulty){
 const holds=notes.filter(note=>note.end!=null).length;
 const chords=notes.filter((note,i)=>notes[i-1]?.at===note.at).length;
 const steps=[{keys:[0]}];
 if(holds)steps.push({keys:[2],hold:true});
 if(chords)steps.push({keys:[1,3]});
 if(!holds&&!chords)steps.push({keys:[2]},{keys:[1]},{keys:[3]});
 if(chords&&difficulty==='hard')steps.push({keys:[0,2]},{keys:[1,2]});
 return {holds,chords,steps};
}
const basics=[{keys:[0]},{keys:[2],hold:true},{keys:[1,3]}];
export function warmup(steps=basics){
 let step=0,flawless=true,started=0;
 const held=new Set();
 const reset=()=>{held.clear();step=0;flawless=true};
 function press(lane,now,mouse=false){
  const goal=steps[step];
  if(!goal||held.has(lane))return;
  if(!goal.keys.includes(lane)){flawless=false;return '불이 켜진 칸을 찾아봐요.'}
  if(goal.hold){started=now;held.add(lane);return}
  held.add(lane);
  if(held.size===goal.keys.length){held.clear();step++}
  else if(mouse)return '불이 남은 칸도 눌러요.';
 }
 function release(lane,now,mouse=false){
  if(!held.has(lane))return;
  const goal=steps[step];
  if(mouse&&!goal.hold)return;
  held.delete(lane);
  if(goal.hold&&now-started>=holdMs){step++;return}
  flawless=false;
  return goal.hold?'조금 더 길게 눌러 봐요.':'첫 손을 떼기 전에 두 번째 칸을 눌러요.';
 }
 function cancel(){held.clear();started=0}
 return {press,release,cancel,reset,held,get step(){return step},get flawless(){return flawless}};
}

function prompt(goal){
 const text=goal.keys.map(i=>letters[i]).join(' + ');
 return goal.hold?text+'를 꾹 누르고 색이 차면 놓아요.':
  goal.keys.length===1?text+' 한 번 누르기':text+' 동시 입력 · 마우스는 차례로 눌러요.';
}
export function mountWarmup(guide,chart,difficulty,label){
 const {steps,holds,chords}=chart?warmupPlan(chart.notes,difficulty):{steps:basics};
 const game=warmup(steps),box=document.createElement('div');
 box.className='rh-warm';
 box.style.setProperty('--warm-hold',holdMs+'ms');
 const detail=chart?(holds||chords?' · 긴 음 '+holds+'개 · 동시 입력 '+chords+'회':' · 짧은 음만 나와요'):'';
 box.innerHTML='<b>무음 손풀기 · '+label+detail+'</b><output aria-live="polite"></output><div>'+letters.map((letter,i)=>
  '<button type="button" data-warm="'+i+'">'+letter+'</button>').join('')+'</div><button type="button" hidden>다시 연습</button>';
 guide.lastElementChild.before(box);
 const pads=[...box.querySelectorAll('[data-warm]')],retry=box.lastElementChild;
 const show=hint=>{
  const n=game.step,goal=steps[n];
  box.querySelector('output').textContent=hint||(!goal?
    game.flawless?'✦ 첫 합주 · 모든 동작을 한 번에 맞혔어요!':'손풀기 성공! 한 번에 모두 맞혀 볼까요?':
    (n+1)+' / '+steps.length+'　'+prompt(goal));
  retry.hidden=!!goal;
  pads.forEach((pad,i)=>{
   const on=goal?.keys.includes(i)&&!game.held.has(i);
   pad.classList.toggle('next',!!on);
   pad.classList.toggle('held',game.held.has(i));
   pad.classList.toggle('long',!!goal?.hold&&game.held.has(i));
   pad.setAttribute('aria-label',letters[i]+(on?' 누르기':game.held.has(i)?' 누르는 중':''));
  });
 };
 const press=(lane,mouse)=>show(game.press(lane,performance.now(),mouse));
 const release=(lane,mouse)=>{if(game.held.has(lane))show(game.release(lane,performance.now(),mouse))};
 const reset=()=>{game.reset();show()};
 const cancel=()=>{if(game.held.size){game.cancel();show('입력이 끊겼어요. 같은 동작을 다시 해 보세요.')}};
 pads.forEach((pad,i)=>{
  pad.onpointerdown=e=>{
   if(e.button!==0)return;
   e.preventDefault();pad.setPointerCapture(e.pointerId);press(i,e.pointerType==='mouse');
  };
  pad.onpointerup=e=>release(i,e.pointerType==='mouse');
  pad.onpointercancel=cancel;
  pad.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();if(!e.repeat)press(i,true)}};
  pad.onkeyup=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();release(i,true)}};
 });
 retry.onclick=()=>{reset();pads[0].focus()};
 show();
 return {press,release,reset,cancel};
}
