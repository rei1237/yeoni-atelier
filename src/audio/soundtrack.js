export const samples=Object.freeze({tap:'click_002',ally:'select_002',cancel:'back_004',confirm:'confirmation_001'});

export async function loadSamples(context){
 const buffers=new Map();
 await Promise.all(Object.entries(samples).map(async ([kind,file])=>{
  try{
   const res=await fetch(new URL('../../assets/audio/interface/'+file+'.ogg',import.meta.url));
   if(res.ok)buffers.set(kind,await context.decodeAudioData(await res.arrayBuffer()));
  }catch{/* 구형 기기나 로딩 실패 시 같은 명령의 합성음을 쓴다. */}
 }));
 return buffers;
}
