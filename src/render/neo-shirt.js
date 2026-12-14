// 수동으로 고른 의상, 식기용 손 위치와 영냥이 변신은 기존 시트를 따른다.
let sheet;
export function shirtWalk(ctx,o){
 if(!o.shirt||o.carry||o.servicePose||o.cleaning||!['idle','walk',undefined].includes(o.state)||typeof Image==='undefined')return false;
 if(!sheet){sheet=new Image();sheet.src=new URL('../../art/operations/neo-walk.png',import.meta.url)}
 if(!sheet.naturalWidth)return false;
 const dir=({down:0,left:1,right:2,up:3})[o.facing]??0;
 const walk=o.state==='walk'&&!o.reducedMotion;
 const frame=walk?(o.animationFrame??Math.floor(o.t/145))%4:1;
 const unit=sheet.width/1254;
 const x=[174,478,780,1080][frame],top=[1,313,622,936][dir];
 const breath=o.reducedMotion||walk?0:Math.sin((o.t||0)/400)*.009;
 const size=o.size*(.91+breath);
 ctx.drawImage(sheet,(x-149)*unit,top*unit,298*unit,309*unit,o.x-size*.48,o.y-size,size*.96,size);
 return true;
}
