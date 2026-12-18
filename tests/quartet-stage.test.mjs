import test from 'node:test';
import assert from 'node:assert/strict';
import {beatAt,geometry,responses,drawNotes} from '../src/render/quartet-road.js';

test('각 곡의 가변 박자 사이를 보간하고 합성곡에서는 기존 120 BPM을 따른다',()=>{
 const beats=[500,1000,1400,2000];
 assert.deepEqual([0,500,750,1000,1200,1400,1700,2000,2300].map(t=>beatAt(beats,t)),[-1,0,.5,1,1.5,2,2.5,3,3.5]);
 assert.equal(beatAt(null,2000),4);
 assert.equal(beatAt([],1500),3);
 assert.equal(beatAt([500],1000),1);
});

test('휴대폰 세로와 가로, 데스크톱에서 레인은 판정선의 건반 중앙과 일치한다',()=>{
 for(const [w,h] of [[306,456],[368,519],[702,139],[740,525]]){
  const g=geometry(w,h);
  assert.ok(g.judge>g.top&&g.top>0);
  for(let key=.5;key<4;key++){
   assert.equal(g.x(key,g.judge),w*key/4);
   assert.ok(Math.abs(g.x(key,g.top)-w/2)<Math.abs(g.x(key,g.judge)-w/2));
  }
 }
});

function capture(){
 const bursts=[],bars=[],lines=[];
 const c={
  save(){},restore(){},beginPath(){},clip(){},rect(){},fill(){},stroke(){},quadraticCurveTo(){},
  moveTo(x,y){this.last=[x,y]},lineTo(x,y){lines.push([...this.last,x,y])},
  createRadialGradient(){return {addColorStop(){}}},fillRect(){},
  roundRect(x,y,w,h){bars.push([x,y,w,h])},ellipse(x,y){bursts.push([x,y])}
 };
 return {c,bursts,bars,lines};
}

test('두 건반 타격을 모두 그리며 모션 감소 시 파동 대신 고정 불빛을 사용한다',()=>{
 const g=geometry(360,500);
 const recent=[{lane:2,at:50,judge:'Miss'},{lane:0,at:490,judge:'Great'},{lane:3,at:490,judge:'Perfect'}];
 const play={recent,time:520,last:recent.at(-1)};
 const fx=capture(),quiet=capture();
 responses(fx.c,g,play,false);
 assert.deepEqual([...new Set(fx.bursts.map(([x])=>x))],[45,315]);
 responses(quiet.c,g,play,true);
 assert.equal(quiet.bursts.length,0);
 assert.deepEqual(quiet.bars.map(([x,,w])=>x+w/2),[45,315]);
});

test('박선과 노트가 같은 시각에 같은 높이에 오며 판정선에서는 입력 칸과 맞는다',()=>{
 const g=geometry(360,500);
 const notes=[{id:0,at:1000,lane:0,end:null},{id:1,at:1400,lane:2,end:null}];
 const play={chart:{beats:[1000,1400,2000],notes},states:[{phase:'pending'},{phase:'pending'}]};
 const {c,bars,lines}=capture();
 c.createLinearGradient=()=>({addColorStop(){}});
 drawNotes(c,g,play,1000,1200,new Map(),0,false);
 const y=g.judge-(g.judge-g.top)/3;
 const close=(a,b)=>Math.abs(a-b)<.001;
 assert.ok(lines.some(([x1,y1,x2,y2])=>close(y1,y)&&close(y2,y)&&x1<x2));
 assert.ok(bars.some(([x0,y0,w,h])=>close(x0+w/2,g.x(2.5,y))&&close(y0+h/2,y)));
 assert.ok(bars.some(([x0,y0,w,h])=>close(x0+w/2,45)&&close(y0+h/2,g.judge)));
});
