import {MUSIC_CATALOG} from '../data/music-catalog.js';

// 공개 스트림 중 확인한 연주곡만. 앨범 순서나 저장된 선곡으로 목록을 확장하지 않는다.
const cafe=['destinycafe-03','destinycafe-05','destinycafe-02'];
const sets={
 title:['destinycafe-02'],cafe,shift:cafe,farm:['dest1nova-34'],journey:['dest1nova-35'],
 pursuit:['dest1nova-38'],deep:['dest1nova-39'],pursuitBoss:['dest1nova-37'],
 siege:['dest1nova-36'],boss:['dest1nova-37'],eclipse:['dest1nova-38'],return:['dest1nova-34']
};
const catalog=new Map(MUSIC_CATALOG.map(t=>[t.id,t]));
for(const ids of Object.values(sets))Object.freeze(ids);
export function program(id){return Object.hasOwn(sets,id)?sets[id]:null}

// 외부 음원은 미디어 요소로 재생한다. 직접 선곡·공연과 동시에 재생하지 않는다.
export function streamMusic(ids,volume){
 const media=new Audio();
 const state={id:'',name:'',failed:false,setVolume,stop};
 let index=0,closed=false,timeout,fade,gain=0,target=volume;
 function setVolume(value){
  target=value;
  media.muted=value===0;
  media.volume=target*gain;
 }
 function stop(){
  if(closed)return;
  closed=true;
  clearTimeout(timeout);clearInterval(fade);
  media.onplaying=media.onwaiting=media.onerror=media.onended=null;
  media.pause();media.removeAttribute('src');media.load();
 }
 function failed(){
  if(closed)return;
  stop();state.id='';state.name='';state.failed=true;
 }
 function watch(){
  clearTimeout(timeout);
  timeout=setTimeout(failed,5500);
 }
 function next(){
  const track=catalog.get(ids[index]);
  if(!track)return failed();
  state.id='';state.name='';
  clearInterval(fade);gain=0;setVolume(target);
  media.src=track.url;media.loop=ids.length===1;
  watch();
  media.play().catch(failed);
 }
 media.onerror=failed;
 media.onwaiting=watch;
 media.onplaying=()=>{
  if(closed)return;
  clearTimeout(timeout);
  const track=catalog.get(ids[index]);
  state.id=track.id;state.name=track.name;
  clearInterval(fade);
  const peak=track.artist==='destinycafe'?.44:.36;
  fade=setInterval(()=>{
   gain=Math.min(peak,gain+peak/10);setVolume(target);
   if(gain>=peak)clearInterval(fade);
  },35);
 };
 media.onended=()=>{index=(index+1)%ids.length;next()};
 next();
 return state;
}
