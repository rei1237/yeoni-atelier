import {original,prepareAlbum} from '../data/album.js';
import {RHYTHM_GRID} from '../data/rhythm-grid.js';
import {albumGrid} from '../data/album-grid.js';

function inspect(samples,rate,signal,ticks){
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL('./album-worker.js',import.meta.url),{type:'module'});
  function stop(){
   worker.terminate();
   signal.removeEventListener('abort',cancel);
  }
  function cancel(){stop();reject(signal.reason)}
  function failed(){stop();reject(Error('박자를 찾지 못했어요. 곡을 다시 준비해 주세요.'))}
  signal.addEventListener('abort',cancel,{once:true});
  worker.onerror=failed;
  worker.onmessage=({data})=>{
   if(!data.analysis)return failed();
   stop();resolve(data.analysis);
  };
  worker.postMessage({samples,rate,ticks},[samples.buffer]);
 });
}

// 원곡과 입력 시계의 기준은 동일한 응답이다. 원음은 탭을 떠나면 해제한다.
export async function loadAlbum(id,signal,status){
 const song=original(id);
 if(!song)throw Error('다시 선곡해 주세요.');
 status('원곡을 불러오고 있어요.');
 const relay=new URL('../../__atelier-music/'+song.catalogId,import.meta.url);
 const options={signal,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'};
 let res;
 if(['127.0.0.1','localhost'].includes(relay.hostname)){
  res=await fetch(relay,{...options,headers:{'X-Atelier-Playback':'album'}});
  if(!res.ok&&res.status!==404)throw Error('원음이 준비되지 않았어요.');
 }
 try{
  if(!res||res.status===404)res=await fetch(song.url,options);
  if(!res.ok)throw Error('원곡 연결이 끊겼어요. 다시 시도해 주세요.');
 }catch(err){
  signal.throwIfAborted();
  // 정적 호스팅에서 원음 분석이 막힌 경우, 이미 검증한 두 곡만 원래 스트림으로 재생한다.
  if(!albumGrid[id])throw err;
  const {analysis,sha256}=albumGrid[id];
  prepareAlbum(id,analysis,sha256);
  return song.url;
 }
 const blob=await res.blob();
 signal.throwIfAborted();
 status('악기 소리와 강한 박자를 찾고 있어요.');
 const bytes=await blob.arrayBuffer();
 const hash=await crypto.subtle.digest('SHA-256',bytes);
 const digest=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
 if(digest===albumGrid[id]?.sha256){
  signal.throwIfAborted();
  prepareAlbum(id,albumGrid[id].analysis,digest);
  return URL.createObjectURL(blob);
 }
 const decoded=await new OfflineAudioContext(1,1,22050).decodeAudioData(bytes);
 signal.throwIfAborted();
 const mono=new Float32Array(decoded.length);
 for(let i=0;i<decoded.numberOfChannels;i++){
  const data=decoded.getChannelData(i);
  for(let j=0;j<data.length;j++)mono[j]+=data[j]/decoded.numberOfChannels;
 }
 status('강약에 맞춰 세 난이도의 채보를 만들고 있어요.');
 const grid=RHYTHM_GRID[song.catalogId];
 const analysis=await inspect(mono,decoded.sampleRate,signal,grid?.sha256===digest?grid.ticks:null);
 signal.throwIfAborted();
 prepareAlbum(id,analysis,digest);
 return URL.createObjectURL(blob);
}
