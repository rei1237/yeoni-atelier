// 저장소 루트에서 node tools/pantry.cjs (sharp). 원화의 열 간격은 줄마다 다르다.
const sharp=require('sharp'),fs=require('node:fs');
const dir='assets/illustrated/pantry';
const sheets=[
 ['tea-and-treats',[416,814],[[409,837],[413,837],[413,832]],'first_leaf dawn_flower teatime cloud_bread sunset_candy crescent_rice berry_layers star_cream pumpkin_pie'],
 ['tea',[404,793],[[434,830],[430,825],[450,846]],'lotus_moon honey_peach star_black_tea gold_cinnamon white_lotus_healing black_moon_brown_rice starlight_tea moon_milk_tea night_dew_latte'],
 ['coffee',[408,830],[[415,849],[434,799],[409,825]],'americano fortune_latte oink_cream_latte luna_crescent_latte yeoni_moon_latte moon_pudding flower_cookie stardust_castella lucky_sand'],
 ['kitchen',[426,826],[[420,815],[406,820],[414,831]],'luna_berry_mille yeoni_rose_mille lotus_berry_tart luna_pumpkin_quiche yeoni_garden_quiche golden_pumpkin_soup moon_rice_bowl']
];
async function split([sheet,rows,columns,ids]){
 const png=sharp('art/pantry/'+sheet+'.png');
 const {width,height}=await png.metadata();
 const ys=[0,...rows,height];
 for(const [i,id] of ids.split(' ').entries()){
  const row=Math.floor(i/3),col=i%3,xs=[0,...columns[row],width];
  const left=xs[col],top=ys[row];
  const crop=png.clone().extract({left,top,width:xs[col+1]-left,height:ys[row+1]-top});
  // 투명한 여백을 뺀 긴 변을 통일하고 원본 비율, 반투명 테두리를 보존한다.
  const {data,info}=await crop.raw().toBuffer({resolveWithObject:true});
  let l=info.width,t=info.height,r=0,b=0;
  for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){
   if(data[(y*info.width+x)*4+3]<36)continue;
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
  }
  if(l<1||t<1||r>=info.width-1||b>=info.height-1)console.warn('inspect',id,l,t,info.width-r-1,info.height-b-1);
  l=Math.max(l-2,0);t=Math.max(t-2,0);
  const clear={r:0,g:0,b:0,alpha:0};
  await png.clone().extract({left:left+l,top:top+t,width:Math.min(r+3,info.width)-l,height:Math.min(b+3,info.height)-t})
   .resize(118,118,{fit:'contain',background:clear}).extend({top:5,bottom:5,left:5,right:5,background:clear})
   .webp({quality:58,alphaQuality:48,effort:6}).toFile(dir+'/'+id+'.webp');
 }
}
fs.mkdirSync(dir,{recursive:true});
Promise.all(sheets.map(split)).catch(e=>{console.error(e);process.exitCode=1});
