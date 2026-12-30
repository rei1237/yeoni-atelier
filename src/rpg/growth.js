import {skillsFor,levels} from './techniques.js';
import {extraHeroes,jobOf} from './crew.js';
import {randInt} from '../core/rng.js';
import {actors,allies} from './board.js';
export const stats=['maxHp','atk','def','skill','speed','luck'];
export const statNames=['체력','공격','방어','기량','속도','행운'];
export const passive={yun:'갑옷 깨기로 방어 2 감소',yeoni:'첫 개통 때 인접 동료 방어 +1',neo:'끊기 후 한 칸 이동',luna:'첫 회복량 +2'};
for(const key of extraHeroes)passive[key]=passive[jobOf(key)];
export function initGrowth(s){
 s.initialProfile=structuredClone(s.profile);s.ledger={};s.levels=[];
 for(const u of allies(s)){
  const row=s.profile?.[u.id]||{actorId:u.id,form:u.form,growthSeed:s.seed,growthIndex:0,
   level:1,xp:0,statGains:Array(6).fill(0),growthCounters:Array(6).fill(0),learnedPassives:[],rewardIds:[]};
  Object.assign(u,structuredClone(row),{bonus:[],activity:0,roundXP:{},usedHeal:false});
  stats.forEach((k,i)=>u[k]+=u.statGains[i]);u.hp=u.maxHp;
 }
}
// TEMP · 첫 기술을 배운 뒤에는 전장 진도에 맞춰 성장한다. 뒤늦게 출전한 동료는 원래 경험치를 받는다.
export const fieldLevel=n=>Math.min(30,1+Math.floor((n-1)*.57));
// TEMP · 실제 레벨과 분리해 경험치·전직·저장에는 임시 수치를 쓰지 않는다.
export const combatLevel=u=>Math.max(u.level,u.training?.level||0);
export function trainMobile(s){
 const {moonRank,relay}=s.prep;
 if(![0,1,2].includes(moonRank))return;
 for(const u of allies(s)){
  if(relay===1?jobOf(u.id)!=='neo':u.id!=='neo')continue;
  // 종전 편성은 견습부터 영냥이만 공격 +2였다. 새 편성은 전직할 때마다 한 단계씩 올린다.
  u.atk+=relay===1?moonRank:2;
  u.range=1+moonRank;
 }
}
function paced(s,u){
 return s.prep?.pace===1&&u.level>=Math.max(5,fieldLevel(s.operation.n));
}
function draw(u,i){
 let seed=u.growthSeed;
 for(const ch of [u.actorId,u.level,stats[i]].join('/'))seed=Math.imul(seed^ch.charCodeAt(0),16777619);
 return randInt({seed},0,99);
}
export function gain(s,u,xp,events){
 if(u.level>=30||!xp)return;
 u.xp+=xp;
 events.push({kind:'xp',id:u.id,amount:xp});
 while(u.xp>=100&&u.level<30){
  u.xp-=100;u.level++;u.growthIndex++;
  const rates=actors[jobOf(u.id)][11],before=stats.map(k=>u[k]);
  const hits=rates.map((rate,i)=>draw(u,i)<rate||u.bonus.includes(i));
  if(!hits.some(Boolean))hits[rates.indexOf(Math.max(...rates))]=true;
  u.bonus=[];
  hits.forEach((hit,i)=>{
   if(hit){
    const n=i?1:2;
    u.growthCounters[i]++;u.statGains[i]+=n;u[stats[i]]+=n;
    if(!i&&u.hp)u.hp+=n;
   }
   if(u.growthIndex%5===0&&u.growthIndex*rates[i]-100*u.growthCounters[i]>200)u.bonus.push(i);
  });
  if(u.level===3)u.learnedPassives.push(passive[u.id]);
  const level={kind:'level',id:u.id,level:u.level,before,after:stats.map(k=>u[k])};
  if(s.prep?.growth===1&&levels.includes(u.level))level.learned=skillsFor(u)[levels.indexOf(u.level)];
  s.levels.push(level);events.push(level);
 }
 if(u.level===30)u.xp=0;
}
export function activity(s,u,base,kill,events){
 if((s.objective.holder===u.id||s.prep?.relay===1&&s.operation?.carrier===u.id)&&!s.ledger['hour/'+u.id]){
  s.ledger['hour/'+u.id]=true;base=Math.max(18,base);
 }
 const prev=u.roundXP[s.round]||0;
 const cap=paced(s,u)?32:75;
 const target=s.prep?.campaign===1?fieldLevel(s.operation.n):s.recommended||1;
 const xp=Math.min(30-prev,Math.max(0,cap-u.activity),Math.floor((base+(kill?10:0))*(u.level+2<=target?1.5:1)));
 u.activity+=xp;u.roundXP[s.round]=prev+xp;gain(s,u,xp,events);
}
export function settle(s,events){
 if(s.result!=='win')return;
 s.profile=structuredClone(s.profile||{});
 for(const u of Object.values(s.units).filter(v=>!v.enemy)){
  const key=[s.profileId,s.mapId,'first',u.id].join('/');
  if(u.rewardIds.includes(key))continue;
  u.rewardIds.push(key);
  const gap=s.prep?.pace===1?fieldLevel(s.operation.n)-u.level:0;
  const training=Math.min(200,Math.max(0,gap-2)*20);
  // TEMP · 선두가 마지막 지역을 앞두고 성장 상한에 닿지 않도록 격차에 따라 조절한다.
  const bonus=s.prep?.campaign===1&&gap<=-2?18:27;
  gain(s,u,paced(s,u)?bonus:65+training,events);
  const fields=['actorId','form','growthSeed','growthIndex','level','xp','statGains','growthCounters','learnedPassives','rewardIds'];
  s.profile[u.id]=Object.fromEntries(fields.map(k=>[k,structuredClone(u[k])]));
 }
}

