import {banter} from './partners.js';
import {fieldStory} from './field-story.js';
// 사건을 한 번씩만 기록한다. 메뉴에서 다시 읽을 수 있고 입력을 막지 않는다.
const lines={
 bell:['neo','끊었다. 이제 조용하겠군.','luna','쉿, 영냥아. 네 목에 달린 것도 좀 잡아 줘.'],
 chair:['luna','언니, 저 녀석 의자 다리까지 먹었어!','yeoni','계산서에 의자 하나 추가할게.'],
 bridge:['yeoni','내 덩굴 밟고 가. 튼튼해!','neo','그 말, 왜 눈을 감고 하지?'],
 key:['neo','열쇠를 찾았다. 이제 놓아도 된다.','luna','안 돼, 물살이 세잖아. 꼬리라도 잡고 있을래!'],
 toss:['luna','언니, 열쇠는 누구한테 있어?','yeoni','방금 넘겼어. 손 조심해!'],
 cover:['neo','네 쪽으로 몰겠다. 준비됐나?','yun','자네가 밟은 게 내 발이란 건 아나?'],
 split:['yun','저놈 갑옷에 금을 냈네.','luna','틈이 보여! 이번엔 내 차례야.'],
 ruin:['neo','돌에 새긴 날짜까지 사라졌군.','yun','돌도 기억을 잃는다면 서로 기억해 줘야겠군.'],
 pulse:['neo','방금 있던 자리를 노린다. 흩어져!','luna','영냥아, 뛰어! 이번엔 내가 네 뒤를 볼게!'],
 half:['yeoni','달력에 숫자가 하나 돌아왔어!','luna','맨 앞에 내 이름 적어 줘. 다 같이 돌아온 날이라고!'],
 silence:['neo','파동을 끊었다. 지금이다.','yeoni','나 먼저 간다! 뒤에서 세 발짝, 잊지 마!']
};
export function exchange(s,events){
 if(s.result||s.pendingLink||events.some(e=>e.kind==='talk'))return;
 if(s.operation){
  if(s.operation.n===2&&s.operation.trap==='hidden'&&events.some(e=>e.kind==='move'&&!s.units[e.id].enemy))banter(s,events,'bread');
  else if(events.some(e=>e.kind==='heal'&&!e.terrain))banter(s,events,'firstAid');
  else if(events.some(e=>e.kind==='hit'&&s.units[e.target]?.bound))banter(s,events,'combo');
  if(events.some(e=>e.kind==='talk'))return;
 }
 const action=events.find(e=>e.kind==='action')?.action;
 const round=events.some(e=>e.kind==='round');
 const story=round&&fieldStory(s.field);
 if(story&&!s.ledger['talk/'+s.field]){
  const [a,b]=story.action;
  if(s.units[a.id]?.hp&&s.units[b.id]?.hp){
   s.ledger['talk/'+s.field]=true;
   if(s.field==='garden')s.ledger['talk/chair']=true;
   events.push({kind:'talk',id:a.id,a:a.text,other:b.id,b:b.text});return;
  }
 }
 const keys=s.boss?[s.units.eclipse.hp<=19&&'half',round&&s.round%2===0&&'pulse',action==='cut'&&'silence']:
  s.hunt?[action==='break'&&'split',round&&s.round>=3&&'ruin',round&&'cover']:
  s.field==='river'?[action==='bridge'&&'bridge',events.some(e=>e.kind==='gate')&&'key']:
  s.field&&s.field!=='garden'?[]:s.clear?[action==='cut'&&'bell',round&&'chair']:
  [action==='bridge'&&'bridge',events.some(e=>e.kind==='take')&&'key',action==='pass'&&'toss'];
 for(const k of keys){
  if(!k||s.ledger['talk/'+k])continue;
  const [id,a,other,b]=lines[k];
  if(!s.units[id]?.hp||!s.units[other]?.hp)continue;
  s.ledger['talk/'+k]=true;
  events.push({kind:'talk',id,a,other,b});break;
 }
}
