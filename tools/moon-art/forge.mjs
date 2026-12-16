// NODE_PATH에 @napi-rs/canvas와 sharp가 있는 환경에서 node tools/moon-art/forge.mjs [캐릭터 키 ...]
import {mkdir,writeFile} from 'node:fs/promises';
import {createCanvas,sharp,start,pose,group} from './ink.mjs';
import {bearings,clips,stride,moonIndex,cellSize} from '../../src/render/moon-layout.js';
import {ENEMIES} from '../../src/data/hunt-kit.js';
import {animal} from './animal.mjs';
import {shadeBeast} from './shades.mjs';
const animalIds=new Set(['neo_cat','blue_rabbit','rabbit_scout','rabbit_brute','boss_brute','boss_hanbi']);
const all=['neo_cat',...Object.keys(ENEMIES)];
const args=process.argv.slice(2),dir='art/moon-motion';
await mkdir(dir+'/small',{recursive:true});
async function build(id){
 if(!all.includes(id))throw Error(id);
 const size=cellSize(id),rows=stride(id)/3,w=size*12,h=rows*size;
 const sheet=createCanvas(w,h),page=sheet.getContext('2d');
 const tile=createCanvas(size*2,size*2),c=tile.getContext('2d');
 start(c);
 for(const dir of bearings)for(const [clip,[offset,n]] of Object.entries(clips)){
  if(offset>=stride(id))continue;
  for(let i=0;i<n;i++){
   c.resetTransform();c.clearRect(0,0,tile.width,tile.height);
   c.scale(size/100,size/100);
   const m=pose(id,dir,clip,i,n);
   group(100,166,0,()=>animalIds.has(id)?animal(m):shadeBeast(m),m.flip,1);
   const index=moonIndex(id,dir,clip,(i+.5)/n);
   page.drawImage(tile,index%12*size,Math.floor(index/12)*size,size,size);
  }
 }
 const rgba=page.getImageData(0,0,w,h).data;
 const atlas=sharp(Buffer.from(rgba.buffer),{raw:{width:w,height:h,channels:4}});
 const encode=img=>img.webp({quality:94,alphaQuality:100,effort:3,smartSubsample:true});
 const small=cellSize(id,true);
 await encode(atlas.clone()).toFile(dir+'/'+id+'.webp');
 await encode(atlas.resize(12*small,rows*small)).toFile(dir+'/small/'+id+'.webp');
 console.log(id,w,h);
}
for(const id of args.length?args:all)await build(id);
