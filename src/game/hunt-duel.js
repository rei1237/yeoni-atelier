import {stageDef,stageAllows} from '../data/hunt-stages.js';
import {retryGuard} from './hunt-trails.js';

// 지난 사냥의 조건이 같을 때만 기록을 비교한다. 여러 단계를 합산한 기록은 제외한다.
export function chaseTarget(last,hunterId,depth){
 if(last?.hunterId!==hunterId||last.startDepth!==depth||last.depth!==depth||!(last.kills>0)||!(last.elapsedMs>0))return 0;
 const portion=Math.min(1,stageDef(depth).prepMs/last.elapsedMs);
 return Math.floor(last.kills*portion)+1;
}
export function chaseInvite(state,hunterId,depth){
 const help=retryGuard(state,hunterId,depth);
 if(help&&stageAllows(depth,'rabbit_brute')){
  const tip=stageAllows(depth,'shade_thorn')?'강타의 원을 벗어나 가시 점선 옆으로 피해요.':'변이 청토끼가 발을 들면 원 밖으로 피해요.';
  return tip+' 갈림길에서 쉬면 이번 단계에서 받는 피해가 '+Math.round(help*100)+'% 더 줄어요.';
 }
 if(help)return '공방을 열기 위한 마지막 관문이에요. 갈림길에서 쉬면 이번 단계에서 받는 피해가 '+Math.round(help*100)+'% 줄어요.';
 const target=chaseTarget(state.lastHunt,hunterId,depth);
 if(target&&state.lastHunt.status==='down'&&stageAllows(depth,'shade_thorn')&&!stageAllows(depth,'heukwol_fragment'))
  return '가시 그림자가 점선을 따라 여러 발을 쏴요. 조준하면 옆으로 크게 피해요. · 추격 목표 '+target+'마리';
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
