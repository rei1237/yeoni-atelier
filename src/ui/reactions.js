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
// 수금반이 온 날의 대답. 체력이 낮거나 이미 행동했으면 상태 안내가 먼저다.
const answers={
 yeoni:['독촉장 배달은 별 하나!','꿀악! 또 장부야?','영수증은 내가 챙길게!'],
 neo:['빚도 한 줄씩 지워라.','발도장은 서명이 아니다.','장부보다 동료가 먼저다.'],
 luna:['언니, 잔돈은 내 주머니에!','독촉장에 빵 냄새 묻었어!','연이 언니, 같이 세자!'],
 luna_sis:['괜찮아요. 잔돈은 맞아요.','밀린 건 빵 주문뿐이면 좋겠네요.','영수증은 앞치마에 있어요.'],
 yun:['장부의 빈틈부터 보세.','도장부터 확인하게.','저 자물쇠는 내게 맡기게.'],
 moka:['독촉장 운율은 별 반 개.','빚은 뚝, 매출은 쑥!','영수증, 구기지 마.'],
 solv:['잔돈 소리에 박자 맞춰!','장부 넘길 때, 하나 둘!','첫 박은 내가 줄게.'],
 bambi:['동전이 딸랑, 들었어?','이 박자, 후렴에 쓰자.','마감 종에 화음 넣어 볼까?'],
 lune:['저 도장, 달처럼 둥글어.','마지막 장에 별 하나!','불빛 따라 같이 와!'],
 raven:['종소리 뒤에 들어가라.','장부 뒤를 조심해.','발소리가 한 박 늦군.'],
 museong:['가게 문은 내가 지키지.','저 짐부터 내려놓게.','장부 펼 자리를 비워 두지.'],
 seohanbi:['영수증이 바람에 날려요.','저 발자국을 따라가요.','제 뒤로 오세요.']
};
export function fieldReply(u,s){
 const pick=u.acted?2:u.hp*3<=u.maxHp?1:0;
 const n=s?.operation?.n;
 if(!pick&&n&&s.prep.collection&&answers[u.id]){
  const index=(n+s.round-2)%4;
  if(answers[u.id][index])return answers[u.id][index];
 }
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
