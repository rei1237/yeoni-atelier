// 모드가 바뀌면 해당 화면이 소유한 입력·오디오·애니메이션을 함께 해제한다.
import {reserveActivityAudio} from './audio.js';

export function createActivityScreen({stateOf, command, save, render, notify, expedition=false}) {
  const root=document.querySelector('#activity-screen');
  let dispose, mounted=null, trigger, lastCheckpoint=0;
  const send=(cmd)=>{
    const state=stateOf();
    if (!state) return {ok:false,reason:'카페를 먼저 열어 주세요.'};
    const fast=cmd.type==='tactics.tick';
    const beforePhase=state.activity?.battle?.phase;
    const before=fast?null:structuredClone(state);
    const result=command(state,{...cmd,sessionId:state.activity?.id});
    if (!result.ok) return result;
    if(fast && beforePhase===state.activity?.battle?.phase && performance.now()-lastCheckpoint<2000) return result;
    const stored=save();
    if (!stored.ok) {
      const restore=before||stored.previous;
      if (restore) {
        for (const key of Object.keys(state)) if (!(key in restore)) delete state[key];
        Object.assign(state,restore);
      }
      if(state.activity?.battle)state.activity.battle.paused=true;
      notify(stored.reason);
      return stored;
    }
    lastCheckpoint=performance.now();
    return result;
  };
  function close(fromBack=false){
    if(!stateOf()?.activity)return;
    const result=send({type:'session.close'});
    if(!result.ok)return;
    mounted=null;
    dispose?.();dispose=null;
    root.replaceChildren();root.hidden=true;
    delete document.body.dataset.activity;
    reserveActivityAudio(false);
    if(!fromBack && history.state?.atelierActivity) history.back();
    render();
    if(trigger?.isConnected)trigger.focus({preventScroll:true});
  }
  if(expedition)root.addEventListener('click',event=>{
    const link=event.target.closest('a.expedition-link');
    if(!link)return;
    event.preventDefault();
    const href=link.href;
    close(true);
    if(!stateOf()?.activity)location.assign(href);
  });
  async function show(){
    const state=stateOf(), a=state.activity;
    if(!a||mounted===a.id)return;
    mounted=a.id; trigger=document.activeElement;
    document.body.dataset.activity=a.kind;
    reserveActivityAudio(true);
    for(const id of ['app','world-screen','sheet-wrap','overlay']) document.getElementById(id).hidden=true;
    root.hidden=false;root.textContent='게임을 준비하고 있어요.';
    if(!history.state?.atelierActivity)history.pushState({atelierActivity:a.id},'',location.pathname+location.search+'#'+a.kind);
    try {
      const mount=a.kind==='defense'?(await import('./tactics.js')).mountDefense:(await import('./rhythm.js')).mountPerformance;
      if(mounted!==a.id)return;
      root.replaceChildren();
      const current=()=>mounted===a.id&&stateOf()?.activity?.id===a.id;
      const sendHere=cmd=>current()?send(cmd):{ok:false,reason:'이 게임은 이미 끝났어요.'};
      dispose=mount(root,{state,expedition,send:sendHere,monthly:a.monthly,exit:()=>{if(current())close();}});
      root.querySelector('button')?.focus({preventScroll:true});
    } catch(err) {
      if(mounted!==a.id)return;
      console.error(err);close();notify('게임 화면을 열 수 없어요. 카페에서 다시 시도해 주세요.');
    }
  }
  return {show,close,open(kind,monthly=false){
    const result=send({type:'session.open',kind,monthly});
    if(result.ok)show();else notify(result.reason);
  }};
}
