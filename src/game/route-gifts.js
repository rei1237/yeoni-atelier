// 정산 영수증에 교환과 사용을 따로 기록한다. 기존 영수증에는 소급 지급하지 않는다.
export const districts=['꽃등 평원','연화 수계','영월 산맥','흑월 변경'];
export const seals=['꽃등 은화','물빛 진주','달빛 황수정','흑월 보석'];
export const prices=[20000,40000,60000,80000];
export const routeSeal=n=>({name:seals[n],value:prices[n]});
const parcels=s=>Object.entries(s.ledger.rewards).filter(([id,r])=>id.startsWith('defense-request:')&&Number.isInteger(r?.zone)&&seals[r.zone]).map(([,r])=>r);
export function supplies(s){
 const list=parcels(s),stock=seals.map((_,i)=>list.filter(r=>r.zone===i&&!r.sold).length);
 return {stock,total:stock.reduce((v,n,i)=>v+n*prices[i],0),boxes:list.filter(r=>!r.used).length};
}
export function sellSeals(s){
 if(!s.meta.devData||s.mode!=='prep'||s.activity||s.interior?.draft||s.paused)return {ok:false,reason:'영업 준비 중에 교환해 주세요.'};
 const {total}=supplies(s);
 if(!total)return {ok:false,reason:'교환할 기념품이 없어요.'};
 for(const r of parcels(s))if(!r.sold)r.sold=s.day;
 s.gold+=total;
 return {ok:true,gold:total};
}
export function openSupply(s){
 const parcel=parcels(s).find(r=>!r.used);
 if(parcel){parcel.used=s.shift.id;s.shift.merchants=true}
}

// 사냥의 최초 돌파 원장이 전직 재료 보유 기록이다. 예전 돌파도 인정하고 반복 사냥은 중복 계산하지 않는다.
export const badges=[
 {stage:3,level:3,name:'달조각',title:'달빛 검사',range:2},
 {stage:10,level:8,name:'보름달 인장',title:'월영 기사',range:3}
];
export const relicAt=n=>badges.find(b=>b.stage===n);
export function moonClass(cafe,level=1){
 const owned=badges.map(b=>!!cafe?.ledger?.rewards?.['stage:neo:'+b.stage]);
 const i=badges.findLastIndex((b,j)=>owned[j]&&level>=b.level);
 const next=badges[i+1];
 return {rank:i+1,title:badges[i]?.title||'견습 검사',range:badges[i]?.range||1,
  hint:next?'다음 전직 · '+next.title+'　전투 Lv.'+next.level+' + '+(owned[i+1]?next.name+' 보유':'영냥이 사냥 '+next.stage+'단계 첫 돌파로 '+next.name+' 획득'):'최종 전직 완료'};
}
