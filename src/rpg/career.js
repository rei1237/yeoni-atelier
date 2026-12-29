import {STAFF_CREW} from '../data/companions.js';
import {charmEffect} from '../game/fortune-charm.js';
import {heroes} from './fields.js';
import {invitations,extraHeroes,canDeploy} from './crew.js';
import {pairs,ranks} from './bonds.js';
import {recipes} from '../data/field-meals.js';
import {recordStars} from './stars.js';
import {recordTrial} from './companion-trials.js';
import {editDeck} from './oath-deck.js';
// TEMP · 개발 카페 장부는 읽기만 한다. 정산 실적의 최고치와 사용한 광석만 보관한다.
export const crafts={
 ...Object.fromEntries(extraHeroes.map(id=>[id,invitations[id].gear])),
 yeoni:['홍련 지팡이','연화 예복','꽃비 장식'],
 neo:['월영 발톱','밤안개 망토','초승달 부적'],
 luna:['은월 마도서','새벽 로브','별빛 리본'],
 yun:['파쇄 장갑','월백 갑옷','묵옥 노리개']
};
export const tracks=[
 ['보급','카페 영업 완료','최대 HP',5],
 ['농장 연구','농장 수확','도시락 효력 %',25],
 ['전투 훈련','사냥 처치','공격',2],
 ['방어 훈련','방어전 승리','방어',2],
 ['공연 사기','공연 완료','회심 %p',5]
];
export const threshold=(i,n)=>Math.ceil(n*(n+1)/2*[.5,2,5,1,1][i]);
export const levels=points=>tracks.map((t,i)=>{
 let n=0;while(n<10&&points[i]>=threshold(i,n+1))n++;
 return n;
});
export const benefits=points=>levels(points).map((lv,i)=>Math.round(lv*tracks[i][3]/10));
export const forgeSteps=[3,6,10];
export const price=n=>n>=forgeSteps.at(-1)?0:2+Math.floor(n/2);
// 화면과 저장에서 같은 견적을 쓰고, 한 번에 선택한 장비 한 칸만 바꾼다.
export function forgeQuote(p,id,slot,level,target=level+1){
 if(!canDeploy(p,id)||![0,1,2].includes(slot)||!Number.isInteger(level)||level<0||p.gear[id]?.[slot]!==level)return null;
 if(!Number.isInteger(target)||target<=level||target>forgeSteps.at(-1)||target!==level+1&&!forgeSteps.includes(target))return null;
 let cost=0;
 for(let n=level;n<target;n++)cost+=price(n);
 const after=[...p.gear[id]];after[slot]=target;
 return {id,slot,level,target,cost,after,remaining:p.ore-p.spent-cost};
}
export const equipment=gear=>{
 const [a,b,c]=gear;
 return {atk:forgeSteps.filter(v=>a>=v).length,skill:a,def:forgeSteps.filter(v=>b>=v).length,hp:b,
  luck:c,crit:forgeSteps.filter(v=>c>=v).length*2};
};
export const blessings=['花 · 전원 최대 HP +2','月 · 회심 +3%p','星 · 첫 턴 이동 +1'];
export const newCareer=()=>({points:[0,0,0,0,0],ore:0,spent:0,visits:0,gear:Object.fromEntries(heroes.map(k=>[k,[0,0,0]])),wins:{},ranks:{},blessing:null,recipes:[]});
const nat=n=>Number.isSafeInteger(n)&&n>0?n:0;
export function progress(base,c){
 const p=structuredClone(base);
 // 기존 원정은 윤달을 유지한다. 그림자 손님을 포함한 신규 동료는 만남 완료 명단만 읽는다.
 if(c.type==='story'){
  // 달그늘의 마지막 대화는 정체만 밝힌다. 초대가 끝날 때까지 출전 명단에는 올리지 않는다.
  if(c.cafe?.meta?.devData&&c.cafe.ledger?.story?.['hanbi:100'])p.gatekeeperKnown=true;
  for(const id of ['yun',...extraHeroes]){
   if(canDeploy(p,id))continue;
   if(!STAFF_CREW.includes(id)&&!(c.cafe?.meta?.devData&&c.cafe.roster?.[id]?.usableFrom<=c.cafe.day))continue;
   (p.recruits??=[]).push(id);
   p.gear[id]??=[0,0,0];
  }
  if(p.recruits?.length===base.recruits?.length&&p.gatekeeperKnown===base.gatekeeperKnown)return base;
 }else if(c.type==='sync'){
  const a=c.cafe;
  if(!a?.meta?.devData)return base;
  const rewards=Object.entries(a.ledger?.rewards||{});
  const sum=prefix=>rewards.filter(([k])=>k.startsWith(prefix)).length;
  const defense=sum('defense:')+rewards.filter(([k,r])=>k.startsWith('tactics:')&&r?.won&&!r.practice).length;
  const points=[a.stats?.shiftsCompleted,a.farm?.harvests,a.hunter?.kills,defense,sum('performance:')];
  p.points=p.points.map((v,i)=>Math.max(v,nat(points[i])));
  p.visits=Math.max(p.visits,Object.keys(a.ledger?.tips||{}).length);
  p.recipes=[...new Set([...p.recipes,...recipes(a)])];
  p.ore=Math.max(p.ore,Math.floor(p.points[2]/5)+2*sum('stage:')+p.points[0]+p.points[3]+p.points[4]+Math.floor(p.points[1]/3));
 }else if(['deck.swap','deck.upgrade','deck.restore'].includes(c.type)){
  if(!editDeck(p,c))return base;
 }else if(c.type==='forge'){
  const quote=forgeQuote(p,c.id,c.slot,c.level,c.target);
  if(!quote||!(quote.remaining>=0))return base;
  p.spent+=quote.cost;p.gear[c.id]=quote.after;
 }else if(c.type==='bond'){
  if(!pairs.includes(c.pair)||(p.ranks[c.pair]||0)!==c.level||c.level>=5)return base;
  p.ranks[c.pair]=c.level+1;
 }else if(c.type==='bless'){
  if(p.blessing?.day>=c.day||![0,1,2].includes(c.choice))return base;
  p.blessing={day:c.day,choice:c.choice};
 }else if(c.type==='win'){
  if(c.state.result!=='win'||!c.state.field||c.state.prep?.practice)return base;
  p.wins[c.state.field]=Math.max(p.wins[c.state.field]||0,c.state.difficulty+1);
  recordStars(p,c.state);
  recordTrial(p,c.state);
 }else return base;
 return p;
}
export function loadout(p,day){
 const bonds=ranks(p.ranks);
 for(const k of Object.keys(bonds))bonds[k]=Math.min(5,bonds[k]+Math.min(2,Math.floor(p.visits/5)));
 return {...(p.storyCrew?{storyCrew:true}:{}),...(p.recruits?.length?{recruits:[...p.recruits]}:{}),recipes:p.recipes,bonds,gear:p.gear,boost:benefits(p.points),blessing:p.blessing&&p.blessing.day===day?p.blessing.choice:null};
}
export function train(s){
 const {boost=[0,0,0,0,0],gear={},blessing}=s.prep;
 const fortune=charmEffect(s.prep.charm);
 s.foodBonus=boost[1];
 for(const u of Object.values(s.units).filter(x=>!x.enemy)){
  const equip=equipment(gear[u.id]||[0,0,0]);
  u.hp=u.maxHp+=boost[0]+equip.hp+(blessing===0?2:0);
  u.atk+=boost[2]+equip.atk;u.def+=boost[3]+equip.def;
  u.skill+=equip.skill;u.luck+=equip.luck;u.crit=boost[4]+equip.crit+(blessing===1?3:0);
  if(fortune){
   u.hp=u.maxHp+=fortune.hp||0;
   u.atk+=fortune.atk||0;u.crit+=fortune.crit||0;
  }
  const opening=(blessing===2?1:0)+(fortune?.move||0);
  if(opening){u.extraMove=opening;u.move+=opening}
 }
}
