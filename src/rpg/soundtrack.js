import {MUSIC_CATALOG} from '../data/music-catalog.js';

// 제작일(KST)과 이용 근거는 docs/rpg/SOUNDTRACK.md에 기록한다.
export const playlist=Object.freeze({
 title:'yeoni-08',cafe:'destinycafe-05',shift:'destinycafe-06',farm:'yeoni-02',
 journey:'yeoni-09',boss:'yeoni-04',camp:'destinycafe-05'
});
const tracks=new Map(MUSIC_CATALOG.map(t=>[t.id,t]));
export const trackFor=id=>tracks.get(playlist[id]);
export const samples=Object.freeze({tap:'click_002',ally:'select_002',cancel:'back_004',confirm:'confirmation_001'});

// 공개 스트림은 Web Audio의 CORS 허용을 전제로 하지 않는다. 공연·수동 선곡에는 즉시 양보한다.
export function createPlayer(onAir,make=()=>new Audio()){
 let current,failed,fade,limit,retire,live=false,level=0;
 function announce(value){
  if(live===value)return;
  live=value;onAir(value);
 }
 function dispose(audio){
  audio.pause();audio.removeAttribute('src');audio.load();
 }
 function stop(soft=false){
  clearInterval(fade);clearTimeout(limit);
  retire?.();
  const old=current;current=null;
  if(old){
   const {audio}=old;
   audio.onplaying=audio.onwaiting=audio.onerror=null;
   if(soft&&live&&audio.volume){
    const volume=audio.volume,start=performance.now();
    const timer=setInterval(()=>{
     const f=Math.min(1,(performance.now()-start)/380);
     audio.volume=volume*(1-f);
     if(f>=1)retire();
    },25);
    retire=()=>{clearInterval(timer);dispose(audio);retire=null};
   }else dispose(audio);
  }
  announce(false);
 }
 function sync(scene,volume){
  const track=trackFor(scene);
  level=volume*.31;
  if(!level||!track){failed=null;if(current||!level)stop();return}
  if(current?.track===track){if(live)current.audio.volume=level;return}
  if(current)stop();
  if(failed===track)return;
  failed=null;
  const audio=make();
  current={track,audio};
  const stale=()=>current?.audio!==audio;
  const abort=()=>{if(!stale()){failed=track;stop()}};
  const buffer=()=>{
   if(stale())return;
   clearInterval(fade);clearTimeout(limit);audio.volume=0;announce(false);
   limit=setTimeout(abort,12000);
  };
  audio.onerror=abort;audio.onwaiting=buffer;
  audio.onplaying=()=>{
   if(stale()||live)return;
   clearTimeout(limit);announce(true);
   const start=performance.now();
   fade=setInterval(()=>{
    const f=Math.min(1,(performance.now()-start)/550);
    audio.volume=level*f;
    if(f>=1)clearInterval(fade);
   },32);
  };
  audio.loop=true;audio.src=track.url;buffer();
  try{audio.play().catch(abort)}catch{abort()}
 }
 return {sync,stop,status:()=>({live,title:current?.track.name??null,failed:failed?.name??null,time:current?.audio.currentTime||0})};
}

export async function loadSamples(context){
 const buffers=new Map();
 await Promise.all(Object.entries(samples).map(async ([kind,file])=>{
  try{
   const res=await fetch(new URL('../../assets/audio/interface/'+file+'.ogg',import.meta.url));
   if(res.ok)buffers.set(kind,await context.decodeAudioData(await res.arrayBuffer()));
  }catch{/* 구형 기기나 로딩 실패 시 같은 명령의 합성음을 쓴다. */}
 }));
 return buffers;
}
