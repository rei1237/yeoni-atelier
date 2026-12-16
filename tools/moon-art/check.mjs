import {createRequire} from 'node:module';
const sharp=createRequire(import.meta.url)('sharp');
import {ENEMIES} from '../../src/data/hunt-kit.js';
import {cellSize,stride,clipsFor,columns} from '../../src/render/moon-layout.js';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

let total=0,bad=0;
for(const small of [false,true])for(const id of ['neo_cat',...Object.keys(ENEMIES)]){
 const {data,info}=await sharp('art/moon-motion/'+(small?'small/':'')+id+'.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const w=cellSize(id,small),size=stride(id),edge=[],keys=[],cols=columns(id);
 assert.equal(info.width,w*cols);assert.equal(info.height,w*size*4/cols);
 for(let i=0;i<size*4;i++){
  let border=0,pixels=0;
  const hash=createHash('sha1');
  for(let y=0;y<w;y++){
   const j=(Math.floor(i/cols)*w+y)*info.width+i%cols*w;
   hash.update(data.subarray(j*4,(j+w)*4));
   for(let x=0;x<w;x++){
    if(data[4*(j+x)+3]>8){
     if(!x||x===w-1||!y||y===w-1)border++;
     pixels++;
    }
   }
  }
  if(border)edge.push(i);
  assert.ok(pixels>w*w*.023,id+' 빈 프레임 '+i);
  keys.push(hash.digest('hex'));total++;
 }
 if(edge.length){console.log(id,edge.length,edge.slice(0,16).join(','));bad+=edge.length}
 for(const [name,[start,count]] of Object.entries(clipsFor(id))){
  if(start>=size)continue;
  for(let d=0;d<4;d++){
   const from=d*size+start;
   const unique=new Set(keys.slice(from,from+count)).size;
   assert.equal(unique,count,id+' '+d+' '+name+' 동일 프레임');
  }
 }
}
console.log('총',total,'경계 접촉',bad);
assert.equal(bad,0);
