// 같은 눈금과 색을 전장의 작은 문장과 초상 아래 긴 체력계에서 공유한다.
const clamp=n=>Math.min(1,Math.max(0,n));
const ratio=(hp,max)=>clamp(hp/Math.max(max,1));
const percent=(n,max)=>+(ratio(n,max)*100).toFixed(3)+'%';
export const condition=(hp,max)=>hp<=0?'fallen':hp*4<=max?'danger':'healthy';
export function vitality(u,cls='life',hp=u.hp,afterCost=u.hp){
 const max=u.maxHp,actual=percent(hp,max),now=percent(u.hp,max);
 const cost=percent(Math.max(hp,Math.min(u.hp,afterCost)),max);
 const step=percent(max>50?10:5,max);
 return '<span class="vita '+cls+(u.enemy?' adverse':'')+'" data-health="'+condition(hp,max)+'" role="meter" aria-label="'+u.name+' '+(hp===u.hp?'현재':'예상')+' HP" aria-valuemin="0" aria-valuemax="'+max+'" aria-valuenow="'+hp+'" style="--before:'+now+';--paid:'+cost+';--notch:'+step+'">'+
  '<i style="width:'+actual+'"></i></span>';
}
export function setVitality(gauge,hp,max){
 gauge.parentElement.dataset.health=condition(hp,max);
 gauge.parentElement.setAttribute('aria-valuenow',hp);
 gauge.style.width=percent(hp,max);
}
function path(c,x,w,h){
 c.beginPath();c.moveTo(x-h,0);c.lineTo(x,-h);c.lineTo(x+w,-h);c.lineTo(x+w+h,0);
 c.lineTo(x+w,h);c.lineTo(x,h);c.closePath();
}
function enamel(c,stops){
 const color=c.createLinearGradient(0,-6,0,6);
 stops.forEach((v,i)=>color.addColorStop(i/(stops.length-1),v));
 return color;
}
export function drawVitality(c,u,x,y,size,future){
 const k=ratio(u.hp,u.maxHp),next=ratio(future?.hp??u.hp,u.maxHp);
 const hurt=next<k,critical=next<=.25;
 c.save();c.translate(x,y+39);
 // 축소하면 장식을 생략해 바와 바 사이에 한 칸의 경계를 남긴다.
 path(c,-36,72,7);
 c.fillStyle='#101630';c.fill();
 c.strokeStyle='#13182e';c.lineWidth=4;c.stroke();
 c.strokeStyle=enamel(c,['#fff0cb','#c39756','#8f6938','#ffda91']);c.lineWidth=2.3;c.stroke();
 c.save();path(c,-35,70,4.8);c.clip();
 if(hurt){c.fillStyle='#ffcd73';c.fillRect(-40,-5,80*k,10)}
 c.fillStyle=enamel(c,u.enemy?['#ffdbcb','#ff7a86','#d73659','#8d1946']:critical?
  ['#ffecc7','#ffb649','#f17129','#b04321']:['#defff1','#71f3d7','#1ab3aa','#137685']);
 c.fillRect(-40,-5,80*next,10);
 if(next>k){c.fillStyle='#c9fa89';c.fillRect(-40+80*k,-5,80*(next-k),10)}
 if(size>=51){
  c.fillStyle='#0b182990';
  const step=Math.max(5,Math.ceil(u.maxHp/35)*5);
  for(let i=step;i<u.maxHp;i+=step)c.fillRect(-41+80*i/u.maxHp,-5,1.8,6);
 }
 c.restore();
 if(size>=40){
  const side=u.enemy?38:-38;
  path(c,side,0,8);c.fillStyle='#172439';c.fill();c.strokeStyle='#ffe4ae';c.lineWidth=2;c.stroke();
  path(c,side,0,4);c.fillStyle=u.enemy?'#ff778d':critical?'#ffb35d':'#8bffdc';c.fill();
 }
 c.restore();
}
