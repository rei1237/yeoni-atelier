import {allies,damage,dist,pos,tile,units} from './board.js';
import {jobOf} from './crew.js';
import {limitHit,fieldHit} from './oath-phases.js';

// 원정 외전의 필살기. 영입 동료도 자기 이름과 대사를 쓰고 효과는 직군을 따른다.
const arts={
 yeoni:['만자천홍','한 송이도 남김없이, 활짝 피어라!'],
 neo:['월하단영','달이 기울었다. 여기서 끝내지.'],
 luna:['은하의 포옹','내가 여기 있어. 다들 내 빛을 따라와!'],
 yun:['산하진명','자네들 뒤는 내게 맡기게.'],
 luna_sis:['새벽의 식탁','다들 괜찮아요? 따뜻할 때 한 입씩 드세요.'],
 moka:['금빛 여울','느려. 이 박자부터 따라와 봐!'],
 solv:['백야의 포효','첫 박에 맞춰. 내가 길을 열게!'],
 bambi:['별을 잇는 노래','내 목소리가 닿는 곳까지, 한 번 더!'],
 lune:['달빛의 화관','달빛아, 발끝마다 꽃을 피워 줘.'],
 museong:['천년의 뿌리','내 뒤로 와. 깊이 내린 뿌리는 흔들리지 않아.'],
 raven:['흑익절영','네 다음 박자는 내가 끊는다.'],
 seohanbi:['흑호일섬','달빛도 숨을 죽였군요. 한 번이면 돼요.']
};
// TEMP · 체력 비용은 매번 최대 체력을 기준으로 올림한다.
const roles={
 yeoni:{range:3,desc:'공격 피해 2배 · 대상 주변 두 칸의 적에게 절반 피해'},
 neo:{range:2,desc:'공격 피해 3배 · 살아남은 적은 이번 턴 이동 불가'},
 luna:{range:3,desc:'공격 피해 +4 · 다른 동료 전원 최대 HP의 40% 회복'},
 yun:{range:2,desc:'공격 피해 +5 · 이번 턴 아군 전원에게 보호막 6'}
};
export function secretRadius(u){return roles[jobOf(u.id)]?.range||0}
export function secretCells(s,p,u){
 return u&&jobOf(u.id)==='yeoni'?Object.keys(s.board).filter(q=>dist(p,q)<=2):[p];
}
export function canTarget(s,u,v,range,from=pos(u)){
 const d=dist(from,pos(v));
 return v.enemy&&v.hp>0&&d>0&&d<=range&&(d===1||tile(s,pos(v))!=='f')&&limitHit(s,v,1)>0;
}
export function secretArt(s,u){
 if(!s.field||s.prep?.secret!==1||!u||u.enemy||!Object.hasOwn(arts,u.id))return null;
 const [name,line]=arts[u.id],job=jobOf(u.id),{range,desc}=roles[job];
 const cost=Math.ceil(u.maxHp/4),used=!!u.secretUsed;
 const reason=used?'이미 사용':u.hp<=cost?'HP 부족':
  units(s).some(v=>canTarget(s,u,v,range))?'':'대상 없음';
 return {name,line,job,range,desc,cost,used,reason};
}

// 미리보기와 실행 모두 실제 대상의 현재 체력만큼만 피해·회복 수치를 기록한다.
export function secretActions(s,u){
 const art=secretArt(s,u);
 if(!art||art.reason)return [];
 return units(s).filter(v=>canTarget(s,u,v,art.range)).map(v=>{
  const base=damage(s,u,v);
  const amount=fieldHit(s,v,{yeoni:base*2,neo:base*3,luna:base+4,yun:base+5}[art.job]);
  const hits=[{id:v.id,amount:Math.min(v.hp,amount)}],heals=[],shields=[];
  if(art.job==='yeoni'){
   for(const w of units(s)){
    if(w.enemy&&w!==v&&dist(pos(w),pos(v))<=2){
     const splash=fieldHit(s,w,base);
     if(splash)hits.push({id:w.id,amount:Math.min(w.hp,splash)});
    }
   }
  }else if(art.job==='luna'){
   for(const w of allies(s)){
    if(w!==u&&w.hp<w.maxHp)heals.push({id:w.id,amount:Math.min(w.maxHp-w.hp,Math.ceil(w.maxHp*.4))});
   }
  }else if(art.job==='yun'){
   for(const w of allies(s))shields.push({id:w.id,amount:w.shield+6});
  }
  return {action:'secret',target:v.id,to:null,chance:{N:100,F:0,amount:[amount,amount]},secret:{...art,hits,heals,shields}};
 });
}

export function releaseSecret(s,u,a,events){
 const {cost,job,hits,heals,shields}=a.secret;
 u.hp-=cost;
 u.secretUsed=true;
 for(const {id:target,amount} of hits){
  const w=s.units[target];
  w.hp-=amount;
  if(job==='neo'&&w.hp)w.bound=s.round;
  events.push({kind:'hit',id:u.id,target,amount,p:pos(w),splash:target!==a.target,defeated:!w.hp});
 }
 for(const {id:target,amount} of heals){
  const w=s.units[target];
  w.hp+=amount;
  events.push({kind:'heal',id:u.id,target,amount,p:pos(w)});
 }
 for(const {id:target,amount} of shields){
  const w=s.units[target];
  w.shield=amount;
  events.push({kind:'shield',id:u.id,target,amount,p:pos(w)});
 }
 return hits.some(hit=>!s.units[hit.id].hp);
}
