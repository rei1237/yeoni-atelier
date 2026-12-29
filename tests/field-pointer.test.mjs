import test from 'node:test';
import assert from 'node:assert/strict';
import {gestures,revealAlly,singleClick,zoomCamera} from '../src/rpg/gestures.js';
import {canStrikeHere,probe} from '../src/rpg/pointer.js';
import {fieldOrders,positionOrders} from '../src/rpg/field-orders.js';
import {stepMarker,stepCorner} from '../src/rpg/tactical-tiles.js';

test('동료 선택은 가장자리에서 잘린 축만 이동하고 확대 배율은 지킨다',()=>{
 const rect={width:1200,height:600},cam={x:1100,y:1000,size:60,zoom:.8};
 revealAlly(cam,rect,[1900,1439]);
 assert.deepEqual([cam.x,cam.y],[1100,1000]);
 revealAlly(cam,rect,[1900,1460]);
 assert.deepEqual([cam.x,cam.y],[1100,1100]);
 revealAlly(cam,rect,[100,1100]);
 assert.deepEqual(cam,{x:960,y:1100,size:60,zoom:.8});
});

const board=()=>({setPointerCapture(){}});
const mouse=(x,time=0)=>({pointerId:1,pointerType:'mouse',button:0,clientX:x,clientY:30,timeStamp:time});

test('휠 확대·축소 한계에서도 포인터가 가리킨 전장 좌표를 유지한다',()=>{
 const el=board(),rect={left:31,top:78,width:900,height:440};
 const cam={x:900,y:800,size:64,zoom:1},x=684,y=211;
 const point=()=>[cam.x+100*(x-rect.left-rect.width/2)/cam.size,cam.y+100*(y-rect.top-rect.height/2)/cam.size];
 const start=point();
 let locks=0,active=true;
 gestures(el,()=>{},(f,a,b,wheel)=>{
  assert.equal(wheel,true);
  zoomCamera(cam,rect,f,a,b);cam.size=64*cam.zoom;
  assert.ok(point().every((v,i)=>Math.abs(v-start[i])<1e-8));
 },()=>{},()=>active?1:null);
 const turn=(deltaY,ctrlKey=false)=>el.onwheel({clientX:x,clientY:y,deltaY,ctrlKey,preventDefault(){locks++}});
 turn(0);turn(30,true);active=false;turn(30);active=true;
 assert.equal(locks,0);
 turn(-1);assert.ok(cam.zoom>1&&cam.zoom<1.01);
 for(let i=0;i<20;i++)turn(-120);
 assert.equal(cam.zoom,2.3);
 for(let i=0;i<20;i++)turn(120);
 assert.equal(cam.zoom,.44);
 assert.equal(locks,41);
});

test('마우스 연타로 명령이 중복되지 않고 드래그를 놓은 자리만 다시 확인한다',()=>{
 const el=board(),taps=[],released=[];
 gestures(el,()=>{},()=>{},singleClick(x=>taps.push(x)),()=>1,null,(x,y)=>released.push([x,y]));
 function click(x,t){
  el.onpointerdown(mouse(x,t-10));el.onpointerup(mouse(x,t));
 }
 click(15,50);click(18,180);click(15,350);click(70,420);
 assert.deepEqual(taps,[15,15,70]);
 el.onpointerdown(mouse(10));el.onpointermove(mouse(47));el.onpointerup(mouse(50));
 assert.deepEqual(released,[[50,30]]);
 assert.equal(taps.length,3);
});

test('두 손가락 확대 중심이 두 포인터의 중점이고 손을 뗄 때 칸을 고르지 않는다',()=>{
 const el=board(),zooms=[];
 gestures(el,()=>{},(...args)=>zooms.push(args),()=>assert.fail('확대 뒤 선택'));
 const touch=(x,pointerId)=>({...mouse(x),pointerType:'touch',pointerId});
 el.onpointerdown(touch(24,1));el.onpointerdown(touch(44,2));el.onpointermove(touch(54,2));
 el.onpointerup(touch(54,2));el.onpointerup(touch(24,1));
 assert.deepEqual(zooms,[[1.5,39,30]]);
});

function field(){
 const unit=(id,x)=>({id,x,y:0,hp:10,maxHp:10,move:3,range:1,name:id});
 return {units:{neo:unit('neo',0),luna:unit('luna',1),guard:{...unit('guard',2),enemy:true}},
  board:{A1:'.',B1:'.',C1:'.'},objective:{},boardChanges:{},round:1};
}
test('직접 고른 자리는 일반 공격과 필살기를 따로 판정하며 다른 자리로 바꾸지 않는다',()=>{
 const s=field(),ui={id:'neo',reachableEnemies:['C1']};
 assert.ok(canStrikeHere(ui,'guard'));
 ui.preview={state:s,p:'A1',actions:[{action:'secret',target:'guard'}]};
 assert.equal(canStrikeHere(ui,'guard'),false);
 assert.match(probe(s,ui,'C1').body,/이 자리에서는 닿지 않아요/);
 ui.style='secret';
 assert.ok(canStrikeHere(ui,'guard'));
 assert.equal(ui.preview.p,'A1');
});

