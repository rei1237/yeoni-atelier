import {fieldOrder} from './episodes.js';
import {starCard} from './stars.js';

// TEMP · 첫 장의 문양에 새긴 서약만 발동한다. 설명과 실제 효과가 같은 수치를 쓴다.
const kinds=['flame','tide','leaf'];
const costs=[2,4,6];
const refund=level=>costs.slice(0,level).reduce((sum,n)=>sum+n,0);
const damage=n=>({damage:n});
const shield=n=>({shield:n});
const card=(id,kind,actor,name,n,when,ready,effect)=>({
 id,kind,actor,name,field:fieldOrder[n-1]||null,source:n?n+'전 첫 승리':'기본 카드',when,ready,effect
});
const cards=[
 card('wick','flame','yeoni','꽃등 심지',0,'첫 장이 약점이면',c=>c.base.broken,l=>damage(2+l)),
 card('bellcup','tide','luna','은방울 찻잔',0,'끝 장이 잎새면',c=>c.last.kind==='leaf',l=>shield(2+l)),
 card('crescent','leaf','neo','초승달 잎',0,'세 문양이 다르면',c=>c.base.rainbow,l=>({light:1,damage:1+l})),
 card('porch','tide','yeoni','문간의 등불',1,'첫 동료가 표적과 3칸 이내면',c=>c.first.close,l=>shield(3+l)),
 card('ember','flame','yun','대장간 불씨',2,'첫 동료가 표적과 3칸 이내면',c=>c.first.close,l=>damage(3+l)),
 card('wheat','leaf','luna_sis','밀이삭 매듭',3,'끝 장이 달물이면',c=>c.last.kind==='tide',l=>({light:1,shield:1+l})),
 card('current','tide','moka','물길 배달',6,'전원이 표적과 4칸 이상이면',c=>c.deal.distant,l=>shield(2+l)),
 card('beat','flame','solv','두 번의 박자',10,'끝 장도 홍련이면',c=>c.last.kind==='flame',l=>damage(3+l)),
 card('reed','leaf','yun','갈대 휘파람',14,'끝 장이 홍련이면',c=>c.last.kind==='flame',l=>damage(3+l)),
 card('mist','tide','luna_sis','물안개 찻상',18,'고유 기술 발동 전 달빛이 6 이상이면',c=>c.base.light>=6,l=>damage(4+l)),
 card('ribbon','flame','lune','불꽃 리본',21,'전원이 표적과 4칸 이상이면',c=>c.deal.distant,l=>damage(4+l)),
 card('lamp','leaf','museong','갱도의 등불',25,'첫 동료의 HP가 줄었다면',c=>c.hero.hp<c.hero.maxHp,l=>({damage:2+l,shield:1})),
 card('rest','tide','raven','쉼표의 장막',28,'같은 동료가 두 장 이상이면',c=>c.people<3,l=>shield(2+l)),
 card('claw','flame','neo','월식 발톱',32,'표적 HP가 절반 이하면',c=>c.boss.hp*2<=c.boss.maxHp,l=>damage(4+l)),
 card('seed','leaf','bambi','꽃씨 돌림노래',35,'첫 동료와 끝 동료가 같으면',c=>c.first.id===c.last.id,l=>({damage:2+l,light:1})),
 card('home','tide','bambi','귀로의 화음',39,'첫 장이 약점과 다르면',c=>!c.base.broken,l=>({damage:1,shield:1+l})),
 card('seal','flame','seohanbi','문지기 인장',43,'세 동료가 모두 다르면',c=>c.people===3,l=>({damage:2+l,shield:1})),
 card('curtain','leaf','lune','마지막 커튼콜',48,'첫 동료의 HP가 절반 이하면',c=>c.hero.hp*2<=c.hero.maxHp,l=>({shield:3+l,light:1}))
];
const starters=cards.filter(c=>!c.field).map(c=>c.id);
const byId=new Map(cards.map(c=>[c.id,c]));
const validLevel=n=>Number.isInteger(n)&&n>=0&&n<=costs.length;
const effectText=({damage,shield,light})=>[damage&&'피해 +'+damage,shield&&'전원 보호 +'+shield,light&&'달빛 +'+light].filter(Boolean).join(' · ');
function details(c,level){
 const {id,actor,kind,name,field,source,when}=c,bonus=effectText(c.effect(level));
 return {id,actor,kind,name,field,source,level,when,bonus,text:when+' '+bonus};
}

