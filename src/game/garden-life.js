import {CROPS,farmSeason,farmWeather,maxFarmEnergy} from '../data/farm.js';
import {farmCheck} from './farm.js';
import {emit} from './state.js';

// 게임 오리지널 TEMP. 연못, 꽃길, 오솔길을 각각 한 번 관찰한다. 시간 제한과 실패 비용이 없다.
export const trails=['연못','꽃길','오솔길'];
export const gestures=['물결을 기다린다','꽃잎을 들춘다','소리에 귀 기울인다'];
export const finds={
 spring:[
  ['물 위의 첫 잎','lotus_pot',0,'어린 잎이 물살에 숨어 버렸어.','물이 잔잔해지자 잎 끝에 매달린 올챙이가 보였다.'],
  ['복숭앗빛 우체통','flower_cart',1,'겹겹이 접힌 꽃봉오리 사이로 흰 종이가 보여.','빗방울에 번진 글씨로 첫 소풍 날짜가 적혀 있었다.'],
  ['방울새의 답장','silver_bell',2,'발을 멈추면 머리 위에서 딸랑거려.','두 번 울리면 꼭 세 번을 돌려준다. 루나가 한참을 웃었다.']
 ],
 summer:[
  ['반딧불 강가','moon_lamp',2,'어두운 물가에서 작은 날갯짓이 들려.','날갯짓을 따라가니 불빛이 하나둘 모였다.'],
  ['소나기 그릇','water_bowl',0,'커다란 꽃받침에 빗물이 찰랑거려.','꽃에 고인 물에 구름 한 덩이가 쏙 들어왔다.'],
  ['초록 부채','bamboo',1,'꽃잎 사이에 길쭉한 초록 꼬리가 보여.','풀잎을 접어 만든 부채였다. 손잡이에 루나의 이빨 자국이 있다.']
 ],
 autumn:[
  ['물든 연꽃','lotus_pot',1,'연꽃잎 밑에 다홍빛이 비쳐.','단풍잎 한 장이 연꽃을 작은 배처럼 타고 왔다.'],
  ['노을 음악회','record_player',2,'해가 질 때마다 풀벌레들이 합을 맞춰.','한 마리가 쉬는 동안 다른 한 마리가 그 박자를 채웠다.'],
  ['도토리 나루','harvest_basket',0,'얕은 도랑 물살에 도토리가 빙빙 돌아.','도토리 세 알이 나란히 모래톱에 닿았다.']
 ],
 winter:[
  ['얼음별','hunt_crystal',0,'얼음 밑으로 작은 별들이 흔들려.','물살이 멎자 얼음 속 기포가 별자리처럼 이어졌다.'],
  ['눈 속의 종','silver_bell',2,'눈 덮인 꽃밭에서 맑은 소리가 나.','마른 열매 속 씨앗이 바람에 흔들리며 울렸다.'],
  ['동백 등불','fire_lantern',1,'눈 위에 떨어진 동백꽃 아래가 환해.','작은 등불에 꽃잎이 붙어 길 전체가 붉게 물들었다.']
 ]
};
export const treats={
 wheat:['구름 밀빵','yeoni_garden_quiche','언니가 반죽을 톡 누르니까 내 볼처럼 쏙 들어가!','폭신해서 한 조각 더 가져가고 싶어요.'],
 tea:['첫잎 냉침차','star_black_tea','첫 잔은 언니 몫이야. 제일 먼저 일어났잖아.','마지막 모금까지 풋풋한 향이 나요.'],
 beet:['노을 사탕','gold_cinnamon','설탕을 가늘게 늘였더니 노을까지 따라왔어.','사탕 속에 작은 해가 하나 들었네요.'],
 berry:['딸기 겹케이크','luna_berry_mille','맨 위에 얹을 딸기 하나만 남겨 줘, 연이 언니!','딸기가 새콤해서 크림이 더 달게 느껴져요.'],
 rice:['초승달 누룽지','black_moon_brown_rice','언니가 초승달로 구웠는데 내가 한 입 먹어서 그믐이야.','가장자리가 바삭해서 아껴 먹었어요.'],
 coffee:['별밤 크림커피','yeoni_moon_latte','거품에 별을 그렸어. 휘젓기 전에 한번 봐 줘!','별 하나가 입술에 붙었대요. 같이 온 친구가 한참 웃었어요.'],
 pumpkin:['호박 한입 파이','luna_pumpkin_quiche','반으로 자르면 안쪽이 전부 금빛이야!','따끈한 호박이 가득하네요. 다음엔 부모님이랑 올게요.'],
 dew:['새벽 꽃차','white_lotus_healing','뜨거운 물에 꽃이 한 번 더 피네. 언니도 얼른 와 봐!','창밖에 눈이 오는데 잔 안은 벌써 봄이에요.']
};
// 계절을 놓쳐도 다음 해에 이어서 모은다. 작물 기부는 계절과 관계없이 가능하다.
export const keepsakes={
 spring:['꽃길의 소풍','wheat','tea','루나','돗자리 한쪽이 또 들렸어. 영냥아, 거기 앉아 줄래?','바람이 멎어도 들고 가지 마라. 볕이 좋군.'],
 summer:['연못가의 얼음 가게','berry','rice','연이','팥 대신 딸기랑 쌀떡 어때? 한 그릇에 별 다섯 개!','얼음 다 녹겠다. 숟가락은 왜 하나뿐이지?'],
 autumn:['낙엽 아래 작은 무대','pumpkin','coffee','루나 언니','객석에 있는 건 허수아비뿐인데, 조금 떨리네요.','내가 맨 앞에 앉겠다. 한 곡만 더 부탁하지.'],
 winter:['동백 등불 축제','beet','dew','루나','등불에 이름을 다 적었는데 하나가 남았어.','네 이름을 빼먹었군. 이건 내가 쓰지.']
};
export const donated=(s,id)=>!!s.ledger.rewards['bouquet:'+id];
export function festivalReady(s,season){
 const [,a,b]=keepsakes[season];
 return donated(s,a)&&donated(s,b)&&trails.every((_,i)=>journal(s).found?.[season+'-'+i]);
}
export const ornaments=['garden_bench','flower_cart','moon_lamp','grand_planter'];
export const ornamentNames=['나무 벤치','꽃마차','초승달 등','사계절 화분'];
export const needed=[1,3,6,12];
export const seasonOf=s=>farmSeason(s.day,s.calendar?.turnsPerMonth||3);
export const journal=s=>s.farm.journal||{};
export const foundCount=s=>Object.keys(journal(s).found||{}).length;
export const servedTreat=s=>s.ledger.rewards['tasting:'+s.day];
export const special=s=>s.ledger.rewards['bake:'+s.day]?.id;
export const hasHarvest=(s,id)=>Object.entries(s.ledger.rewards).some(([key,v])=>key.startsWith('farm:crop-')&&v.ingredient===CROPS[id].ingredient&&v.qty>0);
export const trailKey=(s,n)=>seasonOf(s)+'-'+n;
export const todayTrail=(s,n)=>s.ledger.rewards['walk:'+s.day+':'+n];
export const forecastTomorrow=s=>farmWeather(s.farm,s.day+1,s.calendar?.turnsPerMonth||3);
const no=reason=>({ok:false,reason});
export function gardenAction(s,cmd){
 const check=farmCheck(s);if(!check.ok)return check;
 const {id,index}=cmd,ledger=s.ledger.rewards;
 if(cmd.day!==s.day)return no('새로운 순이에요. 다시 골라 주세요.');
 if(cmd.type==='farm.walk'){
  const row=Number.isInteger(index)&&finds[seasonOf(s)][index];
  if(!row||todayTrail(s,index))return no('아직 걷지 않은 길을 골라 주세요.');
  if(cmd.gesture!==row[2])return no('조금 더 살펴볼까요? 행동력은 그대로예요.');
  const key=trailKey(s,index),book=s.farm.journal??={};
  const found=book.found??={};
  found[key]??=s.day;
  const rest=!ledger['rest:'+s.day]&&s.farm.energy<maxFarmEnergy(s.farm);
  if(rest){s.farm.energy++;ledger['rest:'+s.day]={energy:1}}
  ledger['walk:'+s.day+':'+index]={key,rest};
  return {ok:true,rest,name:row[0]};
 }
 if(cmd.type==='farm.ornament'){
  if(!Number.isInteger(index)||!ornaments[index]||foundCount(s)<needed[index])return no('산책 기록을 더 모아 주세요.');
  s.farm.journal.ornament=index;return {ok:true};
 }
 if(cmd.type==='farm.donate'){
  if(!Object.hasOwn(CROPS,id)||!hasHarvest(s,id)||donated(s,id))return no('수확한 작물은 한 번씩만 보낼 수 있어요.');
  const ingredient=CROPS[id].ingredient;
  if(!(s.stock[ingredient]>=3))return no('주방 재료가 세 개 필요해요.');
  s.stock[ingredient]-=3;ledger['bouquet:'+id]={day:s.day};
  return {ok:true};
 }
 if(cmd.type==='farm.festival'){
  if(!Object.hasOwn(keepsakes,id)||!festivalReady(s,id)||ledger['festival:'+id])return no('계절 준비물을 다시 확인해 주세요.');
  ledger['festival:'+id]={day:s.day};s.farm.xp+=30;
  return {ok:true};
 }
 if(cmd.type==='farm.bake'){
  if(special(s)||!Object.hasOwn(treats,id)||!hasHarvest(s,id))return no('한 순에 한 번, 수확해 본 작물로 준비해요.');
  const ingredient=CROPS[id].ingredient;
  if(!(s.stock[ingredient]>=2))return no('주방 재료가 두 개 필요해요.');
  s.stock[ingredient]-=2;
  ledger['bake:'+s.day]={id};
  return {ok:true};
 }
 return no('농장 활동을 다시 골라 주세요.');
}
// 매출이 실제로 올라간 첫 주문에만 시식 인사를 남긴다. 기존 판매가와 대금 정산은 그대로다.
export function tasting(s){
 const id=special(s);
 if(!id||servedTreat(s))return;
 s.ledger.rewards['tasting:'+s.day]={id};
 const book=s.farm.journal??={};
 (book.cards??={})[id]=s.day;
 s.farm.xp+=10;
 emit('gardenCard',{text:treats[id][3]+' · 농장 경험치 +10'});
}
