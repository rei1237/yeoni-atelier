import {stageDef} from '../data/hunt-stages.js';

// 지난 사냥의 조건이 같을 때만 기록을 비교한다. 여러 단계를 합산한 기록은 제외한다.
export function chaseTarget(last,hunterId,depth){
 if(last?.hunterId!==hunterId||last.startDepth!==depth||last.depth!==depth||!(last.kills>0)||!(last.elapsedMs>0))return 0;
 const portion=Math.min(1,stageDef(depth).prepMs/last.elapsedMs);
 return Math.floor(last.kills*portion)+1;
}
export function chaseInvite(state,hunterId,depth){
 const target=chaseTarget(state.lastHunt,hunterId,depth);
 return target?'달빛 추격 · 지난 사냥의 속도를 넘어 보세요. 보스가 나오기 전에 '+target+'마리 처치가 목표예요.':
  '드래그나 방향키로 움직여요. 가까운 적은 자동으로 공격해요.';
}

export function chaseCue(h,last,moving){
 if(h.status!=='running'||h.bossSpawned||h.stageChoice||h.cleared||h.boss)return '';
 if(h.elapsedMs<5200){
  if(!moving&&!h.kills)return '드래그나 방향키로 이동 · 자동 공격';
  return h.hunterId==='yeoni_pig'?'적을 처치해 꽃잎포를 채워요':'별조각을 모아 기술을 골라요';
 }
 const target=chaseTarget(last,h.hunterId,h.depth);
 if(!target)return '';
 if(h.kills>=target)return '✦ 달빛 추격 성공　'+h.kills+'마리';
 return '달빛 추격　'+h.kills+' / '+target+'마리';
}