// 첫 승리와 별 셋은 기존 전장 기록으로 한 번만 센다. 과거 승리 기록에도 같은 기준을 쓴다.
const won=(career,id)=>[1,2,3].includes(career.wins?.[id]);
const complete=(career,id)=>won(career,id)&&starCard(career,id).count===3;
const firstInk=id=>['river','hunt','eclipse'].includes(id)?4:2;
export function deckReward(field){
 const item=cards.find(c=>c.field===field);
 return {ink:fieldOrder.includes(field)?firstInk(field):0,card:item&&field?details(item,0):null};
}
export function deckGain(before,after,field){
 const first=fieldOrder.includes(field)&&!won(before,field)&&won(after,field);
 const star=fieldOrder.includes(field)&&!complete(before,field)&&complete(after,field);
 const {ink,card}=first?deckReward(field):{ink:0,card:null};
 return {ink:ink+Number(star),star,card};
}
export function deckBook(career){
 const saved=career.deck?.version===1?career.deck:null;
 const earned=fieldOrder.reduce((sum,id)=>sum+(won(career,id)?firstInk(id)+Number(complete(career,id)):0),0);
 let ink=earned;
 const rows=cards.map(c=>{
  const owned=!c.field||won(career,c.field);
  const n=saved?.levels?.[c.id];
  const level=owned&&validLevel(n)&&refund(n)<=ink?n:0;
  const spent=refund(level);
  ink-=spent;
  const cost=costs[level]||0;
  const after=cost?c.effect(level+1):null;
  const nextBonus=after?effectText(after):'';
  const ward=c.effect(level).shield;
  const shieldUpgrade=ward&&after?.shield>ward?{from:ward,to:after.shield}:null;
  return {...details(c,level),owned,cost,refund:spent,nextBonus,next:cost?c.when+' '+nextBonus:'',shieldUpgrade};
 });
 const slots=kinds.map((kind,i)=>rows.find(c=>c.owned&&c.kind===kind&&c.id===saved?.slots?.[i])?.id||starters[i]);
 return {cards:rows,slots,earned,ink};
}

// career.progress가 만든 사본만 수정한다. 편성 교체가 강화 수치를 옮기지 않도록 카드별로 보관한다.
export function editDeck(career,cmd){
 const {cards,slots,ink}=deckBook(career);
 const item=cards.find(c=>c.id===cmd.id&&c.owned);
 if(!item)return false;
 if(cmd.type==='deck.swap'){
  const i=kinds.indexOf(item.kind);
  if(cmd.slot!==i||slots[i]===item.id)return false;
  slots[i]=item.id;
 }else{
  if(cmd.level!==item.level)return false;
  if(cmd.type==='deck.upgrade'&&item.cost&&ink>=item.cost)item.level++;
  else if(cmd.type==='deck.restore'&&item.level)item.level=0;
  else return false;
 }
 const levels=Object.fromEntries(cards.filter(c=>c.level).map(c=>[c.id,c.level]));
 career.deck={version:1,slots,levels};
 return true;
}

// 진행 중인 전투에는 이후 장부 변경을 반영하지 않는다. 명령 재생은 출전한 세 장만 읽는다.
export const starterDeck=()=>({version:1,slots:starters.map(id=>({id,level:0}))});
export function battleDeck(career){
 const {cards,slots}=deckBook(career);
 return {version:1,slots:slots.map(id=>({id,level:cards.find(c=>c.id===id).level}))};
}
export function cardFor(deck,kind){
 if(deck?.version!==1||!Array.isArray(deck.slots)||deck.slots.length!==kinds.length)return null;
 const entry=deck.slots[kinds.indexOf(kind)],c=byId.get(entry?.id);
 return c&&c.kind===kind&&validLevel(entry.level)?details(c,entry.level):null;
}
export function deckBonus(s,deal,chain,base){
 const first=chain[0],item=cardFor(s.prep?.deck,first.kind);
 const none={damage:0,shield:0,light:0,note:''};
 if(!item)return none;
 const c=byId.get(item.id);
 const context={base,deal,first,last:chain[2],hero:s.units[first.id],boss:deal.boss,people:new Set(chain.map(x=>x.id)).size};
 if(!c.ready(context))return none;
 const bonus=c.effect(item.level);
 const note=item.name+(item.level?' +'+item.level:'')+' · '+effectText(bonus);
 return {...none,...bonus,note};
}
