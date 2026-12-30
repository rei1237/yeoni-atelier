import {defenseOpen,defenseHint} from '../game/interference.js';
import {btn,esc} from './dom.js';
import {watchPlan,defenseTowers,DEFENSE} from '../game/cafe-defense.js';
import {placeLock} from '../game/unlocks.js';

// 장부의 실제 영수증으로만 후일담을 연다. 선택과 재독은 화면 상태에만 남는다.
const chapters=[
 ['moonwalk','솜발의 비밀','연이','숲을 그렇게 뛰어다녔는데 발바닥이 멀쩡하네?','네가 접어 준 지도 위로만 걸었거든.','지도를 펼친다','발바닥을 살핀다','지도에 작은 흙자국이 점점이 이어졌다. 다음엔 길을 잃지 않겠다.','발가락 사이에서 단풍잎 하나가 떨어졌다. 내 수첩에 딱 맞는 크기였다.'],
 ['promise','창가의 도장','연이','도장에 꽃잎이 하나 모자라. 원래 다섯 장이었는데.','루나 손등 좀 봐. 누가 마지막 꽃잎을 따로 찍어 줬나 봐.','내 손도 내민다','손님 수첩을 펼친다','두 손을 맞대자 꽃이 피었다. 네오도 슬그머니 손등을 내밀었다.','비어 있던 다섯 번째 칸에 작은 토끼 발자국이 찍혀 있었다.'],
 ['walk','발자국 셋','연이','나 혼자 걸었는데 발자국이 세 줄이야. 혹시 따라왔어?','하나는 내 거고, 남은 한 줄은 네가 길을 잘못 들어 돌아온 거야.','나란히 다시 걷자','이번엔 네가 앞장서','돌아오는 길엔 발자국이 두 줄이었다. 웅덩이 앞에서만 한 줄이 됐다.','네오는 세 걸음마다 뒤를 돌아봤다. 같이 걸으면 될 텐데.'],
 ['tasting','한입만 더','루나','첫 손님이 엽서를 써 주셨어! 여기 작은 얼룩은 뭘까?','잉크는 아니야. 네 입가에도 같은 게 묻었어.','거울을 건넨다','엽서를 걸어 둔다','루나가 볼에 묻은 크림을 손끝으로 찍어 내 코에 옮겼다.','첫 엽서 옆에 루나가 내일 날짜를 적은 빈 종이를 붙여 놓았다.'],
 ['festival','늦은 사진','루나 언니','축제 사진을 인화했는데, 네오 씨는 뒤통수만 나왔어요.','다들 웃는지 보느라 그랬어.','한 번 더 찍자','그대로 간직하자','이번엔 셔터 소리에 맞춰 네오가 눈을 감았다.','사진 뒷면에 루나가 적었다. 우리 쪽을 보고 웃는 사람.'],
 ['opening','계약서의 뒷면','루나','저기, 청토끼가 계약서에 작은 글씨로 뭐라고 썼는지 이제 보여.','빚은 자매가 갚고, 시식은 본인이 평생 하겠다고 썼군.','뒷면에 메뉴를 쓰자','일단 차부터 내리자','연이가 첫 줄에 단정하게 적었다. 오늘부터 시식도 계산대에서.','루나 언니가 찻잔을 네 개 꺼냈다. 내 자리도 한 칸 비워 두었다.'],
 ['farm','첫 수확','루나 언니','방금 거둔 건 따로 두었어요. 다들 첫입은 누구에게 줄까요?','저기 밀가루 통 뒤에서 귀가 두 개 올라왔다. 후보에서 빼.','루나에게 한입','네오에게 한입','루나는 꼭 반을 떼어 언니 입에 넣었다. 두 사람의 앞치마에 같은 얼룩이 생겼다.','네오가 고개를 돌렸다. 창문에 비친 입꼬리까진 숨기지 못했다.'],
 ['hunt','주머니 속의 사냥꾼','연이','영냥이가 사냥터에서 돌아오자마자 내 앞치마 주머니에 쏙 들어왔어.','작전상 몸을 숨겼을 뿐이다. 따뜻한 건 우연이고.','따뜻한 우유를 내자','보초를 바꿔 주자','잔을 놓기도 전에 주머니에서 앞발 두 개가 먼저 나왔다.','교대 신호는 세 번. 두 번째 종을 치기도 전에 골골 소리가 났다.'],
 ['performance','앙코르 한 잔','루나','언니, 공연 끝나고도 누가 계속 박수를 쳐!','주방에서 반죽을 치는 소리다. 박자는 정확하군.','후렴을 다시 부르자','주방에 합류하자','마지막 소절을 부르자 오븐이 땡, 하고 화음을 넣었다.','루나 언니가 밀대를 내밀었다. 오늘 밤 앙코르는 스무 개짜리 주문이었다.'],
 ['defense-request','답장 한 줄','연이','의뢰인한테 받은 편지야. 맨 아래에 글씨가 번졌어.','사례금 셀 때는 안 떨던 손이 왜 편지 앞에서는 떨리지?','함께 읽자','창가에 붙이자','우리 애가 이제 혼자 빵을 사러 갈 수 있어요. 거기서 네오도 잠깐 말을 멈췄다.','유리창 안쪽에 편지를 폈다. 길 건너 빵집에서 누군가 크게 손을 흔들었다.'],
 ['tactics','두 번째 수','연이','모의전인데 왜 그렇게 진지해?','찻잔 세 개가 입구다. 설탕을 더 놓으면 돌아갈 길이 없다.','설탕 하나를 먹자','우유를 옮기자','네오가 한참 빈자리를 보았다. 그런 수는 계산 못 했다는 얼굴이다.','루나가 우유 자리에 케이크를 내려놓았다. 이번 판은 다 같이 먹기로 했다.'],
 ['defense','경비 일지','루나','청토끼들이 수호 등불을 보고 옆길로 갔어. 거기서 뭘 봤게?','팔짱을 낀 네 언니. 등불보다 훨씬 효과적이었지.','경비 일지에 적자','언니에게 차를 드리자','최종 방어선, 앞치마를 맨 사람 한 명. 연이가 그 아래에 별 다섯 개를 그렸다.','루나 언니가 잔을 내려놓으며 웃었다. 내일은 저 아이들도 줄을 서면 빵을 줄게요.']
];
export function memories(s){
 const keys=new Set(Object.keys(s.ledger.rewards).map(k=>k.split(':')[0]));
 return chapters.filter(([id])=>id==='opening'||keys.has(id));
}
const turn=(tab,no,label,pressed)=>btn({action:'sheet.open',args:{sheet:'tea',tab,no},label,pressed});
const visit=(id,label,detail,s)=>{
 const lock=placeLock(s,id);
 return btn({action:'visit.walk',args:{id},disabled:!!lock,title:lock||label,label:'<b>'+label+'</b><small>'+esc(lock||detail)+'</small>'});
};
export function teaTable(s,ui){
 const pages=memories(s),entry=pages.find(([id])=>id===ui.tab)||pages.at(-1);
 const [id,title,friend,line,neo,a,b,endA,endB]=entry;
 const mood=[1,2].includes(ui.no)?ui.no:0;
 const towers=defenseTowers(s),watch=watchPlan(s);
 const incident=watch.practice?'영업 15초 뒤 경비 연습이 시작돼요. 연습에는 사례금이 없어요.':'영업 '+DEFENSE.startMs/60000+'분 뒤 습격이 시작돼요. 입구를 지키면 '+DEFENSE.reward+'G를 받아요.';
 return `<article class="tea-scene" data-mood="${mood}">
  <div class="neo-bust" role="img" aria-label="네오"></div>
  <section><img class="window-cup" alt="" src="assets/illustrated/pantry/teatime.webp"><small>창가의 티타임　/　${s.day}일째</small><h3>${title}</h3>
  <p><b>${friend}</b> ${line}</p><p><b>네오</b> ${neo}</p>
  ${mood?'<p class="tea-end">'+(mood===1?endA:endB)+'</p>'+turn(id,0,'다시 읽기'):turn(id,1,a)+turn(id,2,b)}
  </section></article>
  <nav class="tea-pages" aria-label="창가 이야기">${pages.map(([k,t])=>turn(k,0,t,k===id)).join('')}</nav>
  <p class="tea-caption">수확이나 사냥, 공연, 방어를 마치고 돌아오면 새 이야기가 열려요. 영업만 이어가도 좋아요.</p>
  <div class="tea-errands">
  ${visit('farm','강가의 농장','식재료 수확과 도시락 준비',s)}
  ${visit('hunt','영냥이 사냥터','몰려오는 적을 피해 성장하기',s)}
  ${btn({action:'activities.performance',label:'<b>카페 공연</b><small>곡을 고르고 박자에 맞춰 연주</small>'})}
  ${defenseOpen(s)?btn({action:'sheet.open',args:{sheet:'requests'},label:'<b>주민 방어 의뢰</b><small>동료 셋이 출전하는 턴제 전투</small>'}):''}
  ${btn({action:'sheet.open',args:{sheet:'grounds'},label:'<b>정원 경비 · '+towers.length+'개 배치</b><small>세 갈래 길에 방어 기물 놓기</small>'})}
  ${btn({action:'activities.defense',disabled:!defenseOpen(s),label:'<b>거점 방어전</b><small>'+(defenseOpen(s)?'별도 전장에서 전술 연습':'청토끼 사건 후 개방')+'</small>'})}
  </div><p class="tea-caption">${defenseOpen(s)?incident:defenseHint} 정원에 놓은 기물이 자동으로 공격해요. 빈 길은 직접 지원하세요.</p>
  ${btn({action:'watch.open',disabled:!defenseOpen(s),cls:'primary',label:watch.practice?'경비 연습과 함께 영업 시작':'정원 경비와 함께 영업 시작'})}`;
}
