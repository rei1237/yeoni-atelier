import {encoreRecord} from './encore.js';
import {recommend} from './referrals.js';
import {chartFor} from '../data/rhythm-charts.js';
import {quartetReady} from '../data/quartet.js';
import {bandSong} from '../data/album.js';
import {concertCheck,holdConcert} from './fans.js';
import {nextId} from './state.js';
import {claimVillageBonus} from './village-bonus.js';

export const WINDOWS = Object.freeze({Perfect:45,Great:90,Good:140});
const POINTS = Object.freeze({Perfect:100,Great:75,Good:40,Miss:0});
export const RECONTACT_MS=280;
export const gradeHit = delta => {
  const ms=Math.abs(delta);
  return Object.keys(WINDOWS).find(key=>ms<=WINDOWS[key])||'Miss';
};
export function createPlay(chart){
  return {chart,states:chart.notes.map(()=>({phase:'pending'})),counts:{Perfect:0,Great:0,Good:0,Miss:0},badBars:{},lanes:new Map(),combo:0,maxCombo:0,earned:0,count:0,time:0,last:null,recent:[]};
}
function score(play,judge,note,offset=null){
  play.counts[judge]++;
  play.count++;
  play.earned+=POINTS[judge];
  play.combo=judge==='Miss'?0:play.combo+1;
  play.maxCombo=Math.max(play.maxCombo,play.combo);
  if(judge==='Miss')play.badBars[note.bar]=(play.badBars[note.bar]||0)+1;
  play.last={judge,at:play.time,lane:note.lane,offset};
  play.recent.push(play.last);
  if(play.recent.length>12)play.recent.shift();
}
function tail(play,note,judge,offset=null){
  const st=play.states[note.id];
  st.phase=judge==='Miss'?'failed':'ended';
  if(play.lanes.get(note.lane)===note.id)play.lanes.delete(note.lane);
  score(play,judge,note,offset);
}
export function advancePlay(play,ms){
  play.time=Math.max(play.time,ms);
  for(const note of play.chart.notes){
    const st=play.states[note.id];
    if(st.phase==='pending'&&ms>note.at+WINDOWS.Good){
      st.phase='failed';score(play,'Miss',note);
      if(note.end!==null)score(play,'Miss',note);
    }else if(st.phase==='recontact'&&ms>st.grace)tail(play,note,'Miss');
    else if(st.phase==='holding'&&ms>=note.end)tail(play,note,'Perfect');
  }
}
// 입력 로그와 실시간 판정은 같은 함수를 쓴다. 홀드는 머리와 꼬리에서만 점수를 준다.
export function applyInput(play,event){
  const {t,lane,kind}=event;
  advancePlay(play,t);
  if(kind==='break'){
    for(const id of play.lanes.values()){
      const st=play.states[id];
      if(st.phase==='holding'){st.phase='recontact';st.grace=Math.min(play.chart.end,t+RECONTACT_MS);}
    }
    return;
  }
  const active=play.lanes.get(lane);
  if(active!==undefined){
    const note=play.chart.notes[active], st=play.states[active];
    if(kind==='down'&&st.phase==='recontact'){
      st.phase='holding';if(t>=note.end)tail(play,note,'Perfect');
    }else if(kind==='up'||kind==='cancel')tail(play,note,kind==='cancel'?'Miss':gradeHit(t-note.end),kind==='cancel'?null:t-note.end);
    return;
  }
  if(kind!=='down')return;
  let target=null;
  for(const note of play.chart.notes){
    if(note.at>t+WINDOWS.Good)break;
    if(note.lane===lane&&play.states[note.id].phase==='pending'&&Math.abs(note.at-t)<=WINDOWS.Good&&(!target||Math.abs(note.at-t)<Math.abs(target.at-t)))target=note;
  }
  if(!target)return;
  score(play,gradeHit(t-target.at),target,t-target.at);
  if(target.end!==null){play.states[target.id].phase='holding';play.lanes.set(lane,target.id);}
  else play.states[target.id].phase='ended';
}
export function summarizePlay(play){
  const score=Math.round(1_000_000*play.earned/(play.chart.units*100));
  return {score,accuracy:score/10000,rank:score>=980000?'S':score>=900000?'A':score>=750000?'B':score>=550000?'C':'D',maxCombo:play.maxCombo,counts:{...play.counts},missedBars:Object.entries(play.badBars).sort((a,b)=>b[1]-a[1]||a[0]-b[0]).slice(0,3).map(([bar])=>Number(bar))};
}
export function replayPerformance(chart,events){
  if(!Array.isArray(events)||events.length>chart.units*12+3000)return null;
  const play=createPlay(chart),down=new Set();let prev=0;
  for(const event of events){
    if(!event||!Number.isFinite(event.t)||event.t<prev||event.t>chart.end+500||!['down','up','cancel','break'].includes(event.kind))return null;
    prev=event.t;
    if(event.kind==='break')down.clear();
    else{
      if(!Number.isInteger(event.lane)||event.lane<0||event.lane>3)return null;
      if(event.kind==='down'){if(down.has(event.lane))continue;down.add(event.lane);}
      else{if(!down.delete(event.lane))continue;}
    }
    applyInput(play,event);
  }
  advancePlay(play,chart.end+501);
  return summarizePlay(play);
}
const deny=reason=>({ok:false,reason});
export function rhythmCommand(state,cmd){
  const act=state.activity;
  const receipt=cmd.performanceSessionId&&state.ledger.rewards['performance:'+cmd.performanceSessionId];
  if(cmd.type==='rhythm.finish'&&receipt&&receipt.sessionId===cmd.sessionId)return {ok:true,duplicate:true,receipt};
  if(act?.kind!=='performance'||act.id!==cmd.sessionId)return deny('공연장을 다시 열어 주세요.');
  if(cmd.type==='rhythm.finish'&&act.receipt?.practice&&act.receipt.performanceSessionId===cmd.performanceSessionId)
    return {ok:true,duplicate:true,receipt:act.receipt};
  if(cmd.type==='rhythm.begin'){
    if(act.run)return deny('연주 중인 곡이 있어요.');
    const chart=chartFor(cmd.songId,cmd.difficulty);
    if(!chart)return deny('곡과 난이도를 다시 선택해 주세요.');
    const quartet=bandSong(chart.songId);
    if(quartet&&act.monthly)return deny('합동 무대는 달빛 무대에서 선택해 주세요.');
    if(act.monthly){const check=concertCheck(state);if(!check.ok)return check;}
    const id=nextId(state,'performance');
    act.run={id,songId:chart.songId,difficulty:chart.difficulty,version:chart.version};
    if(quartet&&!quartetReady(state))act.run.practice=true;
    delete act.receipt;
    return {ok:true,performanceSessionId:id};
  }
  const run=act.run;
  if(!run||cmd.performanceSessionId!==run.id)return deny('현재 연주를 확인할 수 없어요.');
  if(cmd.type==='rhythm.cancel'){delete act.run;return {ok:true};}
  const chart=chartFor(run.songId,run.difficulty);
  if(cmd.type!=='rhythm.finish'||!chart||run.version!==chart.version)return deny('공연 결과를 확인할 수 없어요.');
  if(!Number.isFinite(cmd.playedUntil)||cmd.playedUntil<chart.end)return deny('아직 연주가 끝나지 않았어요.');
  const result=replayPerformance(chart,cmd.events);
  if(!result)return deny('입력 기록을 읽을 수 없어요.');
  // 초대 연습은 이번 화면에서만 결과를 본다. 정식 공연 원장·추천·도장에는 남기지 않는다.
  if(bandSong(run.songId)&&(run.practice||!quartetReady(state))){
    act.receipt={...result,practice:true,gold:0,record:false,bestScore:result.score,encore:null,
      sessionId:act.id,performanceSessionId:run.id,songId:run.songId,difficulty:run.difficulty,version:run.version,monthly:false};
    delete act.run;return {ok:true,receipt:act.receipt};
  }
  let gold,village;
  if(act.monthly){
    const concert=holdConcert(state);if(!concert.ok)return concert;
    gold=concert.gold;
  }else{
    village=claimVillageBonus(state,'performance',result);
    gold=Math.round(90+result.score/100000*9)+(village?.amount||0);
    state.gold+=gold;
  }
  const records=state.performanceRecords??={};
  const key=chart.key+'@'+chart.version,previous=records[key];
  const record=!previous||result.score>previous.score;
  const summary={...result,encore:encoreRecord(state,key,result),gold,record,bestScore:record?result.score:previous.score,performanceSessionId:run.id,sessionId:act.id,songId:run.songId,difficulty:run.difficulty,version:run.version,monthly:!!act.monthly};
  if(village)summary.village=village;
  if(record)records[key]={score:result.score,maxCombo:result.maxCombo,accuracy:result.accuracy};
  state.ledger.rewards['performance:'+run.id]=summary;
  if(result.score>0)recommend(state,'stage');
  act.receipt=summary;delete act.run;
  return {ok:true,receipt:summary};
}
