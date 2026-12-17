import {units,allies} from './board.js';
import {weakness} from './raiders.js';

// TEMP · 같은 종이 여러 명이면 처음 목격한 한 명만 비춘다.
const tips={
 runner:'한발 앞서 길목을 막자',porter:'짐이 닿지 않게 한 칸 더 떨어지자',guard:'가까이 붙어서 방패를 넘기자',
 bat:'풀숲에서도 날개 소리를 따라가자',clock:'짝수 턴에 다가가자',signal:'증원이 오기 전에 피리 소리를 끊자',
 lurker:'체력이 절반 이하인 친구부터 빼내자',cheongtokki:'열쇠로 수문을 열어 장부의 힘을 빼자',
 seohanbi_tiger:'홀수 턴에는 세 칸 이상 떨어지자',heukwol_fragment:'십자 파동이 지나가면 바로 자리를 옮기자'
};
const notes={
 runner:['가속 · 이동 +1','어? 방금 저기 있었는데, 벌써 모퉁이를 돌았어!','따라가면 늦어. 난 지름길로 간다.'],
 porter:['인접 공격 +2','저 짐, 들어 주겠다고 하면 내려놓을까?','네 발등에 내려놓겠지. 한 칸 더 떨어져라.'],
 guard:['거리 2 이상에서 받는 피해 −2','아까부터 쏘는 족족 방패에 꽂히네. 저거 고슴도치 같아.','그만 꽂아 줘라. 내가 옆으로 파고들 테니.'],
 bat:['갈대와 수풀 이동 비용 1','갈대가 꼼짝도 안 하는데 벌써 여기까지 왔어!','위를 봐라. 날아서 풀숲을 지나온 거다.'],
 clock:['홀수 턴 인접 네 칸 울림','종 멎었다! 이제 귀에서 손 떼도 되겠지?','네 귀부터 막아라. 한 박자 쉬고 또 울린다.'],
 signal:['증원 호출 · 끊기 또는 격파','쟤가 피리만 불면 골목에서 파란 귀가 쏟아져!','그럼 이번 곡은 여기까지다. 내가 끊지.'],
 lurker:['체력이 절반 이하인 동료에게 공격 +2','꿀악! 다친 쪽으로만 파고들잖아!','체력이 절반 남은 동료부터 물려라. 다음엔 풀숲을 먼저 살피지.'],
 cheongtokki:['수문 개방 전 피해 −2 · 홀수 턴 인접 봉인','저 장부 좀 봐. 수문에 걸린 자물쇠랑 같은 문양이야.','수문을 열면 장부의 힘도 약해진다. 열쇠를 찾아라.'],
 seohanbi_tiger:['홀수 턴 두 칸까지 포효','바위 뒤에 있어도 수염이 떨릴 만큼 울려!','홀수 턴엔 세 칸 이상 떨어져라. 숨을 고를 때가 기회다.'],
 heukwol_fragment:['십자와 추적 교대 · 체력 절반부터 인접 파동','내 그림자가 아까 서 있던 자리에 남았어.','십자 다음은 추적이다. 발밑의 표식에서 벗어나라.']
};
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
 return rule+(wave?' · '+wave.round+'턴 증원':'');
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
