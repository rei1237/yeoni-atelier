import {routeAccess,fieldLock,awaitingStory} from './access.js';
import {moonClass} from '../game/route-gifts.js';
import {mobileLevel} from './crew.js';
import {charmDay,charmToday} from '../game/fortune-charm.js';
import {eligible} from './requests.js';
import {dispatch,registerLab} from '../game/engine.js';
import {SAVE_KEYS} from '../core/save.js';
import {expedition,record,replay,step} from './battle.js';
import {newCareer,progress,loadout} from './career.js';
import {battleDeck} from './oath-deck.js';
import {bondKey,ranks} from './bonds.js';
import {ids,campaignIds} from './fields.js';
export const key='yeoni-atelier.dev-expedition.v4';
export const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});
const read=k=>JSON.parse(localStorage.getItem(k));
// 카페 기록을 열 수 없어도 기존 원정까지 닫거나 카페를 새로 쓰지 않는다.
export function readCafe(){
 try{return read(SAVE_KEYS.dev)}catch{return null}
}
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
let raw,lastRecord,lastBattle;
export let data,unavailable=false;
export function savedRun(){
 if(!data.run)return null;
 if(lastRecord!==data.run){
  lastBattle=replay(data.run);
  lastRecord=data.run;
 }
 return lastBattle;
}
try{
 raw=localStorage.getItem(key);
 data=raw===null?migrate():JSON.parse(raw);
 if(!data.career.gear||!data.career.wins||data.run&&!campaignIds.includes(data.run.mapId.slice(4)))throw Error();
 // 타이틀에서 동료·보상 기록을 갱신하기 전에 전투 명령도 복원 가능한지 확인한다.
 savedRun();
}catch{unavailable=true}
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
 if(s.prep?.practice===1)return;
 const run=record(s),victory=s.result==='win'&&s.prep.requestOwner;
 const requests=victory?{...data.requests,[s.field]:run}:data.requests;
 write({...data,...(requests?{requests}:{}),run,career:s.result==='win'?advance(data.career,{type:'win',state:s}):data.career,
  profile:s.result==='win'?s.profile:data.profile});
}
export function access(zone=0){
 return routeAccess(readCafe(),data.career.wins,zone);
}
export function lockFor(id){
 return fieldLock(readCafe(),data.career.wins,id);
}
export function campaignOpen(id){
 try{
  if(data.run&&(!id||data.run.mapId==='EXP/'+id))return !awaitingStory(readCafe());
  return id?campaignIds.includes(id)&&!lockFor(id):access().open;
 }catch{return false}
}
export function make(id,prep={}){
 const cafe=readCafe();
 const owner=eligible(cafe,id,data.career.wins)?{requestOwner:cafe.meta.createdAt}:{};
 const charm=charmToday(cafe,charmDay())?{charm:cafe.fortuneCharm.id}:{};
 return expedition(id,{...loadout(data.career,today()),...prep,...charm,oath:2,court:1,deck:battleDeck(data.career),
  raid:1,operation:1,growth:1,traits:1,pace:1,campaign:1,pincer:1,pressure:1,retarget:1,pursuit:1,counter:1,collection:1,secret:1,relay:1,passage:1,leafStep:1,finalStep:1,holdLine:1,pairedSeal:1,closeGuard:1,oathBridge:1,eclipseGuard:1,
  moonRank:moonClass(cafe,mobileLevel(data.profile)).rank,...owner},613,data.profile);
}
export function current(id){
 if(data.run?.mapId==='EXP/'+id)return savedRun();
 if(data.run&&!savedRun().result){
  location.replace('lab.html?dev=1&stage=world&at='+id);
  return make(id);
 }
 return make(id);
}
export function sync(){
 const cafe=readCafe();
 update({type:'story',cafe});
 if(cafe?.meta?.devData)update({type:'sync',cafe});
}
export const settings={fast:'빠른 연출',reduce:'연출 생략',mute:'효과음 끄기'};
export const pref={coords:false,fast:false,reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,mute:false};
if(!unavailable)for(const k in pref)if(localStorage.getItem(key+'.'+k)!==null)pref[k]=localStorage.getItem(key+'.'+k)==='1';
