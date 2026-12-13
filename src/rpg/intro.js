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
 ['yeoni_pig','루나, 손님들 뒷문으로 부탁해. 저 다섯은 마당으로 유인할게!']
];
const river=[
 ['luna','방금 파란 토끼가 열쇠를 물고 강을 건넜어!'],
 ['rab','어머, 담보를 좀 옮겼을 뿐인데요. 밀물이 오기 전에 찾아 보시겠어요?'],
 ['yeoni_pig','우리 가게 열쇠에 네 이빨 자국 나면 새로 사 줘야 돼.'],
 ['neo_cat','저기다. 꽃밭 한가운데. 돌다리가 잠기면 가운데에 덩굴을 걸어라.'],
 ['luna','열쇠를 든 친구가 지치면 나한테 넘겨 줘. 입구까지 같이 뛰자!']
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
 const script=mode==='hunt'?hunt:mode==='eclipse'?eclipse:mode?cafe:river;
 const beats=script.map(([s,t])=>({s,t,...(s==='neo_cat'||s==='yeoni_pig'?{l:s+':normal'}:{r:s+':normal'}),bg:mode===true?'cafe_room':'river_night'}));
 const lab=document.getElementById('lab');lab.inert=true;
 const done=()=>{lab.inert=false;document.getElementById('board').focus({preventScroll:true})};
 playNovel(beats,{duo:true,onEnd:done,onCancel:done});
 if(mode==='eclipse'){
  const eye=document.createElement('i');
  eye.className='black-moon';
  eye.style.backgroundImage='url("'+imageFor('enemies/heukwol_fragment')?.src+'")';
  document.querySelector('#novel .nv-bg').after(eye);
 }
 if(mode===true){
  const scene=document.createElement('div');
  scene.className='cafe-props';
  for(const [key,cls] of [['objects/basic_table','table'],['enemies/shade_blob','ink'],['enemies/shade_bat','bat'],['objects/moon_lamp','lamp']]){
   const src=imageFor(key)?.src;if(!src)continue;
   const el=document.createElement('i');el.className=cls;el.style.backgroundImage='url("'+src+'")';scene.append(el);
  }
  document.querySelector('#novel .nv-bg').after(scene);
 }
}
