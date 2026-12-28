// 현재 카페가 모은 영수증과 원정 최고 기록만 읽는다. 별도 저장이나 보상 지급은 없다.
import {starBook} from './stars.js';
import {fieldOrder} from './episodes.js';
import {receiptKey} from './requests.js';

const size=value=>Object.keys(value||{}).length;
const goal=(name,done,total=1)=>({name,value:Math.min(total,Math.max(0,Number(done)||0)),total});
const photo=(title,art,who,line,goals)=>({title,art,who,line,goals,open:goals.every(g=>g.value===g.total)});

export function keepsakes(s,career){
 const rewards=s?.ledger?.rewards||{};
 const shifts=s?.stats?.shiftsCompleted||0;
 const stamps=Object.values(s?.guestStamps||{}).filter(n=>n>0).length;
 const journal=s?.farm?.journal;
 const marks=Object.values(s?.encores||{}).some(record=>record?.marks?.some(Boolean));
 const paid=fieldOrder.filter(id=>rewards[receiptKey(id)]).length;
 const moon=Object.keys(rewards).some(k=>k.startsWith('moonwalk:'));
 const stars=starBook(career);
 const cards=[
  photo('내일도 열어요','assets/illustrated/backgrounds/atelier_lit','루나',
   '언니, 문에 걸어 둔 팻말 봤어? 뒷면에 내일도 열어요, 하고 내가 써 놨어!',
   [goal('첫 영업 마치기',shifts)]),
  photo('세 번째 찻잔','assets/illustrated/backgrounds/crafting','루나 언니',
   '두 잔만 내면 꼭 한 잔을 더 찾으시네요. 이젠 발소리만 들어도 어느 잔을 꺼낼지 알아요.',
   [goal('영업 준비에서 서로 다른 약속 달성',stamps,3)]),
  photo('앞치마에 든 봄','assets/illustrated/backgrounds/farm','연이',
   '앞치마에서 꽃잎이 나왔어. 간식 드린 손님이 보낸 엽서랑 같이 눌러 둬야지.',
   [goal('농장 산책에서 풍경 발견',size(journal?.found),3),goal('간식 시식으로 엽서 받기',size(journal?.cards))]),
  photo('마지막 박수','assets/illustrated/backgrounds/host_opening','모카',
   '박자 한 번 놓쳤어. …누가 앙코르 해 달래? 한 곡만 더 해 봐.',
   [goal('공연 도장 받기',marks),goal('오늘의 약속 달성',stamps)]),
  photo('창가의 등불','art/routes/region0','영냥이',
   '바깥에선 이 창이 가장 먼저 보인다. 불 켜 둘 사람은 있으니 천천히 돌아와라.',
   [goal('사냥에서 체력 70% 이상으로 단계 완료',moon),goal('주민 의뢰 사례금 받기',paid)]),
  photo('별 모양 설탕','art/routes/region1','루나',
   '연이 언니, 별 세 개를 잔에 넣으면 하나도 안 보여. 그래도 마셔 보면 얼마나 달콤한지 알아!',
   [goal('전장 세 곳에서 별 3개씩 모으기',stars.complete,3),goal('주민 의뢰 사례금 받기',paid,3)]),
  photo('다시 만난 이웃','art/routes/region2','루나 언니',
   '문을 열기 전부터 줄이 길어서 놀랐어요. 다들 제 앞치마에 묻은 밀가루부터 털어 주시네요.',
   [goal('모든 주민 의뢰 사례금 받기',paid,fieldOrder.length)]),
  photo('우리 가게의 별점','art/routes/region3','연이',
   '꿀악! 장부에 별이 다 안 들어가네. 맨 끝에 그린 이 별 하나는 우리 넷이 같이 갖자.',
   [goal('원정 별 모두 모으기',stars.count,stars.total),goal('영업 준비에서 서로 다른 약속 달성',stamps,3)])
 ];
 return {cards,count:cards.filter(c=>c.open).length,stars};
}
export function keepsakePages(book){
 return '<div class="memory-album"><div class="memory-intro"><strong>추억 엽서 '+book.count+' / '+book.cards.length+'</strong><span>카페와 마을에서 모은 기록으로 열려요.</span></div>'+
 book.cards.map(({title,art,who,line,goals,open},i)=>
  '<article class="memory-card '+(open?'developed':'pending')+'">'+
  '<div class="memory-photo"><img src="'+art+'.webp" alt="" loading="lazy"><span>'+(open?'✓ 간직한 엽서':'No. '+String(i+1).padStart(2,'0'))+'</span></div>'+
  '<div><h3>'+title+'</h3>'+(open?'<p><b>'+who+'</b>　'+line+'</p>':
   goals.map(g=>'<p class="memory-goal"><span>'+g.name+'</span><b>'+(g.value===g.total?'완료':g.value+' / '+g.total)+'</b></p>').join(''))+
  '</div></article>').join('')+'</div>';
}
