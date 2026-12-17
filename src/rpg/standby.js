import {atlas} from '../render/lantern-art.js';
import {allySheets,pose} from '../render/ensemble.js';

// 편성된 동료에게만 말을 건다. 대답은 이번 대기 시간에만 남는다.
export const questions={
 neo:['잠깐. 내 방울 소리, 여기서도 들려?',['조금 들려','쳇. 기습은 글렀군. 그럼 날 보게 만들 테니 뒤를 부탁해.'],['내가 묶어 줄까?','…매듭은 하나만. 돌아올 땐 울리면서 오자.']],
 yeoni:['나 지금 많이 떨려 보여?',['손잡아 줄까?','응. 어라, 너도 손이 차네. 우리 조금만 이러고 있자.'],['귀가 살짝 흔들려','아, 그건 네가 불러서 반가운 건데!']],
 luna:['리본 풀리면 어떡하지? 두 손이 다 찼는데.',['묶어 줄게','나비 모양으로 해 줄래? 뛰면 팔랑팔랑하게!'],['하나 들어 줄까?','그럼 이 빵 좀. …한 입은 먹어도 돼. 딱 한 입!']],
 yun:['이쪽 길에 발자국이 두 줄인데요. 보이세요?',['어느 쪽이 먼저야?','왼쪽이요. 오른쪽 발이 왼쪽 뒤꿈치를 밟았거든요.'],['옆에서 같이 볼게','그럼 저쪽 끝을 봐 주세요. 혼자선 거기까지 안 보였어요.']],
 luna_sis:['품에 넣어 온 빵이 아직 따뜻해요. 반 나눌까요?',['작은 쪽으로 줘','그럴 줄 알고 똑같이 잘라 왔지요.'],['돌아오면 같이 먹자','그럼 첫 입은 남겨 둘게요. 저, 벌써 한 입 먹었거든요.']],
 moka:['지름길 하나 아는데, 믿고 따라올래?',['얼마나 빨라?','뛰면 세 걸음! …담을 한 번 넘어야 하긴 해.'],['오늘은 같이 걷자','그래. 배달할 때 맨날 지나친 길인데, 꽃이 이렇게 많았네.']],
 solv:['내가 첫 박을 세면 같이 들어올 수 있겠어?',['하나, 둘!','넌 벌써 두 박이나 앞서네. 좋아, 이번엔 내가 맞출게.'],['한 번만 더 들려줘','잘 들어. 발뒤꿈치로 한 번, 발끝으로 두 번. 그래, 그거야.']],
 bambi:['조금 전에 흥얼거린 거, 들렸어?',['끝이 좋더라','다행이다. 거긴 방금 네 걸음에 맞춰서 지은 건데.'],['같이 불러도 돼?','그럼 낮은 쪽은 내가 할게. 숨은 같은 데서 쉬자.']],
 lune:['내가 손을 들면 어디가 제일 먼저 보여?',['손끝','그럼 여기에 빛을 모을게. 멀리서도 날 찾게.'],['네 얼굴','그건 예상 못 했는데. …다시 해 봐. 이번엔 웃지 않을게.']],
 museong:['마지막으로 오는 사람은 누가 챙기지?',['내가 셀게','그럼 난 맨 뒤에서 갈게. 셋째 목소리가 들리면 출발해.'],['우리 같이 보자','그래. 혼자 남는 건 익숙한데, 기다려 주는 건 아직 낯설군.']],
 raven:['왼쪽에서 들린 소리, 몇 번이었지?',['두 번','귀가 좋군. 두 번째 소리는 내 발소리였어.'],['못 들었어','그럼 내 손을 봐. 다시 들리면 손가락으로 알려 주지.']],
 seohanbi:['제가 너무 앞서 걸었나요?',['조금만 천천히','네. 돌아보지 않아도 옆에 계신 게 보이도록.'],['옆자리를 비워 뒀어','…그 자리에 서도 되는지, 줄곧 묻고 싶었어요.']]
};
// 전용 대사가 없는 조합에서도 앞사람이 건넨 신호를 다음 사람이 받는다.
const signals={
 neo:['내 꼬리가 안 보이면 바로 불러.','목소리만 들리면 돼. 귀가 두 개나 있잖아.'],
 yeoni:['나 먼저 갈게. 내 목소리 잘 들려?','응, 코앞에 있어. 돌아보다 돌부리에 걸리지 마!'],
 luna:['내 리본 보이지? 놓치면 큰 소리로 불러!','여기! 손 들면 바구니를 놓쳐서 귀로 대답했어.'],
 yun:['뒤쪽에서 제 발소리 들리세요?','네. 벌써 두 걸음이나 앞서가셨는데요.'],
 luna_sis:['다들 따라오고 계세요?','여기 있어요. 급하게 걷지 않아도 돼요.'],
 moka:['나 따라올 만해? 평소보다 천천히 걷고 있는데.','따라붙었지! 이 골목은 눈 감고도 걷는걸.'],
 solv:['뒤에서도 내 발 구르는 소리 들리지?','들려. 방금부터 네 박자에 맞춰 걷고 있어.'],
 bambi:['혹시 너무 조용하면 나 좀 불러 줄래?','응. 조용히 갈까 했는데 콧노래가 나와 버렸어.'],
 lune:['나 보여? 불빛을 더 높일까?','바로 뒤에 있어. 눈이 마주쳤으니 이제 됐지?'],
 museong:['내 뒤에 누구 있나?','뒤는 내게 맡겨. 발소리는 둘 다 들린다.'],
 raven:['뒤에 있는 녀석, 대답 좀 해 봐.','바로 뒤다. …발소리를 좀 내면서 걸을까?'],
 seohanbi:['저를 놓치시면 이름을 불러 주시겠어요?','네, 여깄어요. 고개를 돌리실 때까지 기다렸어요.']
};
const speechFrames=[1,0,1,3,1,3,0,1,0,3,4,4,4,3,0];
const pairs=[
 ['neo','yeoni','연이, 내 뒤로 와.','영냥아, 내 뒤에 숨으면 꼬리까지 가려지는데?'],
 ['luna','luna_sis','언니, 오늘은 내가 앞장설래!','그럼 뒤는 언니가 볼게요. 자꾸 돌아보지 않아도 돼요.'],
 ['moka','yun','윤달, 또 지도 거꾸로 들었지?','모카 씨가 거꾸로 들고 계세요. 강이 산으로 올라가잖아요.'],
 ['solv','bambi','밤비, 시작할 때 내 쪽 한번 봐 줘.','알아. 긴장하면 첫 박이 조금 빨라지는 거.'],
 ['lune','raven','내가 비춘 데만 밟아.','그림자도 같이 움직이는데. 어느 쪽이 너지?'],
 ['luna','neo','영냥아, 내 발자국 안에 네 발자국이 쏙 들어가!','보폭을 맞춘 거다. 혼자 앞서가면 안 되니까.']
];
export function standby(root,s,team,slot,name,button,reduce){
 const box=root.querySelector('.small-talk'),id=team[slot],q=questions[id];
 const cards=[...root.querySelectorAll('.formation button')];
 const art=reduce?[]:cards.map((card,i)=>({card,cv:card.querySelector('canvas'),sheet:allySheets[s.units[team[i]].form]}));
 const lines=pairs.filter(([a,b])=>team.includes(a)&&team.includes(b)).flatMap(([a,b,x,y])=>[[a,x],[b,y]]);
 for(const [i,k] of team.entries()){
  if(lines.some(([speaker])=>speaker===k))continue;
  const partner=team[(i+1)%team.length];
  lines.push([k,signals[k][0]],[partner,signals[partner][1]]);
 }
 let index=0,speaking,elapsed=0,manual=false,age=0;
 function show(who,text,controls){
  speaking=team.indexOf(who);age=0;
  cards.forEach((card,i)=>card.classList.toggle('talking',speaking===i));
  box.setAttribute('aria-live',manual?'polite':'off');
  box.innerHTML='<span><b>'+name(who)+'</b> '+text+'</span><div>'+controls+'</div>';
 }
 function idle(){
  const [who,line]=lines[index++%lines.length];
  show(who,line,(reduce?button('nextLine','다음 대사'):'')+button('chat',name(id)+'에게 말 걸기'));
 }
 function handle(op,i){
  manual=op==='chat'||op==='answer';
  if(!manual){elapsed=0;idle()}
  else if(op==='chat')show(id,q[0],button('answer:0',q[1][0])+button('answer:1',q[2][0]));
  else show(id,q[i+1][1],button('chat','다시 묻기')+button('listen','대화 마치기'));
  if(manual||op==='nextLine')box.querySelector('button').focus({preventScroll:true});
 }
 function draw(){
  if(document.hidden||root.querySelector('dialog[open]')||!document.getElementById('novel').hidden)return;
  if(!manual&&!reduce&&!box.contains(document.activeElement)&&++elapsed===52){elapsed=0;idle()}
  for(const [i,a] of art.entries()){
   const image=atlas(a.sheet);
   if(!image)continue;
   const blink=(age+i*13)%37;
   const frame=i===speaking&&age<speechFrames.length?speechFrames[age]:blink===21?2:blink>32?3:0;
   if(a.last===frame)continue;
   const c=a.cv.getContext('2d');
   c.clearRect(0,0,420,420);
   pose(c,image,a.sheet,frame,false,210,393,390);
   a.cv.hidden=false;a.card.querySelector('img').hidden=true;a.last=frame;
  }
  age++;
 }
 idle();draw();
 const timer=reduce?null:setInterval(draw,120);
 return {handle,stop:()=>clearInterval(timer)};
}
