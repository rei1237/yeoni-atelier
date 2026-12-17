// 화면에서만 재생한다. 전투나 카페 장부의 난수와 시간은 사용하지 않는다.
const lines={
 yeoni:['오늘은 창가부터 채우자!','꿀악! 손님 오셨나?','계산은 내가 할게!'],
 luna:['연이 언니, 빵 냄새 나지?','첫 잔은 내가 나를게!','쟁반은 두 손으로!'],
 luna_sis:['반죽이 잘 부풀었어요.','괜찮아요. 한 판 더 구울게요.','남은 주문부터 볼게요.'],
 neo:['문은 내가 열어 둘게.','잠깐 쉬어도 돼.','다음 잔은 내가 나를게.'],
 neo_cat:['문 앞은 내가 지킨다.','빵 냄새가 여기까지 오는군.','계산대는 네게 맡기겠다.']
};
export function cafeReply(id,worker,open,cat,taps=0){
 const key=id==='neo'&&cat?'neo_cat':id;
 if(open&&key!=='neo_cat'){
  if(worker?.carry)return id==='luna'?'언니, 이 잔부터 나를게!':id==='luna_sis'?'뜨거워요. 먼저 지나갈게요.':'식기 전에 가져갈게!';
  if(worker?.action==='clean')return id==='luna_sis'?'이 자리는 곧 비워 드릴게요.':'여기만 닦으면 돼!';
  if(key==='luna_sis'&&worker?.action==='cook')return '오븐에서 막 꺼내는 중이에요.';
 }
 return lines[key]?.[(taps+(open?2:0))%3]||'오늘도 잘 부탁해요!';
}
const field={
 yeoni:['창가 자리는 지켜야지!','꿀악! 내가 먼저 갈게.','잠깐만, 숨 좀 돌릴게.'],
 neo:['적의 빈틈을 봐라.','이쪽은 내가 맡겠다.','이번엔 다른 녀석 차례다.'],
 luna:['연이 언니, 나 여기 있어!','다친 사람은 내게 와!','다음엔 내가 도울게!'],
 yun:['어디가 약한지 보세.','저 방패는 내게 맡기게.','다음 수를 보세.']
};
export function fieldReply(u){
 const pick=u.acted?2:u.hp*3<=u.maxHp?1:0;
 return field[u.id]?.[pick]||(u.acted?'다음 차례에 만나요.':'준비됐어요!');
}
let bubble;
export function clearReply(){bubble?.remove();bubble=null}
export function replyAt(canvas,rx,ry,text,quiet){
 clearReply();
 const rect=canvas.getBoundingClientRect();
 const b=document.createElement('div');bubble=b;
 b.className='actor-reply';b.setAttribute('role','status');b.textContent=text;
 b.style.cssText='position:fixed;z-index:40;pointer-events:none;max-width:min(235px,78vw);padding:7px 12px;border:1px solid #ad7339;border-radius:15px;background:#fffaf0;color:#48283b;box-shadow:0 3px 9px #41260c38;font:700 14px/1.4 var(--body,sans-serif);word-break:keep-all';
 document.body.append(b);
 const x=Math.min(rect.right-b.offsetWidth-4,Math.max(rect.left+4,rect.left+rx-b.offsetWidth/2));
 const y=Math.min(rect.bottom-b.offsetHeight-4,Math.max(rect.top+4,rect.top+ry-b.offsetHeight));
 b.style.left=x+'px';b.style.top=y+'px';
 if(!quiet)b.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'translateY(-3px)'},{transform:'none'}],{duration:240});
 setTimeout(()=>{if(bubble===b)clearReply()},1650);
}
globalThis.window?.addEventListener?.('resize',clearReply);
globalThis.window?.addEventListener?.('pagehide',clearReply);
