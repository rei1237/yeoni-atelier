const letters=['D','F','J','K'];

// 실전 판정과 별개로 손 순서를 짚어 본다. 같은 시각의 키는 어느 손부터 눌러도 된다.
export function studyBar(chart,bar){
 const groups=[];
 for(const note of chart.notes){
  if(note.bar!==bar)continue;
  if(groups.at(-1)?.at!==note.at)groups.push({at:note.at,lanes:[]});
  groups.at(-1).lanes.push(note.lane);
 }
 return groups;
}
export function missedLanes(play){
 const misses=[0,0,0,0];
 if(play)for(const n of play.chart.notes)if(play.states[n.id].phase==='failed')misses[n.lane]++;
 return misses;
}

export function mountReview(root,chart,receipt,play){
 const bar=receipt.missedBars[0];
 if(bar==null)return;
 let groups=studyBar(chart,bar);
 if(!groups.length)return;
 const tally=missedLanes(play);
 const trouble=tally.map((n,l)=>n?letters[l]+' '+n+'개':'').filter(Boolean).join(' · ');
 const box=document.createElement('details');box.className='rh-study';
 box.innerHTML='<summary>놓친 마디 연습 · '+bar+'번째 마디</summary><p>'+(trouble?'놓친 노트　'+trouble+'<br>':'')+'빛나는 키를 순서대로 눌러요. 긴 음은 첫 입력만, 동시 입력은 한 키씩 짚어도 돼요.</p><output aria-live="polite"></output><nav>'+letters.map((k,i)=>'<button type="button" data-study="'+i+'">'+k+'</button>').join('')+'</nav>';
 root.lastElementChild.before(box);
 let step=0,remaining=new Set(groups[0].lanes),rounds=0;
 const keys=[...box.querySelectorAll('[data-study]')];
 if(receipt.missedBars.length>1){
  const picker=document.createElement('nav');
  picker.setAttribute('aria-label','연습할 마디');
  for(const n of receipt.missedBars){
   const part=studyBar(chart,n);
   if(!part.length)continue;
   const b=document.createElement('button');
   b.type='button';b.textContent=n+'마디';
   b.setAttribute('aria-pressed',String(n===bar));
   b.addEventListener('click',()=>{
    groups=part;step=0;rounds=0;remaining=new Set(groups[0].lanes);
    for(const option of picker.children)option.setAttribute('aria-pressed',String(option===b));
    box.querySelector('summary').textContent='놓친 마디 연습 · '+n+'번째 마디';
    show();
   });
   picker.append(b);
  }
  box.querySelector('p').before(picker);
 }
 function show(hint=''){
  keys.forEach((b,l)=>b.classList.toggle('next',remaining.has(l)));
  box.querySelector('output').textContent=hint+(step+1)+' / '+groups.length+'　'+[...remaining].map(l=>letters[l]).join(' + ');
 }
 show();
 keys.forEach((key,l)=>key.addEventListener('click',()=>{
  if(!remaining.delete(l)){show('다시 짚어 보세요　');return;}
  if(!remaining.size){
   step=(step+1)%groups.length;remaining=new Set(groups[step].lanes);
   if(!step){show(++rounds+'회 완주!　');return;}
  }
  show();
 }));
}
