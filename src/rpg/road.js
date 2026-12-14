import {fieldOrder,episode} from './episodes.js';

// 기존 8개 전장의 좌표와 난수 순서는 그대로 둔다. 새 길은 전장 ID로만 재구성한다.
export const chapterOf=n=>n<=12?0:n<=24?1:n<=38?2:3;
export function district(id){
 if(!id.startsWith('road'))return id;
 const n=episode(id).number;
 return n<7?'garden':n<=12?'hill':n<18?'marsh':n<=24?'river':n<29?'mine':n<=38?'hunt':n<=45?'keep':'eclipse';
}
export function nextBattle(wins){return fieldOrder.find(id=>!wins[id])}
export const canVisit=(id,wins)=>!!wins[id]||id===nextBattle(wins);
export const routeNo=id=>String(episode(id).number).padStart(2,'0');

// 지형의 목적은 돌아갈 길, 엄폐, 고지 선점 중 무엇을 택할지 바꾸는 것.
const patterns=['과수원','갈림길','징검다리','고갯길','회랑','우물','돌담','숲길'];
const layouts=[
 [0,1,7,5,0,2,1,3,6,2,4,5],
 [2,7,7,2,6,2,4,5,4,2,1,3],
 [3,6,4,7,5,1,3,7,7,6,0,2,3,1],
 [6,7,4,1,6,5,3,7,0,4,2,6,1,5]
].flat();
export function roadTile(n,x,y,t){
 const side=n%2?1:-1,dx=x*side;
 switch(layouts[n-1]){
  case 0:if(Math.abs(x)%3===1&&y%3===0)return 'f';break;
  case 1:if(Math.abs(x)===1&&Math.abs(y)<=2)return y===0?'h':'#';break;
  case 2:if(y===0)return [-3,2].includes(dx)?'b':'~';break;
  case 3:if(Math.abs(dx-y)<=1&&Math.abs(y)<4)return dx===y?'h':'r';break;
  case 4:if(Math.abs(x)===3&&Math.abs(y)<=4)return y%3===0?'r':'#';break;
  case 5:if(x*x+y*y<5)return x||y?'w':'m';break;
  case 6:if(Math.abs(y)===2&&Math.abs(x)<=4)return dx===(y===2?-1:2)?'.':x%2?'r':'#';break;
  case 7:if(Math.abs(x+y)%4===0)return 'f';break;
 }
 return t;
}
export const groundHint=id=>patterns[layouts[episode(id).number-1]];
// 각각의 전열에서 돌격병과 측면의 최초 거리, 파수꾼의 사선을 달리한다.
const lines=[
 [[0,-1],[-2,1],[3,1],[-4,-2],[2,-3]],
 [[-1,-2],[-3,2],[2,1],[4,-2],[-2,-4]],
 [[1,-3],[-3,1],[3,2],[-4,-1],[0,-2]],
 [[0,-2],[-2,-1],[2,-1],[4,2],[-2,-3]],
 [[-2,-2],[-1,1],[3,-2],[-4,2],[2,-4]],
 [[2,-3],[-3,-1],[2,2],[-2,2],[0,-4]]
];
export function roadFormation(n,at){
 const line=lines[(layouts[n-1]+n)%lines.length];
 return line.map(([x,y])=>at(n%2?x:-x,y));
}
