// 직군이 같아도 초상과 명령 결과를 이어 주는 문양과 색은 각자의 것이다.
// 11칸 문장. 1은 금사, 2는 고유색, 3은 흰빛이다.
const motifs={
 yeoni:['#ff91b3','#812040','#260d27',[
  '.....3.....','....323....','.1..222..1.','.23.222.32.','.222232222.',
  '31222322213','.223232322.','..1223221..','11..111..11','.111111111.','.....1.....']],
 neo:['#8cdeff','#1d4386','#0c122f',[
  '....333....','..331......','.331....3..','.31....232.','233.....3..',
  '223........','2231.......','.2231....21','.222331121.','..2222222..','....222....']],
 luna:['#ffcc74','#9a492a','#35132e',[
  '...1...1...','..31...13..','..32...23..','..32.3.23..','...1.3.1...',
  '....323....','..1322231..','....323....','.1...3...1.','..11...11..','....111....']],
 yun:['#7bedda','#115a65','#071d35',[
  '.....3.....','...11.11...','.11..3..11.','.1..323..1.','.1.32223.1.',
  '.1332.2331.','.13.2.2.31.','..1.222.1..','...1.2.1...','....121....','.....1.....']],
 luna_sis:['#ffab79','#803f31','#311829',[
  '...3..3....','..3..3.....','...3..3....','...........','1333333311.',
  '122222221.1','122232221.1','.122222111.','..11111....','...........','111111111..']],
 moka:['#69edff','#14677d','#0e2348',[
  '......3....','.....131...','......3....','..33.....1.','.32231..1..',
  '.322.1.....','3221..3....','32223.31..3','222223..33.','.11111111..','..222222...']],
 solv:['#b8cdff','#434f9d','#0f1430',[
  '.3.......3.','.23.....32.','.222111222.','.231222132.','..2222222..',
  '.231222132.','..2321232..','...12221...','....313....','.....2.....','.....1.....']],
 bambi:['#ffb4e4','#77326f','#271139',[
  '.......113.','....113323.','...3222223.','...32..113.','...3.....3.',
  '...3.....3.','...3...223.','..13..2221.','.223...11..','2221.......','.11........']],
 lune:['#c9aeff','#59448f','#1f1237',[
  '.....3.....','....313....','.3...3...3.','..1..1..1..','3.2.222.2.3',
  '12122322121','.122232221.','.211111112.','...........','..1333331..','.....2.....']],
 museong:['#ade77b','#306246','#0a2827',[
  '.....3.....','...13231...','..2221222..','.322111223.','12221212221',
  '....212....','.11..1..11.','...1.1.1...','....111....','..11.1.11..','11..111..11']],
 raven:['#a693ff','#4a3488','#110c2b',[
  '.......1333','.....12223.','....12223..','...12232.2.','..1223.22..',
  '..12322....','.113..2....','..322......','..32.......','.1.........','1..........']],
 seohanbi:['#ff766e','#8b263a','#200b20',[
  '....3..3..3','...31.31.31','..32.32.32.','..22.22.22.','.32.32.32..',
  '.22.22.22..','12.12.12...','12.12.12...','2..2..2....','2..2..2....','...1.......']]
};
export function secretDesign(id){
 const [ink,shade,deep,rows]=motifs[id];
 return {ink,shade,deep,rows};
}
export function secretEmblem(id){
 const {ink,rows}=secretDesign(id);
 const paths=['','','',''];
 rows.forEach((row,y)=>{
  for(let x=0;x<row.length;x++){
   if(row[x]!=='.')paths[row[x]]+='M'+x+' '+y+'h1v1h-1Z';
  }
 });
 return '<svg class="secret-emblem" aria-hidden="true" viewBox="0 0 11 11" shape-rendering="crispEdges">'+
  ['#ffdb88',ink,'#fffbea'].map((color,i)=>'<path fill="'+color+'" d="'+paths[i+1]+'"/>').join('')+'</svg>';
}

