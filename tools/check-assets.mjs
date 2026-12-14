import {samples} from '../src/audio/soundtrack.js';
import {createHash} from 'node:crypto';
// 외부 의존성 없이 WebP 컨테이너·크기·알파·문서·모바일 전송량을 검사한다.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFile, readdir, stat } from 'node:fs/promises';
import { ASSETS, ART } from '../src/render/assets.js';
const root = new URL('../',import.meta.url);
const manifest = JSON.parse(await readFile(new URL('assets/manifest.json',root),'utf8'));
const document = await readFile(new URL('docs/ASSETS.md',root),'utf8');
const prompts = JSON.parse(await readFile(new URL('docs/art-prompts.json',root),'utf8'));
const errors=[],paths=new Set(); let count=0,totalBytes=0;
if(new Set(manifest.ready).size!==manifest.ready.length)errors.push('manifest 중복 키');
for(const id of manifest.ready) {
 try {
  const [group,key]=id.split('/'),def=ASSETS[group]?.[key];
  if(!def)throw Error('레지스트리 정의 없음');
  const b=await readFile(new URL(def.path,root)); if(!paths.has(def.path)){totalBytes+=b.length;paths.add(def.path);}
  if(b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WEBP'||b.readUInt32LE(4)+8!==b.length)throw Error('WebP 컨테이너 오류');
  let w,h,alpha=false,encoded=false;
  for(let p=12;p+8<=b.length;) {
   const kind=b.toString('ascii',p,p+4),len=b.readUInt32LE(p+4),d=p+8;
   if(d+len>b.length)throw Error('손상된 청크');
   if(kind==='VP8X'){alpha=!!(b[d]&16);w=b.readUIntLE(d+4,3)+1;h=b.readUIntLE(d+7,3)+1;}
   if(kind==='VP8 '){encoded=true;w??=b.readUInt16LE(d+6)&16383;h??=b.readUInt16LE(d+8)&16383;}
   if(kind==='VP8L'){encoded=true;const bits=b.readUInt32LE(d+1);w??=(bits&16383)+1;h??=((bits>>>14)&16383)+1;alpha||=!!((bits>>>28)&1);}
   p=d+len+(len%2);
  }
  if(!encoded)throw Error('이미지 청크 없음');
  const expected=def.dimensions || (def.kind==='portrait'?[4*def.px,def.px*def.expressions.length]:def.kind==='actor'?[def.frame.w*def.columns,def.frame.h*def.directionRows*def.directions.length]:def.kind==='object'?[128*def.size.w,128*def.size.h]:def.kind==='tile'?[ART.TILE,ART.TILE]:[def.px,def.px]);
  if(w!==expected[0]||h!==expected[1])throw Error('크기 '+w+'×'+h+', 필요 '+expected.join('×'));
  if(def.kind!=='tile'&&!def.opaque&&!alpha)throw Error('알파 채널 없음');
  if(!document.split('\n').some(line=>line.startsWith('| '+id+' |')&&line.includes('| '+w+'×'+h+' | 완료 |')))throw Error('ASSETS.md 크기·상태 불일치');
  if(!prompts.some(p=>p.id===id&&(p.prompt||p.aliasOf)))throw Error('생성 기록 없음');
  if(b.length>1_500_000)throw Error('단일 에셋 1.5MB 전송 예산 초과');
  count++;
 }catch(e){errors.push(id+': '+e.message);}
}
const font=await readFile(new URL('assets/fonts/YeoniUI-Subset.woff2',root));totalBytes+=font.length;
if(font.length>1_500_000)errors.push('글꼴 1.5MB 초과');
// 방어전 진입 뒤에만 읽는 별도 아틀라스와 숲 원경도 전송 예산에 포함한다.
const tacticsAssets=[
 ['rabbit1.webp',456,76,'b170df27c08d414ae25861305ada07d7e8029a1a29a78285aa6b739439a515a9'],
 ['rabbit2.webp',456,76,'e9d93b07612dac98f641586f059eba7f84e0b29e50778a1189a5b977d4f398b1'],
 ['rabbit3.webp',456,76,'31088e23d04e10937a1ea63bff4f70d637f1e94ffd05fb70c113c518edffcc3a'],
 ['boss-01.webp',624,104,'139135c82a31b0c7ebbd82c9b53c090fb6255167080012051376f3097cf88062'],
 ['atelier-moonlit-field.svg',840,620,'0708e89b57aec87af4e54d7c59abfa7a01c7ce64eacab428bc8e8fea48f9d312'],
];
for(const [file,w,h,hash] of tacticsAssets){
 const path='assets/illustrated/tactics/'+file;
 try{
   const bytes=await readFile(new URL(path,root));totalBytes+=bytes.length;paths.add(path);
   const source=file.endsWith('.svg')?bytes.toString('utf8').replaceAll('\r\n','\n'):bytes;
   if(createHash('sha256').update(source).digest('hex')!==hash)throw Error('검수 원본 해시 불일치');
   if(file.endsWith('.webp')){
     if(bytes.toString('ascii',12,16)!=='VP8X'||bytes.readUIntLE(24,3)+1!==w||bytes.readUIntLE(27,3)+1!==h)throw Error('시트 크기 불일치');
   }else if(!bytes.toString('utf8').includes('viewBox="0 0 '+w+' '+h+'"'))throw Error('원경 크기 불일치');
 }catch(err){errors.push(path+': '+err.message);}
}
if(totalBytes>=20_000_000)errors.push('런타임 에셋 20MB 전송 예산 초과');
// Git 배포 대상에는 미등록 파일도 포함한다. 추적 제외한 로컬 원본은 별도 합계로 보인다.
// Git 정보가 없으면 배포 디렉터리의 모든 파일을 검사한다.
let shipping=null;
try{shipping=new Set(execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z','--','assets/'],{cwd:fileURLToPath(root),encoding:'utf8'}).split('\0').filter(Boolean));}catch{}
for(const path of paths)if(shipping&&!shipping.has(path))errors.push(path+': 런타임 파일이 배포 대상에서 제외됨');
// 일반 런타임에는 올라가지 않는 원정 전용 시트. 기존 20MB 및 전체 52MB 상한은 유지한다.
let labBytes=0;
for(const id of manifest.expedition||[]){
 const [g,k]=id.split('/'),def=ASSETS[g]?.[k];
 if(!def||g!=='expedition'||manifest.ready.includes(id))throw Error('원정 등록 오류 '+id);
 const b=await readFile(new URL(def.path,root));labBytes+=b.length;
 const plate=['window','duel','victory','campfire','salon'].includes(k);
 const [w,h]=plate?(k==='salon'?[1248,702]:[828,462]):id==='expedition/yeoni_letter'?[1920,576]:[640,800];
 const invalid=plate?b.toString('ascii',8,16)!=='WEBPVP8 '||b.readUInt16LE(26)!==w||b.readUInt16LE(28)!==h:
    b.toString('ascii',8,16)!=='WEBPVP8X'||!(b[20]&16)||b.readUIntLE(24,3)!==w-1||b.readUIntLE(27,3)!==h-1;
 if(invalid||def.dimensions[0]!==w||def.dimensions[1]!==h||
    !document.includes('| '+id+' | '+w+'×'+h+' | 완료 |')||!prompts.some(p=>p.id===id&&p.sourceFile)||
    (shipping&&!shipping.has(def.path)))errors.push('원정 시트 확인 필요 '+id);
}
console.log('개발 원정 전용 '+manifest.expedition.length+'개 · '+labBytes+'바이트');
const trim='assets/ui/porcelain.svg';
if(!manifest.expeditionUi?.includes(trim)||!(await readFile(new URL(trim,root),'utf8')).includes('viewBox="0 0 44 44"'))throw Error('원정 버튼 테두리 누락');
const sounds=manifest.expeditionAudio||[],audioDir='assets/audio/interface/';
if([...sounds].sort().join()!==Object.values(samples).sort().join()||new Set(sounds).size!==sounds.length)errors.push('효과음 등록 오류');
for(const file of [...sounds.map(s=>s+'.ogg'),'License.txt']){
 const path=audioDir+file,bytes=await readFile(new URL(path,root));
 if((shipping&&!shipping.has(path))||(file.endsWith('.ogg')?bytes.toString('ascii',0,4)!=='OggS':!bytes.toString().includes('CC0')))errors.push('효과음 파일 확인 필요 '+file);
}
let localBytes=0,localFiles=0;
let folderBytes=0,folderFiles=0;
async function checkFolder(relative) {
 for(const entry of await readdir(new URL(relative,root),{withFileTypes:true})) {
  const path=relative+entry.name;
  if(entry.isDirectory())await checkFolder(path+'/');
  else if(entry.isFile()) {
   const {size}=await stat(new URL(path,root));localBytes+=size;localFiles++;if(shipping&&!shipping.has(path))continue;folderBytes+=size;folderFiles++;
   if(size>1_500_000)errors.push(path+': 단일 파일 1.5MB 예산 초과');
  } else errors.push(path+': 일반 파일이 아니므로 예산 확인 필요');
 }
}
await checkFolder('assets/');
// 원본과 모바일 경량본을 함께 배포하므로 전체 예산에 경량본을 더한다.
if(folderBytes>=52_000_000)errors.push('assets/ 전체 52MB 예산 초과: '+folderBytes+'바이트');
console.log('등록 에셋 '+count+'/'+manifest.ready.length+' · 런타임 '+totalBytes+'바이트 ('+(totalBytes/1e6).toFixed(2)+'MB)');
console.log('로컬 보존 포함 '+localFiles+'파일 · '+localBytes+'바이트');
console.log('배포 assets/ 전체 '+folderFiles+'파일 · '+folderBytes+'바이트 ('+(folderBytes/1e6).toFixed(2)+'MB)');
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}
