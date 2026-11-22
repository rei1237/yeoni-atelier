// 23dc50c의 구 영업형 공연이 이미 시작된 순간의 저장 형태. 새 공연을 시작하는 API와 분리한다.
import {TEMP} from '../../src/config/balance.temp.js';
import {stagePerformers,stagePower} from '../../src/game/fans.js';

export function legacyShiftShow(state, songId='dest1nova-20') {
  const {shift}=state;
  const now=shift.elapsedMs;
  const performers=stagePerformers(state);
  const power=stagePower(state,performers);
  state.version=3;
  state.fever.gauge=0;
  state.stage={activeUntil:now+TEMP.STAGE.DURATION_MS,performers,power,
    nextThrowAt:now+TEMP.STAGE.THROW_EVERY_MS,gold:0,songId};
  for(const id of performers)state.people[id].activity='performing';
  for(const visit of Object.values(state.visits))if(visit.acceptAt!=null&&!visit.settled)visit.staged=power;
  shift.nextSpawnAt=Math.min(shift.nextSpawnAt,now+TEMP.STAGE.FIRST_GUEST_MS);
  shift.stages=(shift.stages||0)+1;
  return state.stage;
}

export function legacyShiftDefense(state) {
  state.version=3;
  state.shift.defense={version:2,integrity:5,enemies:[],spawned:0,defeated:0,
    nextAt:state.shift.elapsedMs+1500,done:false};
}