const tau=Math.PI*2;
const gold='#ffe09c',white='#fffbe8';
function fan(c,count,angle,draw){
 c.save();c.rotate(angle);
 for(let i=0;i<count;i++){draw(i);c.rotate(tau/count)}
 c.restore();
}
function shape(c,fill){
 c.closePath();c.fillStyle=fill;c.fill();c.stroke();
}
function line(c,points){
 c.beginPath();c.moveTo(points[0],points[1]);
 for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
 c.stroke();
}
export function star(c,x,y,size,color=white){
 c.save();c.translate(x,y);c.scale(size,size);
 c.beginPath();c.moveTo(0,-1);
 for(let i=0;i<4;i++){c.lineTo(.16,-.16);c.lineTo(1,0);c.rotate(tau/4)}
 c.closePath();c.fillStyle=color;c.fill();c.restore();
}
function petal(c,x,y,r,ink){
 c.beginPath();c.moveTo(x,y);
 c.bezierCurveTo(x-.43*r,y-.38*r,x-.24*r,y-.71*r,x,y-r);
 c.bezierCurveTo(x+.24*r,y-.71*r,x+.43*r,y-.38*r,x,y);
 shape(c,ink+'78');
}
function blade(c,x,y,reach,ink){
 c.beginPath();c.moveTo(x-reach,y+.32*reach);
 c.quadraticCurveTo(x+.06,y-.44*reach,x+reach,y-.32*reach);
 c.quadraticCurveTo(x,y-.62*reach,x-reach,y+.32*reach);
 shape(c,ink);
}
// 시전 때 인물 뒤에 새긴 문양이 타격 때 같은 속도로 이어진다. t=1이 접촉점이다.
export function crest(c,id,t,ink){
 const pulse=Math.sin(t*Math.PI),angle=t*.42;
 c.save();
 c.lineWidth=.012;c.strokeStyle=gold;c.lineJoin='round';
 switch(id){
  case 'yeoni':
   fan(c,10,angle,i=>petal(c,0,-.21,.72,i%2?ink:'#ffdfd8'));
   fan(c,10,-angle,()=>petal(c,0,-.1,.54,ink));
   break;
  case 'neo':
   c.rotate(-.6+t*1.15);
   c.beginPath();c.arc(0,0,.89,1.48,4.79);
   c.bezierCurveTo(-.79,-.49,-.79,.5,.08,.89);shape(c,ink+'cf');
   fan(c,6,-angle*3,()=>star(c,0,-.81,.07));
   break;
  case 'luna':
   fan(c,3,angle,()=>{
    c.beginPath();c.ellipse(0,0,.88,.44+ .12*pulse,0,0,tau);c.stroke();
    star(c,.88,0,.15);star(c,-.88,0,.095,ink);
   });
   break;
  case 'yun':
   fan(c,6,angle*.4,()=>{
    line(c,[-.47,-.81,0,-.62,.47,-.81,0,-.81]);shape(c,ink+'80');
    line(c,[-.26,-.45,0,-.74,.26,-.45]);shape(c,ink+'87');
    star(c,0,-.83,.07);
   });
   break;
  case 'luna_sis':
   fan(c,16,angle*.5,()=>{
    petal(c,-.035,-.67,.2,ink);
    line(c,[0,-.52,0,-.94]);
   });
   c.strokeStyle=white;
   for(let n=0;n<3;n++){
    const x=(n-1)*.29,drift=.17*pulse;
    c.beginPath();c.moveTo(x,.31);
    c.bezierCurveTo(x+drift,.05,x-drift,-.24,x,-.52);c.stroke();
   }
   break;
  case 'moka':
   fan(c,5,-angle*2,()=>{
    c.beginPath();c.moveTo(0,-.28);
    c.quadraticCurveTo(.71,-.88,.03,-.93);
    c.bezierCurveTo(.48,-.71,-.18,-.51,0,-.28);shape(c,ink+'a8');
    star(c,.36,-.72,.095);
   });
   break;
  case 'solv':
   fan(c,8,-angle*.3,i=>{
    const h=(i%2?.73:.93)+.04*pulse;
    line(c,[-.17,-.68,0,-h,.17,-.68,0,-.27]);shape(c,ink+'98');
    line(c,[-.21,-.52,0,-.22,.21,-.52]);
   });
   break;
  case 'bambi':
   fan(c,8,-angle,i=>{
    const h=.8+.08*Math.sin(i*2+t*6);
    line(c,[0,-h,.015,-h-.125,.082,-h-.10]);
    c.beginPath();c.ellipse(-.037,-h,.05,.037,-.5,0,tau);shape(c,ink);
    star(c,.23,-.64,.07);
   });
   break;
  case 'lune':
   fan(c,7,angle,i=>{
    line(c,[-.3,-.62,-.09,-.68,0,-.94,.09,-.68,.3,-.62,0,-.44]);shape(c,ink+'69');
    star(c,0,-.79,.095,i%2?white:gold);
   });
   break;
  case 'museong':
   fan(c,7,angle*.2,i=>{
    line(c,[0,-.12,.02,-.5,-.11,-.69,-.11,-.82]);
    line(c,[.02,-.5,.21,-.67,.26,-.82]);
    petal(c,-.11,-.7,.23,ink);
    petal(c,.26,-.69,.18,i%2?ink:'#efffbe');
   });
   break;
  case 'raven':
   fan(c,9,-angle*1.5,()=>{
    line(c,[0,-.24,.31,-.58,.23,-.61,.45,-.82,.06,-.74]);shape(c,'#21143dc7');
    line(c,[0,-.24,.19,-.63,.45,-.82]);
   });
   break;
  case 'seohanbi':
   c.rotate(-.39-.15*pulse);
   for(let n=-1;n<=1;n++)blade(c,0,.28*n,n?.8:.97,n?ink:white);
   break;
 }
 c.restore();
}
