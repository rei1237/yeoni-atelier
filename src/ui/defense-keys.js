import {DIRECTIONS,MAPS,terrain,isHero} from '../data/tactics.js';

const arrows={ArrowUp:'north',ArrowRight:'east',ArrowDown:'south',ArrowLeft:'west'};
const aim={KeyW:'north',KeyD:'east',KeyS:'south',KeyA:'west'};

// 전장 테두리에서는 멈추고, 포커스를 받을 수 없는 장식만 건너뛴다.
export function nextDefenseTile(map,origin,code){
 const direction=arrows[code];
 if(!direction||!origin||!MAPS[map])return null;
 const [dx,dy]=DIRECTIONS[direction];
 let {x,y}=origin;
 while(true){
  x+=dx;y+=dy;
  const tile=terrain(map,x,y);
  if(tile==='void')return origin;
  if(tile!=='rock')return {x,y};
 }
}

// 기존 버튼을 누르는 경로로 모은다. DP·쿨다운·세션 검사는 엔진이 그대로 수행한다.
export function defenseKey(e,root,b,selection){
 if(e.defaultPrevented||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||
    e.target.closest?.('select,input,textarea,[contenteditable],dialog'))return;
 const {code}=e;
 const grid=root.querySelector('.tc-grid');
 const cell=(x,y)=>grid.querySelector('[data-x="'+x+'"][data-y="'+y+'"]');
 const point=v=>v&&cell(v.x,v.y);
 const active=e.target.closest?.('[data-tac=tile]');
 const button=op=>root.querySelector('button[data-tac="'+op+'"]');
 const use=()=>{e.preventDefault();e.stopImmediatePropagation();};
 if(arrows[code]){
  use();
  const cursor=active?{x:+active.dataset.x,y:+active.dataset.y}:selection;
  const next=cursor?point(nextDefenseTile(b.map,cursor,code)):grid.querySelector('.tc-legal')||grid.querySelector('button:enabled');
  next?.focus({preventScroll:true});
  return;
 }
 let target;
 if(/^Digit[1-9]$/.test(code)){
  target=root.querySelectorAll('[data-tac=piece]')[Number(code.slice(-1))-1];
 }else if(aim[code]){
  target=root.querySelector('[data-dir="'+aim[code]+'"]');
 }else if(code==='Enter'&&active){
  target=active===point(selection)&&button('confirm')||active;
 }else if((code==='Space'&&active)||code==='KeyP')target=button('pause');
 else if(code==='KeyG')target=button('launch');
 else if(code==='KeyF')target=button('skill');
 else if(code==='KeyH')target=button('suggest');
 if(!target)return;
 use();
 if(e.repeat||target.disabled)return;
 const op=target.dataset.tac;
 target.click();
 if(op==='piece'||op==='suggest'){
  const placed=op==='piece'&&isHero(target.dataset.id)&&b.units.find(unit=>unit.id===target.dataset.id);
  (point(placed)||grid.querySelector('.tc-picked')||grid.querySelector('.tc-legal'))?.focus({preventScroll:true});
 }
}
