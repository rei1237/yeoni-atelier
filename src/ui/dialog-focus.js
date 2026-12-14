// 시트·이야기가 열리면 키보드 초점을 안에 두고, 닫히면 열었던 버튼으로 돌린다.
export function installDialogFocus() {
  let current=null, opener=null, queued=false, page=null, drawer=null;
  const visit=()=>document.body.classList.contains('expedition-visit');
  const visible = node => node && !node.closest('[hidden]');
  const focusables = node => [...node.querySelectorAll('button, a[href], input, select, [tabindex="0"]'+(visit()?', summary':''))].filter(el=>visible(el)&&el.getClientRects().length&&!el.disabled);
  function sync() {
    queued=false;
    const novel=document.getElementById('novel'), overlay=document.getElementById('overlay'), wrap=document.getElementById('sheet-wrap');
    const world=document.getElementById('world-screen');
    const place=visible(world)?world.querySelector('.island-postcard'):null;
    const next=visible(novel)?novel:visible(overlay)?overlay:visible(wrap)?document.getElementById('sheet'):place;
    document.getElementById('app').inert=!!next;
    world.inert=!!next && !world.contains(next);
    wrap.inert=!!next && next!==document.getElementById('sheet');
    overlay.inert=!!next && next!==overlay;
    // 같은 시트 안에서 수첩 → 인연처럼 화면만 바뀌어도 첫 줄부터 읽는다.
    const visitSheet=visit()&&next?.id==='sheet';
    const marker=visitSheet?next.querySelector('.cook-method,.visit-sheet:not(.cook-sheet),.visit-guide') : null;
    if(!next&&visit()){
      const menu=document.querySelector('.cafe-drawer:not([hidden]) .ledger-tools');
      if(drawer&&!menu&&!current)document.querySelector('.ledger-menu')?.focus({preventScroll:true});
      drawer=menu;
    }
    if(next===current&&page===marker)return;
    page=marker;
    if(next) {
      if(!current)opener=document.activeElement;
      next.setAttribute('role','dialog');next.setAttribute('aria-modal','true');next.tabIndex=-1;
      next.setAttribute('aria-label',next.id==='novel'?'이야기':next.querySelector('h1,h2,h3')?.textContent.replace('✕','').trim()||'안내');
      if(visitSheet)next.scrollTop=0;
      const action=visitSheet&&(next.querySelector('.cook-method button.primary')||next.querySelector('.visit-sheet h2 .close'));
      (action||next.querySelector('.visit-guide [data-action="guide.next"]')||focusables(next)[0]||next).focus({preventScroll:true});
    } else if(opener?.isConnected && !opener.closest('[hidden]')) opener.focus({preventScroll:true});
    current=next;
  }
  new MutationObserver(()=>{if(!queued){queued=true;queueMicrotask(sync);}}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
  document.addEventListener('keydown',e=>{
    if(!current)return;
    if(e.key==='Tab') {
      const items=focusables(current), first=items[0]||current,last=items.at(-1)||current;
      if(e.shiftKey && (document.activeElement===first||!current.contains(document.activeElement))){e.preventDefault();last.focus();}
      else if(!e.shiftKey && (document.activeElement===last||!current.contains(document.activeElement))){e.preventDefault();first.focus();}
    }
    if(e.key==='Escape') {
      if(visit()){
        const secondary=current.querySelector('[data-action="delivery.close"],[data-action="rankup.close"],[data-action="game.room.close"]');
        if(secondary){e.preventDefault();secondary.click();return;}
      }
      const guide=current.querySelector('.visit-guide [data-action="guide.close"]');
      if(guide){e.preventDefault();guide.click();return;}
      const close=current.querySelector('[data-action="confirm.no"], [data-action="lore.close"], [data-action="sheet.close"], [data-action="craft.cancel"], [data-action="world.card.close"], [data-action="world.travel.cancel"]');
      if(close){e.preventDefault();close.click();}
    }
  },true);
  sync();
}
