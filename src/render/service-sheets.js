// 접객 원화는 정면 정지·걸음과 왼쪽 정지·걸음 4칸. 반대쪽은 접시 위치도 함께 뒤집는다.
// 좌표는 발 (64,122) 기준 128px 셀에서 빈 쟁반의 윗면을 측정한 값이다.
const trays={
  solv:[[64,78],[64,75],[43,72],[37,71]],
  lune:[[64,77],[64,74],[39,68],[32,68]],
  raven:[[64,77],[64,74],[42,72],[31,70]],
  yun:[[64,81],[64,77],[34,80],[29,79]],
  museong:[[64,79],[64,75],[37,72],[31,72]],
  seohanbi:[[64,70],[64,69],[30,70],[29,69]],
  moka:[[64,77],[64,75],[35,73],[37,71]],
  cheongtokki:[[64,82],[64,81],[35,80],[35,80]],
  neo_cat_cafe:[[64,87],[64,84],[30,81],[29,80]],
};
const state={frames:4,fps:8,directional:false};
export const serviceSheets=Object.fromEntries(Object.entries(trays).map(([id,points])=>{
 const key=id+'_service';
 return [key,{
  kind:'actor',label:id+' 두 손 서빙',path:'assets/illustrated/actors/'+key+'.webp',
  frame:{w:128,h:128},dimensions:[512,128],anchor:{x:64,y:122},columns:4,
  directionRows:0,directions:['down','left','right'],stateRows:{idle:0,walk:0,serve:0},
  states:{idle:state,walk:state,serve:state},embeddedWorkProp:true,
  traySockets:{down:points[0],left:points[2],right:[128-points[2][0],points[2][1]]},
  trayFrames:{down:points,left:points,right:points.map(([x,y])=>[128-x,y])}
 }];
}));

// 뒷모습은 원래 보행 시트로, 쟁반은 몸 앞에 가려지게 둔다. 갈아입은 의상은 그대로 지킨다.
export function serviceSheet(key,outfit){
 const id=key+'_service';
 if(!serviceSheets[id])return null;
 if(key!=='neo_cat_cafe'&&outfit&&outfit!==key+(['solv','lune','raven'].includes(key)?'_garden':'_formal'))return null;
 return id;
}
export function serviceFrame(o){
 const step=o.state==='walk'&&!o.reducedMotion?Math.floor((o.walkDistance??(o.t||0)/320)*2.5)%4:0;
 const front=!o.facing||o.facing==='down';
 return {animationFrame:(front?0:2)+step%2,flipX:front?step===3:o.facing==='right'};
}
