import {SUPPLY_ORDER} from '../data/hunt-supplies.js';

const quickButton='.hunt-quickslots button, .hunt-petal, .hunt-pause, .trail-open';
const shortcuts={KeyP:'.hunt-pause',KeyM:'.hunt-map-toggle',KeyF:'.trail-open',KeyQ:'.hunt-petal'};

// 브라우저는 이동 중 두 번째 손가락의 탭에서 click을 생략할 수 있다.
// 버튼 위에서 눌렀다 놓은 경우만 기존 click 경로로 한 번 전달한다.
export function bindHuntControls(root, stick, ready) {
  let held=null, completed=null;
  root.addEventListener('pointerdown',e=>{
    completed=null;
    if(e.isPrimary)held=null;
    if(e.pointerType!=='touch'||e.isPrimary||!stick.joy.active||!stick.enabled||held)return;
    const button=e.target.closest(quickButton);
    if(!button||button.getAttribute('aria-disabled')==='true')return;
    held={id:e.pointerId,button};
  });
  const cancel=e=>{if(e.pointerId===held?.id)held=null;};
  root.addEventListener('pointercancel',cancel);
  root.addEventListener('lostpointercapture',cancel);
  root.addEventListener('pointerup',e=>{
    if(!held||e.pointerId!==held.id)return;
    const {button}=held;
    held=null;
    completed=e.pointerId;
    if(!stick.enabled||!ready()||!button.isConnected||button.getAttribute('aria-disabled')==='true')return;
    if(button.contains(root.elementFromPoint(e.clientX,e.clientY)))button.click();
  });
  root.addEventListener('click',e=>{
    if(completed!==null&&e.pointerId===completed&&e.pointerType==='touch'){
      e.preventDefault();
      e.stopImmediatePropagation();
      completed=null;
    }
  },true);

  root.addEventListener('keydown',e=>{
    if(e.repeat||e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||root.hidden||
      e.target.closest?.('input,textarea,select,[contenteditable=true]'))return;
    const h=ready();
    if(!h)return;
    const item=/^[1-5]$/.test(e.key)?SUPPLY_ORDER[Number(e.key)-1]:null;
    const target=h.paused ? (e.code==='KeyP'?'#overlay [data-action="resume"]':null)
      : item ? '.hunt-quickslots [data-id="'+item+'"]' : shortcuts[e.code];
    const button=target&&root.querySelector(target);
    if(!button||button.closest('[inert]'))return;
    e.preventDefault();
    button.click();
  });
}
