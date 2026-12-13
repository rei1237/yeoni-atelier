import {playNovel} from '../ui/novel.js';
import {bondKey,pairs,ranks} from './bonds.js';
const actors={yeoni:['연이','yeoni_pig'],neo:['영냥이','neo_cat'],luna:['루나','luna'],yun:['윤달','yun']};
const tales=[
 [['아까 내 등을 믿고 뛰라더니, 왜 네가 먼저 뛰었지?','네가 뒤에서 받을 줄 알았거든.','…받는 건 한 번이면 충분하다. 다음엔 같이 뛰자.'],['오늘도 눈 감고 뛸 건가?','아니. 이번엔 내가 네 쪽을 볼게.','그럼 내 뒤는 네게 맡기지.']],
 [['언니, 저 토끼가 물고 간 열쇠…','돈 아껴서 새로 맞추자.','아니, 빵에도 그 이빨 자국이 있어. 밤마다 왔나 봐.'],['내일은 무슨 모양으로 구울까?','그냥 동그랗게. 달이 사라지면 하나 걸어 놓게.','그럼 두 개. 하나는 먹어야지.']],
 [['어제 고쳐 준 방울에서 소리가 안 난다.','잠복한다며. 소리도 잠재웠지.','…돌아갈 땐 울렸으면 좋겠다. 기다리는 사람이 있거든.'],['이번에는 잘 울린다.','네 걸음걸이를 기억해 뒀지. 집에 갈 때만 울릴 걸세.','그럼 여기서 울리는 이유는 뭐지?']],
 [['꼬리에 밀가루 묻었어.','모르는 일이다.','그럼 오븐 옆 발자국도 모르는 일이겠네?'],['오늘은 네 몫도 구웠어.','어제는 빵이 아니라 불을 살피러 간 거다.','알아. 그래서 어제 것도 남겨 뒀어.']],
 [['윤달, 비석에 내 이름도 새겨 줄래?','오래 쓸 거라면 신중하게 고르게.','그럼 이름 말고, 빵 나오는 시간!'],['저 비석 앞에 벌써 줄이 섰어.','자네, 내일 날짜를 새길 자리도 남겨 뒀겠지?','응. 그건 우리가 매일 고쳐 쓰자.']]
];
export function readBonds(){
 try{return ranks(JSON.parse(localStorage.getItem(bondKey)))}catch{return {}}
}
export function camp(panel,root,update){
 const levels=readBonds();
 panel.innerHTML='<h2>모닥불 곁에서</h2><p>두 사람이 나란히 서면 인연 1에서 공격 +1, 인연 2에서 방어도 +1이에요. 가장 높은 인연 한 쌍만 적용돼요. 다음 출전부터 반영돼요.</p>'+
 pairs.map((key,i)=>'<button data-pair="'+i+'">'+key.split('.').map(id=>actors[id][0]).join(' · ')+'　♥ '+(levels[key]||0)+'/2　'+(levels[key]===2?'다시 읽기':'대화하기')+'</button>').join('')+'<button class="back">지도로</button>';
 panel.querySelector('.back').onclick=()=>panel.close();
 panel.showModal();
 panel.querySelectorAll('[data-pair]').forEach(el=>el.onclick=()=>{
  const i=Number(el.dataset.pair),key=pairs[i],lv=levels[key]||0;
  const pair=key.split('.').map(id=>actors[id][1]);
  const beats=tales[i][Math.min(lv,1)].map((t,j)=>({s:pair[j%2],t,l:pair[0]+':normal',r:pair[1]+':normal',bg:'river_night'}));
  beats.at(-1).choices=[{id:'join',text:lv===2?'지도로 돌아가기':'함께 싸우자',beats:[]}];
  panel.close();root.inert=true;
  playNovel(beats,{duo:true,onCancel:()=>{root.inert=false},onChoose:()=>{
   let message='인연 대화를 다시 읽었어요.';
   if(lv<2){
    const latest=readBonds();latest[key]=Math.max(latest[key]||0,lv+1);
    try{localStorage.setItem(bondKey,JSON.stringify(latest));message='인연 Lv.'+(lv+1)+' · 인접 시 '+(lv?'방어 +1 추가':'공격 +1')}
    catch{message='저장 공간이 부족해 인연을 저장하지 못했어요.'}
   }
   update(message);return {ok:true,beats:[]};
  },onEnd:()=>{root.inert=false}});
 });
}
