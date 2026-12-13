// 사용자가 제공한 연이 프로필로 새로 그린 2×2 투명 원화의 눈높이를 맞춘다.
// node tools/qa/pack-yeoni.mjs 원화.png 옆모습.png (SHARP_PATH 또는 로컬 sharp 설치)
import {createRequire} from 'node:module';
const sharp=createRequire(import.meta.url)(process.env.SHARP_PATH||'sharp');
const source=process.argv[2],image=sharp(source);
const {width,height,hasAlpha}=await image.metadata();
if(width!==1254||height!==1254||!hasAlpha)throw Error('1254px 정사각 투명 원화가 필요합니다.');
const cells=[];
for(const [i,[left,top]] of [[50,6],[651,6],[50,633],[651,633]].entries()){
 if(i===2){
  // 정면에서 눈만 움직인 초기 컷 대신 고개를 돌린 전용 그림을 사용한다.
  const side=await sharp(process.argv[3]).trim({threshold:12}).resize({height:495}).png().toBuffer({resolveWithObject:true});
  cells.push({input:side.data,left:i*480+Math.round((480-side.info.width)/2),top:74});
  continue;
 }
 const raw=await image.clone().extract({left,top,width:540,height:600}).raw().toBuffer();
 // 외곽의 거의 투명한 노이즈가 어두운 밤에 비치지 않도록 정리한다.
 for(let n=3;n<raw.length;n+=4)if(raw[n]<18)raw[n]=0;
 const input=await sharp(raw,{raw:{width:540,height:600,channels:4}}).resize(450,500).png().toBuffer();
 cells.push({input,left:i*480+15,top:64});
}
await sharp({create:{width:1920,height:576,channels:4,background:'#0000'}}).composite(cells)
 .webp({quality:91,alphaQuality:96,effort:6}).toFile('assets/illustrated/expedition/yeoni_letter.webp');
