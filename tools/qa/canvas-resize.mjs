// ego-browser nodejs, 로컬 개발 저장에서만 실행한다. Observer에서 픽셀을 읽으므로 FPS 측정과 따로 실행한다.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';

function resizeCycles(){
  const stage=document.querySelector('#stage'),canvas=document.querySelector('#view');
  const ctx=canvas.getContext('2d'),rows=[];
  function pixels(){
    const {width,height}=canvas,rgba=ctx.getImageData(0,0,width,height).data;
    let opaque=0,hash=2166136261;
    for(let y=0;y<10;y++)for(let x=0;x<16;x++){
      const k=4*(Math.floor((y+.5)*height/10)*width+Math.floor((x+.5)*width/16));
      if(rgba[k+3]>=250)opaque++;
      for(let c=0;c<4;c++)hash=Math.imul(hash^rgba[k+c],16777619);
    }
    return {width,height,opaque,hash:hash>>>0};
  }
  const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  return (async()=>{
    const initial=pixels(),base=stage.clientHeight,oldFlex=stage.style.getPropertyValue('flex'),priority=stage.style.getPropertyPriority('flex');
    let observerFrame=null;
    try{
      for(let cycle=1;cycle<=3;cycle++)for(const [edge,height] of [['shrink',base-40],['restore',base]]){
        const before=pixels();
        const observed=await new Promise((resolve,reject)=>{
          const ro=new ResizeObserver(()=>{
            if(Math.abs(stage.clientHeight-height)>1)return;
            ro.disconnect();clearTimeout(timer);
            const result=pixels();
            if(observerFrame===null)observerFrame=canvas.toDataURL();
            resolve(result);
          });
          const timer=setTimeout(()=>{ro.disconnect();reject(Error('무대 크기 전환 시간 초과'));},1800);
          ro.observe(stage);stage.style.setProperty('flex','0 0 '+height+'px','important');
        });
        await nextFrame();
        const next=pixels();rows.push({cycle,edge,height,before,observed,next});
      }
    }finally{
      if(oldFlex)stage.style.setProperty('flex',oldFlex,priority);else stage.style.removeProperty('flex');
    }
    return {initial,rows,observerFrame,ua:navigator.userAgent,dpr:devicePixelRatio};
  })();
}

export async function checkResize({dir,fixture,beforePort,afterPort}){
  await mkdir(dir,{recursive:true});
  const data=await readFile(fixture,'utf8');
  const task=await taskSpace('Atelier foreground resize verification'),page=task.page('p1');
  const report=[];
  try {
    await page.cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
    await page.cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
    for(const [version,port] of [['before',beforePort],['after',afterPort]])for(const scene of ['cafe','defense']){
      const url='http://127.0.0.1:'+port+'/?dev=1';
      await page.goto(url);
      await page.evaluate(s=>localStorage.setItem('yeoni-atelier.dev-save.v1',s),data);
      await page.reload();await page.click('[data-action="game.continue"]');
      await page.waitForFunction(()=>window.__yeoni?.state?.paused===true&&!document.querySelector('#boot-screen'));
      await page.click('loc=role:button[name="▶ 계속하기"]');
      await page.evaluate(()=>new Promise(resolve=>setTimeout(resolve,3200)));
      if(scene==='defense'){
        await page.click('[data-action="sheet.open"][data-sheet="defense"]');
        await page.waitForSelector('.defense-grid');
      }
      const result=await page.evaluate(resizeCycles);
      const {observerFrame,...metrics}=result;
      await writeFile(join(dir,version+'-'+scene+'-observer.png'),Buffer.from(observerFrame.split(',')[1],'base64'));
      report.push({version,scene,...metrics});
      console.log(version,scene,metrics.initial.opaque,metrics.rows.map(r=>[r.observed.opaque,r.next.opaque]));
      await writeFile(join(dir,'canvas-resize.json'),JSON.stringify(report,null,2));
    }
    for(const r of report){
      assert.equal(r.rows.length,6);
      assert.equal(r.initial.opaque,160,'크기 변경 전 카페가 그려져 있어야 한다');
      for(const {observed,next} of r.rows){
        assert.equal(observed.opaque,r.version==='before'?0:160);
        assert.equal(next.opaque,r.scene==='defense'&&r.version==='before'?0:160);
        if(r.scene==='defense'&&r.version==='after'){
          assert.equal(observed.hash,r.initial.hash);
          assert.equal(next.hash,r.initial.hash);
        }
      }
    }
  }finally{await task.finish({keep:[]});}
  return report;
}
