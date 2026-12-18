import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {createReadStream} from 'node:fs';
import {join} from 'node:path';
import {MUSIC_CATALOG} from '../src/data/music-catalog.js';

// 로컬 미리보기 전용. 외부 주소, 쿠키, 인증 헤더를 요청에서 받아 전달하지 않는다.
const allowed=new Map(MUSIC_CATALOG.filter(t=>t.artist==='dest1nova'&&
 new URL(t.url).origin==='https://music.code-destiny.com').map(t=>[t.id,t.url]));
export async function albumStream(req,res,id,request=fetch,localDir=''){
 const url=allowed.get(id);
 if(!url||req.method!=='GET'||req.headers['x-atelier-playback']!=='album'||
   req.headers['sec-fetch-site']!=='same-origin'){
  res.writeHead(403).end();return;
 }
 const abort=new AbortController();
 res.on('close',()=>abort.abort());
 const headers={'Content-Type':'audio/mpeg','Cache-Control':'no-store','Cross-Origin-Resource-Policy':'same-origin'};
 try{
  // 지정한 검수 폴더에서만 읽고 파일이 없는 경우 외부 요청으로 대체하지 않는다.
  if(localDir){
   const file=createReadStream(join(localDir,id+'.mp3'));
   await new Promise((resolve,reject)=>file.once('open',resolve).once('error',reject));
   res.writeHead(200,headers);
   await pipeline(file,res);return;
  }
  const timeout=setTimeout(()=>abort.abort(),60000);
  res.once('close',()=>clearTimeout(timeout));
  const stream=await request(url,{redirect:'error',signal:abort.signal});
  if(!stream.ok||!stream.body){res.writeHead(502).end();return}
  res.writeHead(200,headers);
  await pipeline(Readable.fromWeb(stream.body),res);
 }catch{
  if(!res.headersSent)res.writeHead(502).end();
  else res.destroy();
 }
}
