import {routeAccess,fieldLock} from './access.js';
import {moonClass} from '../game/route-gifts.js';
import {charmDay,charmToday} from '../game/fortune-charm.js';
import {eligible} from './requests.js';
import {dispatch,registerLab} from '../game/engine.js';
import {SAVE_KEYS} from '../core/save.js';
import {expedition,record,replay,step} from './battle.js';
import {newCareer,progress,loadout} from './career.js';
import {bondKey,ranks} from './bonds.js';
import {ids,campaignIds} from './fields.js';
export const key='yeoni-atelier.dev-expedition.v4';
export const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});
const read=k=>JSON.parse(localStorage.getItem(k));
function migrate(){
 const p=newCareer(),profile={};
 p.ranks=ranks(read(bondKey));
 for(const id of ids.slice(0,4)){
  try{
   const v=read('yeoni-atelier.dev-lab.v3.'+id);
   if(!v)continue;
   const s=replay(v.first||v.current);
   if(s.result!=='win')continue;
   for(const [k,u] of Object.entries(s.profile)){
    if(!profile[k]||profile[k].level*100+profile[k].xp<u.level*100+u.xp)profile[k]=u;
   }
  }catch{/* v3 보존 */}
 }
 if(!Object.keys(profile).length)p.storyCrew=true;
 return {career:p,profile:Object.keys(profile).length?profile:null,run:null};
}
registerLab((s,c)=>s.mapId==='EXP/career'?progress(s.value,c):step(s,c));
const advance=(p,c)=>dispatch({mapId:'EXP/career',rulesVersion:4,profileId:'dev-lab',value:p},c);
let raw;
export let data;
try{
 raw=localStorage.getItem(key);
 data=raw===null?migrate():JSON.parse(raw);
 if(!data.career.gear||data.run&&!campaignIds.includes(data.run.mapId.slice(4)))throw Error();
}catch{
 document.querySelector('#lab').innerHTML='<article>원정 기록을 열 수 없어요. 기존 저장은 보존했어요. <a href="/?dev=1">카페로</a></article>';
 throw Error('원정 기록 확인 필요');
}
function write(next){
 if(localStorage.getItem(key)!==raw)throw Error('다른 탭에서 기록이 바뀌었어요. 새로고침해 주세요.');
 const value=JSON.stringify(next);
 try{localStorage.setItem(key,value)}catch{throw Error('저장 공간을 확인해 주세요.')}
 data=next;raw=value;
}
export function update(cmd){
 const career=advance(data.career,cmd);
 if(career!==data.career)write({...data,career});
}
export function save(s){
 const run=record(s),victory=s.result==='win'&&s.prep.requestOwner;
 const requests=victory?{...data.requests,[s.field]:run}:data.requests;
 write({...data,...(requests?{requests}:{}),run,career:s.result==='win'?advance(data.career,{type:'win',state:s}):data.career,
  profile:s.result==='win'?s.profile:data.profile});
}
export function access(zone=0){
 return routeAccess(read(SAVE_KEYS.dev),data.career.wins,zone);
}
export function lockFor(id){
 return fieldLock(read(SAVE_KEYS.dev),data.career.wins,id);
}
export function campaignOpen(id){
 try{
  if(data.run&&(!id||data.run.mapId==='EXP/'+id))return true;
  return id?campaignIds.includes(id)&&!lockFor(id):access().open;
 }catch{return false}
}
export function make(id,prep={}){
 let cafe;try{cafe=read(SAVE_KEYS.dev)}catch{}
 const owner=eligible(cafe,id,data.career.wins)?{requestOwner:cafe.meta.createdAt}:{};
 const charm=charmToday(cafe,charmDay())?{charm:cafe.fortuneCharm.id}:{};
 return expedition(id,{...loadout(data.career,today()),...prep,...charm,raid:1,operation:1,growth:1,traits:1,pace:1,campaign:1,pincer:1,pressure:1,retarget:1,collection:1,moonRank:moonClass(cafe,data.profile?.neo?.level).rank,...owner},613,data.profile);
}
export function current(id){
 if(data.run?.mapId==='EXP/'+id)return replay(data.run);
 if(data.run&&!replay(data.run).result){
  location.replace('lab.html?dev=1&stage=world&at='+id);
  return make(id);
 }
 return make(id);
}
export function sync(){
 const cafe=read(SAVE_KEYS.dev);
 update({type:'story',cafe});
 if(cafe?.meta?.devData)update({type:'sync',cafe});
}
export const settings={fast:'빠른 연출',reduce:'연출 생략',mute:'효과음 끄기'};
export const pref={coords:false,fast:false,reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,mute:false};
for(const k in pref)if(localStorage.getItem(key+'.'+k)!==null)pref[k]=localStorage.getItem(key+'.'+k)==='1';
