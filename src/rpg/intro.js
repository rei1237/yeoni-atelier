import {imageFor} from '../render/assets.js';
import {playNovel} from '../ui/novel.js';

// 카페 외전 훈련용 대화다. 원작 회차와 경영 장부에 쓰지 않는다.
const cafe=[
 ['rab','어머, 연이 씨. 오늘은 제가 전 좌석을 예약했답니다.'],
 ['yeoni_pig','진짜? 테이블 다섯 개를 다?'],
 ['luna','연이 언니, 손님들이 의자를 먹고 있어!'],
 ['rab','제가 보낸 아이들이 식성이 좀 좋죠? 문 닫는 동안에도 이자는 붙어요.'],
 ['yeoni_pig','(어쩐지 예약자 이름이 전부 ‘공복’이더라.)'],
 ['neo_cat','종이 울리면 놈들이 날뛴다. 내가 끊겠다.'],
 ['yeoni_pig','루나, 손님들 뒷문으로 부탁해. 저 녀석들은 꽃등 아래로 유인할게!']
];
const river=[
 ['luna','방금 파란 토끼가 열쇠를 물고 강을 건넜어!'],
 ['rab','어머, 나루를 빌렸답니다. 오늘부터 빵 한 개에 한 분씩 건너셔요.'],
 ['yeoni_pig','수문 열쇠 하나로 통행세까지 받아?'],
 ['neo_cat','열쇠는 저기 있다. 수문을 열면 길이 하나 더 생긴다.'],
 ['luna','연이 언니, 저 녀석들부터 쫓아내자. 벌써 바구니가 반이나 비었어!']
];
const hunt=[
 ['neo_cat','세 번째다. 저 비석을 봐.'],
 ['yun','같은 자리를 돈 건가? 그럼 내 표시가 있어야 하는데.'],
 ['luna','아까 윤달이 새긴 건 내일 날짜였지? 글자만 쏙 파였어!'],
 ['yun','…저 손, 숫자를 쥐고 있군.'],
 ['neo_cat','늪은 피해라. 수풀에 숨으면 멀리서 우릴 못 맞힌다.'],
 ['yun','내가 갑옷을 깨지. 그 틈에 자네가 들어가게.']
];
const eclipse=[
 ['rab','연이 씨, 제 장부 좀 봐 주세요. 내일 받을 돈이 전부 사라졌어요.'],
 ['yeoni_pig','와, 오늘 들은 얘기 중에 제일… 잠깐. 달력도 내일이 없잖아?'],
 ['neo_cat','흑월이다. 저 검은 손이 지나간 자리에선 내일이 사라진다. 이대로면 세상 전체가 지워진다.'],
 ['luna','그런데 이건 남았어. 내일 아침에 빵 한 개만 남겨 달라는 쪽지.'],
 ['yeoni_pig','이거 네 글씨잖아, 청토끼.'],
 ['rab','…건포도는 빼 달라고도 썼는데요.'],
 ['yeoni_pig','그럼 내일 아침에 찾으러 와. 문 열어 둘 테니까.'],
 ['neo_cat','십자 빛이 닿는 칸을 피해라. 다음 파동은 우리가 서 있던 자리를 친다.']
];
export function encounterIntro(mode){
 const script={garden:cafe,hunt,river,eclipse,
 hill:[['luna','언니, 저 꽃잎 좀 봐. 바람을 거슬러 날아가!'],['yeoni_pig','한 장 잡았어. …꿀악! 얘 이빨 있어!'],['neo_cat','박쥐다. 저들이 물고 있는 건 지도 조각이다.']],
 marsh:[['yeoni_pig','수레가 멈췄어. 밀어 줄래?'],['luna','언니, 나 아까부터 밀고 있어. 근데 저쪽에서 누가 당겨!'],['neo_cat','발자국은 없고 손자국뿐이군. 갈대밭에서 나온다.']],
 mine:[['yun','저건 내가 만든 등불일세. 심지가 탈수록 어두워지는군.'],['luna','잠깐, 불 안에 눈이 있어!'],['neo_cat','우리 그림자를 먹고 있다. 등불을 내려놔라.']],
 keep:[['luna','경비병들이 남긴 편지야. “내일 교대하러 올게.”'],['neo_cat','잉크가 바랬군. 몇 년이나 기다린 거지?'],['yeoni_pig','교대하러 왔어. 이제 우리가 성문을 맡을게.']]
 }[mode];
 const scenes={garden:'world-v2',hill:'tutorial-farm',marsh:'tutorial-trail',mine:'armory',hunt:'tutorial-hunt',keep:'tutorial-branches'};
 const beats=script.map(([s,t])=>({s,t,...(s==='neo_cat'||s==='yeoni_pig'?{l:s+':normal'}:{r:s+':normal'}),bg:mode==='garden'?'cafe_room':'river_night'}));
 const lab=document.getElementById('lab');lab.inert=true;
 const done=()=>{lab.inert=false;document.getElementById('board').focus({preventScroll:true})};
 playNovel(beats,{duo:true,onEnd:done,onCancel:done});
 const bg=document.querySelector('#novel .nv-bg');
 if(scenes[mode]){
  bg.style.background='url("assets/illustrated/guides/'+scenes[mode]+'.webp") center/cover';
  bg.querySelectorAll('.nv-bg-layer').forEach(el=>el.hidden=true);
 }
 if(mode==='eclipse'){
  const eye=document.createElement('i');
  eye.className='black-moon';
  eye.style.backgroundImage='url("'+imageFor('enemies/heukwol_fragment')?.src+'")';
  document.querySelector('#novel .nv-bg').after(eye);
 }
 if(mode==='garden'){
  const scene=document.createElement('div');
  scene.className='cafe-props';
  for(const [key,cls] of [['enemies/shade_blob','ink'],['enemies/shade_bat','bat']]){
   const src=imageFor(key)?.src;if(!src)continue;
   const el=document.createElement('i');el.className=cls;el.style.backgroundImage='url("'+src+'")';scene.append(el);
  }
  document.querySelector('#novel .nv-bg').after(scene);
 }
}
