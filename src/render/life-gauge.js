// 현재 체력과 잃은 체력의 잔상을 따로 그린다. 풀에서 다시 쓰는 적은 UID가 바뀐다.
const trails=new WeakMap();
export function gaugeValues(unit,clock,still){
 const ratio=Math.min(1,Math.max(0,unit.hp/Math.max(1,unit.maxHp)));
 let row=trails.get(unit);
 if(!row||still||row.id!==unit.uid||clock<row.at||ratio>row.life){
  row={id:unit.uid,life:ratio,from:ratio,at:clock};trails.set(unit,row);
 }
 const tail=row.life+(row.from-row.life)*Math.min(1,Math.max(0,1-(clock-row.at-75)/440))**2;
 if(ratio<row.life){row.from=tail;row.life=ratio;row.at=clock}
 return {ratio,tail};
}

export function paintGauge(c,actor,x,y,w,h,clock,hostile,still){
 const {ratio,tail}=gaugeValues(actor,clock,still);
 const dark='#10162d',gold='#f2d5a2',hot=ratio<=.25;
 const base=hot?'#e34e34':hostile?'#c3506e':'#109b8c';
 const shine=hot?'#ffc08b':hostile?'#ffafb6':'#a0feeb';
 c.save();c.translate(x,y);
 // 사선 모서리와 양쪽 금박 장식은 줌에 따라 비율을 유지한다.
 const bevel=Math.min(h*.36,w*.08);
 c.beginPath();c.moveTo(0,h);c.lineTo(0,bevel);c.lineTo(bevel,0);c.lineTo(w,0);
 c.lineTo(w,h-bevel);c.lineTo(w-bevel,h);c.closePath();
 c.strokeStyle=dark;c.lineWidth=3;c.stroke();c.fillStyle=dark;c.fill();
 c.strokeStyle=gold;c.lineWidth=1;c.stroke();
 const width=w-4,inside=h-3;
 if(tail>ratio){
  c.fillStyle='#ffdf9c';c.fillRect(2,1.5,width*tail,inside);
 }
 c.fillStyle=base;c.fillRect(2,1.5,width*ratio,inside);
 c.fillStyle=shine;c.fillRect(2,1.5,width*ratio,inside*.36);
 c.fillStyle='#0c102533';c.fillRect(2,1.5+inside*.75,width*ratio,inside*.25);
 for(const end of [0,w]){
  c.save();c.translate(end,h/2);c.rotate(Math.PI/4);
  const r=h*.26;
  c.fillStyle=gold;c.fillRect(-r,-r,2*r,2*r);
  c.strokeStyle='#795031';c.strokeRect(-r,-r,2*r,2*r);
  c.fillStyle='#fff8dc';c.fillRect(-r,-r,2*r,r);
  c.restore();
 }
 c.restore();
}
