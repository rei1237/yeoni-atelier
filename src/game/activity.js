import {defenseOpen,defenseHint} from './interference.js';
import { nextId } from './state.js';
import {MAPS} from '../data/tactics.js';
import { concertCheck } from './fans.js';

const fail = reason => ({ok:false, reason});
export function activityCommand(state, cmd) {
  if (cmd.type === 'session.open') {
    if (state.activity) return fail('진행 중인 게임에서 카페로 돌아와 주세요.');
    if (!['prep','shift','settlement'].includes(state.mode) || state.interior.draft || state.outdoor?.draft)
      return fail('카페로 돌아온 뒤 시작할 수 있어요.');
    if (!['defense','performance'].includes(cmd.kind)) return fail('게임을 찾을 수 없어요.');
    if(cmd.kind==='defense'&&!defenseOpen(state))return fail(defenseHint);
    const monthly = cmd.kind === 'performance' && cmd.monthly === true;
    if (monthly) {
      const eligible = concertCheck(state);
      if (!eligible.ok) return eligible;
    }
    state.activity = {kind:cmd.kind, id:nextId(state,'activity'), returnPaused:state.paused, monthly};
    return {ok:true, id:state.activity.id};
  }
  if (!state.activity || state.activity.id !== cmd.sessionId) return fail('이미 끝난 게임이에요.');
  if (cmd.type === 'session.close') {
    state.paused = state.activity.returnPaused;
    state.activity = null;
    return {ok:true};
  }
  return fail('게임 명령을 찾을 수 없어요.');
}

export function restoreActivity(state) {
  const a = state.activity;
  if (!a) return;
  if (a.kind === 'defense' && typeof a.id === 'string' && ['prep','shift','settlement'].includes(state.mode)) {
    const b=a.battle;
    if (!b) return;
    const intact=Object.hasOwn(MAPS,b.map) && typeof b.runId==='string' &&
      Number.isInteger(b.level) && b.level>=1 && b.level<=20 &&
      ['units','enemies','shots','summons','effects','roster','schedule'].every(key=>Array.isArray(b[key])) &&
      b.schedule.length>0 && b.settings && b.metrics && b.returnAt && b.costUses && b.training;
    if (intact && ['ready','fighting','result'].includes(b.phase)){
      if(b.phase==='result'){
        const receipt=state.ledger.rewards['tactics:'+b.runId];
        if(receipt?.sessionId===a.id){b.receipt=receipt;return;}
      }else{
        b.paused=b.phase==='fighting';return;
      }
    }
  }
  if (a.kind==='performance' && !a.run && a.receipt) {
    const receipt=state.ledger.rewards['performance:'+a.receipt.performanceSessionId];
    if (receipt && receipt.sessionId===a.id) {
      a.receipt=receipt;
      return;
    }
  }
  state.paused = a.returnPaused === true;
  state.activity = null;
}
