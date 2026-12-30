import {damage,direction,dist,pos,reach} from './board.js';
import {fieldHit} from './oath-phases.js';

// 실제 HP와 보호막에 같은 순서로 적용한다. 가드가 줄인 양은 보호막 흡수와 따로 기록한다.
export function strike(s,u,v,reply=false){
 const power=target=>{
  const n=damage(s,u,target);
  if(!reply)return n;
  const half=Math.ceil(n/2);
  return target.enemy?fieldHit(s,target,half):half;
 };
 const amount=power(v);
 const guarded=v.guard?power({...v,guard:false})-amount:0;
 const absorbed=Math.min(v.shield,amount);
 const loss=Math.min(v.hp,amount-absorbed);
 v.hp-=loss;v.shield-=absorbed;
 return {target:v.id,p:pos(v),attack:u.atk,amount,guarded,absorbed,loss};
}

// 반격은 기본 공격 한 번으로 끝난다. 특수기용 전장 전체 추적 거리는 빌리지 않는다.
export function counter(s,defender,attacker){
 if(s.prep?.counter!==1||!defender.hp||!attacker.hp||defender.enemy===attacker.enemy)return null;
 const range=defender.id==='eclipse'?1:defender.id==='bell'?defender.range:reach(s,defender);
 const from=pos(defender),p=pos(attacker);
 if(dist(from,p)>range)return null;
 const {amount,loss,guarded,absorbed}=strike(s,defender,attacker,true);
 if(!amount)return null;
 defender.facing=direction(from,p);
 return {kind:'hit',id:defender.id,target:attacker.id,p,amount:loss,guarded,absorbed,counter:true,reaction:true,defeated:!attacker.hp};
}
