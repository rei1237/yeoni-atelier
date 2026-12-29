import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {act,allySheets} from '../src/render/ensemble.js';
import {paintStride,walks} from '../src/render/stride-art.js';

// 원본 PNG에서 불투명도 128 초과 영역을 실측했다. 눈을 뜰 때와 감을 때의 몸 중심·발선,
// 대기 키, 옆걸음 키 중앙값, 정면·후면 보행 여섯 컷의 평균 키다. 게임과 이미지 파일은 바꾸지 않는다.
const samples={
 yeoni_pig:[123,197,539,197,190,178,174.5,176.5],
 neo_cat:[110,196,524,195,180,154,172.17,164.17],
 luna:[121,191,534,191,178,172,172.5,179.17],
 'yun@yun_garden':[151,203,547,202,195,184,189.67,187.17],
 museong:[123,209,530,209,203,194,193.67,189.67],
 moka:[124,199,542,198,190,179,167.17,183.83],
 seohanbi:[134,210,539,210,193,183,173.5,175.83],
 luna_sis:[126,201,541,201,197,196,190,190.33],
 bambi:[143,210,539,210,205,188,187.17,183],
 solv:[127,200,535,199,195,192,189.5,188.5],
 lune:[112,197,529,197,190,186,187.17,188],
 raven:[117,201,526,201,194,188,189.17,185.5]
};
const sizes=new Map();
function image(file){
 if(!sizes.has(file)){
  const png=readFileSync(new URL('../art/'+file+'.png',import.meta.url));
  sizes.set(file,{width:png.readUInt32BE(16),height:png.readUInt32BE(20)});
 }
 return sizes.get(file);
}
function measure(form,dir,clip,t){
 let rect,x=0,y=0,flip=1;
 const ctx={save(){},restore(){},translate(a,b){x+=a;y+=b},scale(k){flip*=k},
  drawImage(img,l,top,w,h,dx,dy,dw,dh){
   assert.ok(l>=0&&top>=0&&l+w<=img.width&&top+h<=img.height);
   const ratio=dw/w;
   assert.ok(Math.abs(ratio-dh/h)<1e-6);
   rect={l,top,ratio,x:p=>x+flip*(dx+(p-l)*ratio),y:p=>y+dy+(p-top)*ratio};
  }};
 if(!paintStride(ctx,key=>image(key.slice(3)),form,dir,clip,t,0,0,209)){
  const sheet=allySheets[form];
  act(ctx,image('lantern/'+sheet),sheet,dir,clip,t,0,0,209);
 }
 return rect;
}

test('동료 열두 명은 눈을 감아도 중심과 발선이 원본 한 픽셀 이내에 머문다',()=>{
 assert.deepEqual(new Set(Object.keys(samples).map(id=>allySheets[id])),new Set(Object.keys(walks)));
 for(const [id,values] of Object.entries(samples))for(const [i,t] of [[0,0],[2,.76]]){
  const pose=measure(id,0,'idle',t);
  assert.ok(Math.abs(pose.x(values[i]))<=1,id);
  assert.ok(Math.abs(pose.y(values[i+1]))<=1,id);
 }
});

test('앞·뒤 전용 시트와 좌우 보행의 실제 키는 대기와 1% 이내로 이어진다',()=>{
 for(const [id,[,,,,idle,side,front,back]] of Object.entries(samples)){
  const reference=idle*measure(id,0,'idle',0).ratio;
  for(const [dir,h] of [front,side,side,back].entries()){
   const size=h*measure(id,dir,'walk',.33).ratio;
   assert.ok(Math.abs(1-size/reference)<.01,id+' 방향 '+dir);
  }
 }
});

test('공격·필살은 타격 후 예비 동작을 다시 틀지 않고 피격은 대기로 돌아간다',()=>{
 for(const form of Object.keys(samples)){
  const cell=(clip,t)=>{const p=measure(form,2,clip,t);return [p.l,p.top]};
  for(const clip of ['attack','special']){
   assert.notDeepEqual(cell(clip,0),cell(clip,1));
   assert.deepEqual(cell(clip,.85),cell(clip,1));
  }
  assert.deepEqual(cell('hit',1),cell('idle',0));
 }
});

test('박쥐의 날개가 접혔다 다시 펴져도 정면 눈높이가 튀지 않는다',()=>{
 const eye=[100,103,103,107,103,102];
 const heights=[];
 for(let i=0;i<10;i++){
  const pose=measure('shade_bat',0,'walk',i/10);
  heights.push(pose.y(eye[Math.floor(pose.l/209)]));
 }
 assert.ok(Math.max(...heights)-Math.min(...heights)<1);
 assert.equal(heights[1],heights.at(-1));
});
