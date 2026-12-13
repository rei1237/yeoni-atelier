// 기존 예산 검사와 별도로 참조 종류·파일 해시·RGBA 전개 크기를 모두 남긴다.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {ASSETS} from '../../src/render/assets.js';
const read=p=>fs.readFileSync(p,'utf8');
const m=JSON.parse(read('assets/manifest.json')), registry=new Map();
for(const [g,rows] of Object.entries(ASSETS))for(const [k,d] of Object.entries(rows)){
 const id=g+'/'+k;
 registry.set(d.path,{id,kind:m.ready.includes(id)?'ready':m.expedition.includes(id)?'expedition':'conditional'});
}
const files=path=>fs.readdirSync(path,{recursive:true}).map(n=>path+'/'+n.replaceAll('\\','/')).filter(n=>fs.statSync(n).isFile());
const source=[...files('src'),...fs.readdirSync('.').filter(n=>/\.(html|css|js)$/.test(n))].map(read).join('\n');
function size(b){
 for(let p=12;p+8<=b.length;p+=8+b.readUInt32LE(p+4)+(b.readUInt32LE(p+4)&1)){
  const tag=b.toString('ascii',p,p+4),d=p+8;
  if(tag==='VP8X')return [b.readUIntLE(d+4,3)+1,b.readUIntLE(d+7,3)+1];
  if(tag==='VP8 ')return [b.readUInt16LE(d+6)&16383,b.readUInt16LE(d+8)&16383];
  if(tag==='VP8L'){const n=b.readUInt32LE(d+1);return [(n&16383)+1,((n>>>14)&16383)+1]}
 }
 return [0,0];
}
const report=files('assets').map(path=>{
 const b=fs.readFileSync(path),[w,h]=size(b),entry=registry.get(path);
 const kind=entry?.kind||(path.includes('/mobile/')?'mobile':/ultra|_hd|@2x|[-_]2x/i.test(path)?'hd':/fonts\//.test(path)?'font':'review');
 return {path,kind,id:entry?.id,static:source.includes(path.slice(7)),bytes:b.length,w,h,rgba:w*h*4,hash:createHash('sha256').update(b).digest('hex')};
});
const dir=process.env.ATELIER_QA_DIR||'tmp/premium';
fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(dir+'/assets.json',JSON.stringify(report,null,1));
console.log('파일',report.length,'같은 해시',report.length-new Set(report.map(x=>x.hash)).size);
for(const kind of new Set(report.map(x=>x.kind))){
 const a=report.filter(x=>x.kind===kind);
 console.log(kind,a.length,a.reduce((s,x)=>s+x.bytes,0),a.reduce((s,x)=>s+x.rgba,0));
}
console.log(report.filter(x=>x.kind==='review'&&!x.static).map(x=>x.path).slice(0,30));
