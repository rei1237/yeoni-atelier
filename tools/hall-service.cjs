const sharp=require('sharp'),fs=require('fs');
const ids=["solv","lune","raven","yun","museong","seohanbi","moka","cheongtokki","neo_cat_cafe"];
// source feet centers, top cut, bottom, tray surface centers
const pts=[
 [[202,185,187,182],[4,4,6,8],[338,338,337,338],[202,185,124,99],[200,199,189,187]],
 [[203,189,190,188],[1,1,3,4],[339,341,338,337],[203,189,114,92],[196,196,177,176]],
 [[201,188,186,178],[0,0,1,5],[344,344,343,342],[201,188,118,76],[202,198,190,185]],
 [[192,187,198,194],[0,0,1,2],[332,341,330,330],[192,187,103,84],[210,206,201,201]],
 [[193,187,182,180],[-10,-10,0,0],[327,336,328,327],[193,187,102,83],[198,190,182,182]],
 [[194,186,193,186],[0,0,4,4],[342,344,338,338],[194,186,88,79],[184,182,179,180]],
 [[184,181,193,178],[7,7,8,9],[338,339,337,338],[184,181,102,96],[205,201,189,187]],
 [[182,179,194,188],[0,0,3,5],[340,342,340,340],[182,179,103,99],[219,219,213,216]],
 [[182,180,186,184],[0,0,13,10],[329,332,327,328],[182,180,85,81],[226,221,207,207]]];
// 기존 걷기 시트의 RGB 스트림은 재인코딩하지 않는다.
function chunk(data,name){
 for(let i=12;i+8<=data.length;){
  if(data.toString('ascii',i,i+4)===name)return i;
  const n=data.readUInt32LE(i+4);i+=8+n+(n%2);
 }
 throw Error(name);
}
async function compactAlpha(file){
 const src=fs.readFileSync('art/hall-service/previous/'+file);
 const packed=await sharp(src).webp({quality:65,alphaQuality:62,effort:4}).toBuffer();
 const out=Buffer.concat([packed.subarray(0,chunk(packed,'VP8 ')),src.subarray(chunk(src,'VP8 '))]);
 out.writeUInt32LE(out.length-8,4);
 const raw=data=>sharp(data).ensureAlpha().raw().toBuffer();
 const a=await raw(src),b=await raw(out);
 let sum=0,max=0;
 for(let i=0;i<a.length;i++){
  if(i%4!==3){if(a[i]!==b[i])throw Error('RGB '+file);continue}
  const delta=Math.abs(a[i]-b[i]);sum+=delta;max=Math.max(delta,max);
 }
 console.log(file,src.length-out.length,max,(sum*4/a.length).toFixed(3));
 fs.writeFileSync('assets/illustrated/actors/'+file,out);
}
(async()=>{
for(const id of ["solv@solv_garden","lune@lune_garden","yun@yun_formal","museong@museong_formal","seohanbi","neo_cat_cafe"])for(const ext of ['.webp','_hd.webp'])await compactAlpha(id+ext);
const sockets={};
for(const [i,id] of ids.entries()){
 const [centers,top,foot,tx,ty]=pts[i],sheet=sharp('art/hall-service/source'+Math.floor(i/3)+'.png');
 const layers=[];const socketsRow=[];
 for(let f=0;f<4;f++){
  const y=top[f],h=foot[f]-y,left=f*362,s=Math.min(220/h,250/(2*Math.max(362-centers[f],centers[f])));
  const w=Math.round(362*s),height=Math.round(h*s),offset=128-Math.round(centers[f]*s);
  const input=await sheet.clone().extract({left,top:362*(i%3)+y,width:362,height:h}).resize(w,height,{fit:'fill'}).png().toBuffer();
  layers.push({input,left:f*256+offset,top:242-height});
  socketsRow.push([Math.round((offset+tx[f]*s)/2),Math.round((242-(foot[f]-ty[f])*s)/2)]);
 }
 sockets[id]=socketsRow;
 const dir='assets/illustrated/actors/'+id+'_service';
 const result=await sharp({create:{width:1024,height:256,channels:4,background:'#0000'}}).composite(layers).png().toBuffer();
 await sharp(result).webp({quality:86,alphaQuality:65,effort:4}).toFile(dir+'_hd.webp');
 await sharp(result).resize(512).webp({quality:86,alphaQuality:65,effort:4}).toFile(dir+'.webp');
}
console.log(JSON.stringify(sockets));
})();