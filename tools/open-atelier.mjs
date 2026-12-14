// Windows 바탕화면용. 같은 원본을 제공하는 서버일 때만 재사용한다.
import {spawn,execFile} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {setTimeout as wait} from 'node:timers/promises';
import {promisify} from 'node:util';

const root=fileURLToPath(new URL('../',import.meta.url));
const port=5281;
const base='http://127.0.0.1:'+port+'/';
const url=base+'lab.html?dev=1&stage=title';
const files=await Promise.all(['lab.html','src/rpg/journey.js'].map(async name=>[name,await readFile(new URL('../'+name,import.meta.url))]));
async function ready(){
 try{
  for(const [name,local] of files){
   const res=await fetch(base+name,{redirect:'manual',signal:AbortSignal.timeout(2000)});
   if(!res.ok||!local.equals(Buffer.from(await res.arrayBuffer())))throw Error('5281 포트에 다른 프로그램이 열려 있습니다. 기존 프로그램을 확인해 주세요.');
  }
  return true;
 }catch(e){
  if(e.cause?.code==='ECONNREFUSED'||e.name==='TimeoutError')return false;
  throw e;
 }
}
async function start(){
 if(!await ready()){
  const server=spawn(process.execPath,['tools/serve.mjs'],{cwd:root,env:{...process.env,PORT:String(port)},detached:true,windowsHide:true,stdio:'ignore'});
  let fault;
  server.once('error',e=>{fault=e});
  server.unref();
  const until=Date.now()+15000;
  while(!await ready()){
   if(fault)throw fault;
   if(Date.now()>until)throw Error('서버 준비 시간이 길어지고 있습니다. 잠시 뒤 다시 실행해 주세요.');
   await wait(180);
  }
 }
 if(!process.argv.includes('--check')){
  await promisify(execFile)('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true});
 }
 console.log(url);
}
start().catch(e=>{
 console.error('연이의 아틀리에를 열지 못했어요.',e.message,url);
 process.exitCode=1;
 if(process.stdin.isTTY){console.error('Enter를 누르면 닫힙니다.');process.stdin.once('data',()=>process.stdin.pause())}
});
