// 원화의 테이블 경계와 아이콘 사이 여백을 기준으로 자른다. 저장소 루트에서 실행한다.
const sharp=require('sharp');
const leaves=["moon_lotus","dream_honey","star_leaf","gold_bark","white_lotus","heukwol_grain"];
async function exportKitchen(){
 for(const [id,top] of [['brew',0],['oven',712]]){
  await sharp('art/pantry/counters.png').extract({left:0,top,width:1103,height:710})
   .webp({quality:87}).toFile('art/operations/'+id+'-counter.webp');
 }
 for(const [i,id] of leaves.entries()){
  const pixels=await sharp('art/pantry/leaves.png').extract({left:i%3*512,top:Math.floor(i/3)*512,width:512,height:512})
   .raw().toBuffer();
  // 시트 외곽의 반투명 흰 바탕만 투명 처리하고 백련 꽃잎 안쪽은 보존한다.
  const queue=[0],seen=new Set();
  while(queue.length){
   const n=queue.pop(),k=n*4;
   if(seen.has(n)||Math.min(pixels[k],pixels[k+1],pixels[k+2])<228)continue;
   seen.add(n);pixels[k+3]=0;
   if(n%512)queue.push(n-1);
   if(n%512<511)queue.push(n+1);
   if(n>=512)queue.push(n-512);
   if(n<512*511)queue.push(n+512);
  }
  await sharp(pixels,{raw:{width:512,height:512,channels:4}}).resize(64,64)
   .webp({quality:49,alphaQuality:22,effort:6}).toFile('assets/illustrated/pantry/'+id+'.webp');
 }
}
exportKitchen().catch(e=>{console.error(e);process.exitCode=1});