test('동료 선택과 점유 칸을 구분하고, 회복과 인계가 함께 가능하면 인계를 먼저 보여 준다',()=>{
 const s=field(),ui={id:'neo',stops:{}};
 assert.match(probe(s,ui,'B1').body,/선택 전환/);
 const pv={state:s,actions:[{action:'heal'},{action:'pass'}]};
 assert.equal(probe(s,{...ui,preview:pv},'B1').blocked,true);
 assert.match(fieldOrders(s,ui,pv,[],[]),/data-field-order="act:pass"/);
});

function fieldMenu(){
 const box={childElementCount:1,offsetWidth:100,offsetHeight:100,style:{}};
 const canvas={clientWidth:600,clientHeight:400,getBoundingClientRect:()=>({left:0,top:0}),
  parentElement:{querySelectorAll:()=>[]}};
 const state={units:{neo:{id:'neo',x:7,y:4,hp:10}},operation:{},objective:{}};
 const ui={id:'neo',reachableEnemies:[]};
 const place=()=>positionOrders(box,canvas,{size:40,left:0,top:0},state,ui);
 return {box,canvas,state,ui,place};
}
test('행동 메뉴가 임무·귀환 칸, 열쇠와 발자국, 동료와 적을 가리지 않는다',()=>{
 const {state,box,ui,place}=fieldMenu();
 place();assert.equal(box.style.left,'331px');
 // 첫 번째 가로 후보가 J5, 두 번째가 F5를 가리는 배치다.
 state.operation={site:'J5',exit:'F5'};
 place();assert.ok(parseInt(box.style.top)>=200||parseInt(box.style.top)+100<=160);
 state.operation={trap:'hidden',hide:'J5'};state.objective.ground='F5';
 place();assert.ok(parseInt(box.style.top)>=200||parseInt(box.style.top)+100<=160);
 ui.preview={p:'H5',state:{units:{...state.units,luna:{x:9,y:4,hp:10},guard:{x:5,y:4,hp:10,enemy:true}}}};
 place();assert.equal(box.style.visibility,'visible');
 assert.ok(parseInt(box.style.top)>=200||parseInt(box.style.top)+100<=144);
});
test('조작부가 겹치면 다른 위치를 찾고, 자리가 없거나 취소하면 이전 위치를 지운다',()=>{
 const {box,canvas,place}=fieldMenu();
 canvas.parentElement.querySelectorAll=()=>[{getBoundingClientRect:()=>({left:350,top:150,width:80,height:50})}];
 place();assert.equal(box.style.left,'169px');
 box.childElementCount=0;place();
 assert.deepEqual(box.style,{left:'',top:'',visibility:'hidden'});
 box.childElementCount=1;place();assert.equal(box.style.visibility,'visible');
 box.offsetWidth=570;box.offsetHeight=380;place();
 assert.deepEqual(box.style,{left:'',top:'',visibility:'hidden'});
});

test('위험 칸이나 목표물은 실제 이동 가능한 경우에만 청록색 모서리를 쓴다',()=>{
 const ui={stops:{B2:{cost:2},B3:{cost:1}},pins:{cells:{B3:{count:2}}}};
 assert.equal(stepMarker(ui,'B2',false,false,false),'center');
 assert.equal(stepMarker(ui,'B2',false,true,false),'left');
 assert.equal(stepMarker(ui,'B2',false,false,true),'left');
 assert.equal(stepMarker(ui,'B3',false,true,true),'right');
 assert.equal(stepMarker(ui,'C2',false,true,true),null);
 assert.equal(stepMarker(ui,'B2',true,true,true),null);
 assert.equal(stepMarker({...ui,inspect:'foe'},'B2',false,true,true),null);
 assert.equal(stepMarker({...ui,attackStops:new Set(['B2'])},'B2',false,true,true),null);
});

test('축소한 칸과 기본 크기 모두 조준점과 모서리 경계 안에서 그린다',()=>{
 for(const side of ['left','right'])for(const small of [true,false]){
  let flips=0,depth=0;
  const vertex=(x,y)=>{
   assert.ok(Math.abs(x)<46&&Math.abs(y)<46);
   assert.ok((-x-y)/Math.SQRT2>31);
  };
  const c={save(){depth++},restore(){depth--},scale(){flips++},translate(){},
   beginPath(){},moveTo:vertex,lineTo:vertex,closePath(){},fill(){},stroke(){}};
  stepCorner(c,0,0,side,small);
  assert.equal(depth,0);assert.equal(flips,Number(side==='right'));
 }
});
