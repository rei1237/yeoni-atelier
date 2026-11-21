import test from 'node:test';import assert from 'node:assert/strict';
import {loadAssetImages} from '../src/render/assets.js';import {drawActor} from '../src/render/sprite-renderer.js';

test('밤비 의상4종은 놓기 중 발을 고정하고 음식은 상판 위로 이동하며 뒤로 운반할 때 등 위에 겹치지 않는다',async()=>{
 const originalFetch=globalThis.fetch,originalImage=globalThis.Image,styles=['formal','moon','garden','swim'];
 try{
  const keys=styles.map(s=>'actors/bambi_carry_'+s);keys.push('icons/starlight_tea');
  globalThis.fetch=async()=>({ok:true,json:async()=>({ready:keys})});globalThis.Image=class{set src(p){this.src_=p;this.width=this.height=512;queueMicrotask(()=>this.onload());}get src(){return this.src_;}};
  await loadAssetImages('assets/manifest.json',{keys});
  for(const style of styles){
   const render=(progress,extra={})=>{const body=[],food=[],direct=[];const ctx={getTransform:()=>({a:1}),save(){},restore(){},translate(){},rotate(){},scale(){},drawImage(img,...args){(img.src.includes('bambi_carry')?body:direct).push(args);}};
    drawActor(ctx,'bambi',{x:200,y:300,size:128,state:'serve',facing:'left',outfitId:'bambi_'+style,t:9876,servicePose:{kind:'serve',menuId:'starlight_tea',progress,target:{x:140,y:240,size:25}},placeFood:(...args)=>food.push(args),...extra});return {body,food,direct};};
   const early=render(.1),late=render(.74);assert.equal(early.body[0][0],128);assert.equal(late.body[0][0],128,'항상 발을 모은 두 번째 칸');assert.equal(early.food.length,1);assert.equal(early.direct.length,0,'상판 뒤에 직접 그리지 않음');assert.ok(Math.abs(late.food[0][1]-140)<.1);assert.ok(Math.abs(late.food[0][2]-240)<.1);assert.equal(render(.8).food.length,0);
   assert.equal(render(0,{servicePose:null,carry:{menuId:'starlight_tea'},facing:'up',state:'walk',walkDistance:1}).direct.length,0,'뒤에서 음식이 몸을 뚫고 보이지 않음');
   const reduced=render(.5,{reducedMotion:true});assert.equal(reduced.food[0][1],184,'동작 축소에서는 쟁반에서 순간 전달');
  }
 }finally{globalThis.fetch=originalFetch;globalThis.Image=originalImage;}
});
