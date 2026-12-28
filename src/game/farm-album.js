import {CROPS} from '../data/farm.js';
import {farmForecast} from './farm.js';
import {donated,journal,keepsakes} from './garden-life.js';

// 기존 수확 원장·시식 엽서·축제 기록으로만 도감을 복원한다.
const letters={
 spring:['돗자리 끝의 밀가루','루나','영냥이 꼬리에 밀가루가 묻었어. 털어 주려고 보니 찻잔 옆에 하얀 별이 찍혀 있더라!'],
 summer:['숟가락이 두 개','연이','루나가 얼음 가게에 숟가락을 한 개 더 가져왔어. 내 몫이라는데, 딸기를 고르는 눈은 벌써 내 그릇에 가 있어.'],
 autumn:['한 번 더','루나 언니','노래가 끝났는데도 영냥이가 앞줄에 앉아 있었어요. 한 곡 더 부를 동안 제 커피에 뚜껑을 덮어 줬답니다.'],
 winter:['마지막 등불','영냥이','루나의 이름을 적은 등불은 카페 문에 걸었다. 돌아오는 길에도 자기 빛이 보여야 하니까.']
};
export function farmAlbum(s){
 const crops={},index=new Map();
 let recent=null;
 for(const [id,crop] of Object.entries(CROPS)){
  const sample={id,count:0,qty:0,best:0,card:!!journal(s).cards?.[id],sent:donated(s,id)};
  crops[id]=sample;
  index.set(crop.ingredient,sample);
 }
 for(const [key,entry] of Object.entries(s.ledger.rewards)){
  if(!key.startsWith('farm:crop-')||!Number.isInteger(entry?.qty)||entry.qty<1)continue;
  const sample=index.get(entry.ingredient);
  if(!sample)continue;
  recent=sample.id;
  sample.count++;
  sample.qty+=entry.qty;
  sample.best=Math.max(sample.best,entry.qty);
 }
 const pages=Object.entries(keepsakes).map(([season,[title,a,b]])=>{
  const pair=[crops[a],crops[b]];
  const stamps=pair.reduce((n,row)=>n+Number(row.count>0)+Number(row.card)+Number(row.sent),0);
  const festival=!!s.ledger.rewards['festival:'+season];
  return {season,title,pair,stamps,festival,letter:stamps===6&&festival?letters[season]:null};
 });
 return {pages,recent,stamps:pages.reduce((n,page)=>n+page.stamps,0),opened:pages.filter(p=>p.letter).length};
}

// 농장 교실의 가상 밭. 작물·현재 성장량·추가 수확 목표를 실제 돌봄 규칙으로 판정한다.
export const lessons=[
 ['spring','sun','소풍 바구니','밀빵이랑 차를 챙겨 갈 거야. 찻잎 한 장만 더 부탁해!',1,1,[['wheat',0,0],['tea',0,1]]],
 ['summer','rain','연못가 얼음 가게','비가 와도 손님이 줄을 섰어. 떡을 조금 더 만들자!',0,2,[['rice',1,1],['coffee',1,0],['berry',0,0]]],
 ['autumn','dry','낙엽 아래 음악회','무대가 끝나면 따뜻한 커피와 호박 파이를 내자.',2,2,[['coffee',.5,0],['beet',.25,0],['pumpkin',1,0]]],
 ['winter','frost','동백 등불 축제','등불을 달아 준 친구들에게 꽃차와 달콤한 빵을 대접할래.',2,2,[['beet',.9,1],['dew',1.5,0],['wheat',.25,0]]]
];
export function lessonPlan(study={}){
 const round=study.round??0;
 const [season,weather,title,line,water,tend,plots]=lessons[round];
 const choices=study.choices||[];
 const use=tool=>plots.filter((row,i)=>choices[i]&tool).length;
 const left={water:water-use(1),tend:tend-use(2)};
 const beds=plots.map(([cropId,growth,extra],i)=>{
  const mask=choices[i]||0,crop=CROPS[cropId];
  const plot={cropId,growth,wateredDay:mask&1?1:null,caredDay:mask&2?1:null};
  const forecast=farmForecast({day:1,farm:{xp:0}},plot,weather);
  const pct=Math.min(100,Math.floor((growth+forecast.growth)*100/crop.turns));
  const need=crop.yield+extra,ready=pct===100&&forecast.qty>=need;
  return {cropId,pct,qty:forecast.qty,need,ready,mask};
 });
 const solved=left.water>=0&&left.tend>=0&&beds.every(b=>b.ready);
 return {round,season,weather,title,line,beds,left,solved};
}

// 연습 기록은 화면에만 남긴다. 재료와 행동력·영업 날짜는 사용하지 않는다.
export function studyAction(study={},cmd){
 const p=lessonPlan(study),index=Number(cmd.index);
 if(cmd.op==='round'){
  if(!Number.isInteger(index)||!lessons[index])return study;
  return {round:index,cleared:study.cleared||[]};
 }
 const tool=cmd.op==='water'?1:cmd.op==='tend'?2:0;
 if(!tool||p.solved||!Number.isInteger(index)||!p.beds[index])return study;
 if(!(p.beds[index].mask&tool)&&p.left[cmd.op]<=0)return study;
 const choices=p.beds.map(b=>b.mask);
 choices[index]^=tool;
 const next={...study,choices};
 if(lessonPlan(next).solved)next.cleared=[...new Set([...(study.cleared||[]),p.round])];
 return next;
}
