import {units,allies} from './board.js';
import {weakness} from './raiders.js';

// TEMP · 같은 종이 여러 명이면 처음 목격한 한 명만 비춘다.
const tips={
 runner:'독촉장보다 먼저 길목을 잡자',porter:'장부 꾸러미가 닿지 않게 한 칸 더 떨어지자',guard:'방패 옆에 붙어서 장부를 되찾자',
 bat:'동전 소리에 속지 말고 날개를 보자',clock:'마감 종이 쉬는 짝수 턴에 다가가자',signal:'수금반이 오기 전에 피리 소리를 끊자',
 lurker:'체력이 절반 이하인 친구부터 빼내자',cheongtokki:'열쇠로 수문을 열어 장부의 힘을 빼자',
 seohanbi_tiger:'홀수 턴에는 세 칸 이상 떨어지자',heukwol_fragment:'십자 파동이 지나가면 바로 자리를 옮기자'
};
const notes={
 runner:['가속 · 이동 +1','빵은 아직 오븐 안인데 독촉장이 먼저 왔어!','저 발을 따라잡으려 하지 마라. 돌아갈 길부터 열어 둬라.'],
 porter:['인접 공격 +2','저 꾸러미 전부 우리 빚이야? 장부가 나보다 두껍잖아!','바로 옆에 서면 저걸로 친다. 한 칸 더 물러나라.'],
 guard:['거리 2 이상에서 받는 피해 −2','돈 갚은 영수증 좀 보자니까 방패로 딱 가리네.','멀리서 쏘면 방패에 막힌다. 바로 옆에서 쳐라.'],
 bat:['갈대와 수풀 이동 비용 1','동전 몇 개 꺼냈더니 풀숲에서 날갯짓이 들려!','갈대밭도 금방 건너온다. 혼자 뒤처지지 마라.'],
 clock:['홀수 턴 인접 네 칸 울림','저 종이 울릴 때마다 상환일 생각나서 심장이 덜컥해.','홀수 턴마다 울린다. 조용해진 짝수 턴에 붙어라.'],
 signal:['증원 호출 · 끊기 또는 격파','저 피리 소리, 청토끼 금융 앞에서 들었어!','수금반을 부르는 신호다. 내가 가까이 가서 끊겠다.'],
 lurker:['체력이 절반 이하인 동료에게 공격 +2','꿀악! 독촉장이 풀숲에서 튀어나왔어!','다친 동료부터 물려라. 매복은 미리 정찰하면 걷어낼 수 있다.'],
 cheongtokki:['수문 개방 전 피해 −2 · 홀수 턴 인접 봉인','우리 카페 인수 계약서에 찍힌 도장이 왜 수문에 있어?','저 도장이 장부를 지킨다. 열쇠로 수문부터 열어라.'],
 seohanbi_tiger:['홀수 턴 두 칸까지 포효','판매 장부가 포효 한 번에 저기까지 날아갔어!','장부는 내가 줍겠다. 홀수 턴엔 세 칸 이상 떨어져라.'],
 heukwol_fragment:['십자와 추적 교대 · 체력 절반부터 인접 파동','빚 갚느라 밤을 얼마나 샜는데, 내 그림자가 또 출근했어.','십자 파동 다음엔 네가 서 있던 자리를 친다. 표식을 벗어나라.']
};
function priority(s,u){
 if(s.prep.collection!==1)return '';
 if(u.id==='bell'&&u.raid==='signal')return '홀수 턴 인접 네 칸 울림';
 if(s.operation?.kind==='defend'&&u.role==='rush')return '입구 점령 시도';
 return ({runner:'호위하는 동료 우선',porter:'바짝 붙어 공격',guard:'신호수나 거점 가까운 동료 우선',
  bat:'옆에 동료가 적은 상대 우선',signal:'멀리서 공격',lurker:'남은 체력 비율이 낮은 동료 우선'})[u.raid]||'';
}
const courteous={
 runner:'제가 길목에 먼저 서 있을게요.',porter:'저 짐에 닿지 않게 한 걸음만 더 물러나세요.',
 guard:'가까이 붙어서 방패 안쪽을 노려 보세요.',bat:'풀잎 말고 날개 소리를 따라가 보세요.',
 clock:'짝수 턴에 다가가면 괜찮아요.',signal:'지원군이 오기 전에 피리부터 끊어 주세요.',
 lurker:'체력이 절반 이하인 분부터 뒤로 빠지세요.',cheongtokki:'열쇠로 수문을 열면 장부의 힘이 약해져요.',
 seohanbi_tiger:'홀수 턴엔 세 칸 이상 떨어지세요.',heukwol_fragment:'십자 파동이 지나가면 바로 자리를 옮겨 주세요.'
};
export function traitText(s,u){
 const note=s.prep.traits===1&&notes[u.raid];
 if(!note)return weakness(u);
 const wave=s.operation?.waves.find(w=>w.source===u.id&&w.status==='waiting');
 const rule=u.raid==='signal'&&!wave?'증원 신호 종료':u.raid==='cheongtokki'&&s.boardChanges.gate?'장부 약화 · 홀수 턴 인접 봉인':note[0];
 const tactic=priority(s,u);
 return rule+(wave?' · '+wave.round+'턴 증원':'')+(tactic?' · '+tactic:'');
}
export function sightings(s,only){
 if(s.prep.traits!==1)return [];
 const cast=allies(s),seen=new Set(),scenes=[];
 const scout=cast.find(u=>u.id==='yeoni')||cast.find(u=>u.id==='luna')||cast.find(u=>u.id!=='neo')||cast[0];
 const guide=cast.find(u=>u.id==='neo'&&u!==scout)||cast.find(u=>u!==scout)||scout;
 if(!scout)return [];
 for(const enemy of units(s)){
  const id=enemy.raid;
  if(only&&only!==enemy.id)continue;
  if(!enemy.enemy||!notes[id]||seen.has(id))continue;
  seen.add(id);
  const [rule,observation,advice]=notes[id];
  const polite=u=>['luna_sis','seohanbi'].includes(u.id);
  const first=scout.id==='yeoni'?observation:polite(scout)?'저쪽을 보세요. '+enemy.name+'의 움직임이 이상해요.':observation.replace('꿀악! ','');
  const formal=['neo','museong','raven'].includes(guide.id);
  const reply=formal?advice:polite(guide)?courteous[id]:tips[id]+'!';
  const trait=traitText(s,enemy);
  const change=polite(guide)?'지금이 기회예요.':formal?'상황이 바뀌었다. 지금이다.':'아까와 달라졌어. 지금이 기회야.';
  const lines=[];
  if(scout!==guide&&trait.startsWith(rule))lines.push([scout,first]);
  lines.push([guide,trait.startsWith(rule)?reply:change]);
  scenes.push({id,enemy,trait,lines});
 }
 return scenes;
}