// 승리창에서는 레벨을 넘긴 분량까지 포함해 저장된 경험치만 센다.
export function growthReceipt(s,id){
 const before=s.initialProfile?.[id],after=s.profile?.[id];
 const key=[s.profileId,s.mapId,'first',id].join('/');
 const fresh=s.result==='win'&&!!after?.rewardIds.includes(key)&&!before?.rewardIds.includes(key);
 const total=fresh?(after.level-(before?.level??1))*100+after.xp-(before?.xp??0):0;
 const active=Math.min(total,s.units[id].activity);
 return {fresh,total,active,bonus:total-active};
}

// TEMP · 장 번호를 저장된 전장 ID에서 재구성한다. 증원도 같은 표를 쓴다.
export function strengthen(s,u){
 if(!u.enemy){
  // TEMP · 권장 레벨보다 세 단계 낮은 선까지 직군별 평균 성장분을 빌려준다.
  // statGains와 영구 특성을 건드리지 않아 이미 배운 능력이나 승리 보상과 섞이지 않는다.
  if(s.prep.relay===1&&!s.prep.practice){
   const level=fieldLevel(s.operation.n)-3,gap=level-u.level;
   if(gap>0){
    const rates=actors[jobOf(u.id)][11];
    u.training={level};
    stats.forEach((key,i)=>u[key]+=Math.floor(gap*rates[i]/100)*(i?1:2));
    u.hp=u.maxHp;
   }
   return;
  }
  // TEMP · 세 번째 지역부터 뒤늦게 합류하거나 쉬었던 동료의 전투 수치를 보완한다.
  // 이전 편성의 마지막 네 전투도 당시의 훈련과 동일한 수치로 재생한다.
  if(s.prep.court===1&&s.operation.n>=(s.prep.deck?.version===1?25:49)&&!s.prep.practice){
   const support=Math.max(0,Math.floor((fieldLevel(s.operation.n)-u.level-3)/3));
   if(support){
    u.mentoring=support;
    u.hp=u.maxHp+=support*2;u.atk+=support;u.def+=support;
   }
  }
  return;
 }
 if(s.prep?.traits===1){
  if(u.raid==='runner')u.move++;
  if(u.raid==='lurker')u.role='flank';
  if(u.raid==='seohanbi_tiger')u.range=2;
 }
 if(s.prep?.growth!==1)return;
 if(s.prep.pace===1){
  const level=fieldLevel(s.operation.n),d=s.difficulty;
  const stage=level-1,extra=Math.floor(stage*d/10);
  u.level=level;
  u.hp=u.maxHp+=Math.floor(stage*(u.role==='boss'?1.5:.76))+extra;
  // 수문을 연 직후 한 번의 집중 공격으로 끝나던 나루 전투에 두 번째 공방을 남긴다.
  if(s.prep.campaign===1&&u.raid==='cheongtokki')u.hp=u.maxHp+=28;
  u.atk+=Math.floor(stage*.42)+extra;
  u.def+=Math.floor(stage*.19)+Math.floor(extra/2);
  // TEMP · 반격이 있는 원정에서는 첫 다섯 의뢰 동안 기본 성장만 적용한다.
  // 시식대에서 증원이 강해지고 막차를 지킬 무렵부터 기존 수계 난이도로 합류한다.
  if(s.prep.deck?.version===1&&!s.prep.practice&&s.operation.n>=3){
   const n=s.operation.n;
   if(s.prep.counter===1&&n<6)return;
   const opening=s.prep.counter===1&&n<11;
   u.atk+=1+(opening?0:Math.floor(n/7))+Number(!!u.joins);
   if(n>=9&&u.joins)u.range=2;
   u.hp=u.maxHp+=opening?1:Math.ceil(n/6);
  }
  return;
 }
 const tier=Math.floor((s.operation.n-1)/6);
 u.level=1+tier*2;
 u.hp=u.maxHp+=tier*(u.role==='boss'?4:2);
 u.atk+=tier;
 u.def+=Math.floor(tier/2);
}
