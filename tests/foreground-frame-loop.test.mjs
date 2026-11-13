import test from 'node:test';
import assert from 'node:assert/strict';
import {createFrameLoop} from '../src/core/frame-loop.js';

test('전경 영업은 늦은 프레임 사이에도 진행하고 숨김·복귀·일시정지 때 이중으로 진행하지 않는다',()=>{
 const events={},timers=new Map(),frames=new Map(),calls=[];let active=true,id=0,now=0,resets=0;
 const host={performance:{now:()=>now},requestAnimationFrame:f=>(frames.set(++id,f),id),cancelAnimationFrame:i=>frames.delete(i),
  setTimeout:f=>(timers.set(++id,f),id),clearTimeout:i=>timers.delete(i),addEventListener:(k,f)=>events[k]=f};
 const page={hidden:false,addEventListener:host.addEventListener};
 const fire=(map,t)=>{now=t;const [k,f]=map.entries().next().value;map.delete(k);f(t);};
 const loop=createFrameLoop({host,page,frame:t=>calls.push(t),reset:()=>resets++,liveFallback:()=>active});
 loop.start();fire(frames,20);fire(frames,60);fire(timers,100);assert.deepEqual(calls,[20,60]);
 fire(timers,180);fire(frames,180);assert.deepEqual(calls,[20,60,180]);assert.equal(frames.size,1);assert.equal(timers.size,1);
 page.hidden=true;events.visibilitychange();assert.equal(frames.size+timers.size,0);
 page.hidden=false;events.visibilitychange();fire(frames,2000);assert.equal(calls.at(-1),2000);assert.equal(resets,3);
 active=false;fire(timers,2100);assert.equal(timers.size,0);assert.equal(calls.length,4);
 loop.suspend();assert.equal(frames.size,0);
});
