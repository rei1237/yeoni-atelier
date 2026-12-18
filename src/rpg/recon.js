import {sightings} from './sighting.js';
import {pos} from './board.js';
import {cam,draw,focus,center} from './paint.js';
import {threatZones} from './techniques.js';
import {raider,tactics} from './raiders.js';
import {side} from './pointer.js';

// 원정 명령이나 되감기와 독립적인 읽음 표시. 대화 중에는 맵만 활성 상태로 그린다.
export function recon(s,canvas,key,face,restore,manual=false,only){
 const scenes=sightings(s,only).filter(a=>manual||localStorage.getItem(key+'.sight.'+a.id)!=='1');
 if(!scenes.length)return;
 const saved={...cam},box=document.createElement('dialog');
 box.className='recon';box.setAttribute('aria-label','정찰 대화');
 document.body.append(box);
 box.innerHTML='<div class="reticle"></div><section><div class="callout" aria-live="polite"></div><nav><button data-way="skip">건너뛰기</button><button data-way="prev">이전</button><button data-way="next">다음</button></nav></section>';
 let n=0;
 const way=id=>box.querySelector('[data-way="'+id+'"]');
 function frame(){
  const {enemy}=scenes[n],p=pos(enemy),r=canvas.getBoundingClientRect();
  focus(p);cam.zoom=Math.min(1.6,Math.max(1,r.width/1150));
  if(innerHeight>580)cam.y+=60;
  else if(innerWidth>innerHeight)cam.x+=innerWidth*.42;
  draw(canvas,s,{inspect:enemy.id,recon:true,zones:threatZones(s,enemy)});
  const [x,y]=center(p),top=r.top+cam.top+y*cam.size/100;
  box.classList.toggle('high',top>innerHeight*.56);
  const ring=box.firstElementChild;
  box.classList.toggle('right',r.left+cam.left+x*cam.size/100<innerWidth/2);
  Object.assign(ring.style,{top:top+'px',left:r.left+cam.left+x*cam.size/100+'px',width:cam.size*1.29+'px'});
 }
 function page(){
  const {enemy,trait,lines}=scenes[n];
  const info=raider(enemy),intent=s.intents.find(i=>i.id===enemy.id),count=intent?.hits.length||0;
  const action=intent?.retargeted?'대상 재조준':count?'이번 공격 '+count+'칸':intent?.fallbackCells?.length?'사거리 안에서 재조준':'이번 턴 공격 없음';
  box.querySelector('.callout').innerHTML=
   '<header><div><small>적 정찰　'+(n+1)+' / '+scenes.length+'</small><b>'+enemy.name+'</b></div>'+
   '<strong>약점　'+tactics[info.weak]+' +2</strong></header>'+
   '<div class="exchange">'+lines.map(([u,line])=>'<article>'+face(u)+'<p><b>'+u.name+'</b>'+line+'</p></article>').join('')+'</div>'+
   '<aside><span>'+side(s,pos(enemy))+' · '+trait+'</span><strong>'+action+'</strong></aside>';
  way('skip').hidden=scenes.length===1;
  way('prev').hidden=scenes.length===1;
  way('prev').disabled=n===0;
  way('next').textContent=n===scenes.length-1?'전장으로':'다음 정찰　›';
  frame();way('next').focus({preventScroll:true});
 }
 const observer=new ResizeObserver(frame);
 function finish(){
  observer.disconnect();
  if(!manual)try{for(const a of scenes)localStorage.setItem(key+'.sight.'+a.id,'1')}catch{}
  box.close();box.remove();Object.assign(cam,saved);restore();
 }
 box.onclick=e=>{
  const op=e.target.dataset.way;
  if(op==='skip'||op==='next'&&n===scenes.length-1)return finish();
  if(op==='next'||op==='prev'){n+=op==='next'?1:-1;page()}
 };
 box.oncontextmenu=box.oncancel=e=>{e.preventDefault();finish()};
 box.onkeydown=e=>{
  e.stopPropagation();
  if(e.repeat&&['Enter',' '].includes(e.key))e.preventDefault();
  if(e.key==='ArrowLeft')way('prev').click();
  if(e.key==='ArrowRight')way('next').click();
 };
 box.showModal();page();observer.observe(canvas);
}
