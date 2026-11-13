// ego-browser nodejs에서 실행. 다른 주소나 일반 저장을 사용하지 않는다.
const task=await taskSpace('Atelier crowded cafe frame study'),page=task.page('p1');
const fs=await import('node:fs/promises'),path=await import('node:path'),{tmpdir}=await import('node:os');
const dir=path.join(tmpdir(),'atelier-crowded-cafe-qa'); // 먼저 이 폴더의 fixtures/ 생성
await page.cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
await page.cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
const {installFrameProbe}=await import('./cafe-frame-probe.js');
const probe='('+installFrameProbe.toString()+')();';
for(let round=1;round<=3;round++){
 for(const mode of (round===2?['defense','stage','cafe']:['cafe','stage','defense'])){
  for(const version of (round%2?['before','after']:['after','before'])){
   const url='http://127.0.0.1:'+(version==='before'?'15643':'15642')+'/?dev=1',out=path.join(dir,'run-'+round+'-'+version+'-'+mode+'.json');
   try{await fs.access(out);continue}catch{}
   await page.goto(url);const data=await fs.readFile(path.join(dir,'fixtures',mode+'.json'),'utf8');await page.evaluate(d=>localStorage.setItem('yeoni-atelier.dev-save.v1',d),data);await page.reload();await page.click('[data-action="game.continue"]');await page.waitForFunction(()=>window.__yeoni.state?.paused===true);
   await page.click('loc=role:button[name="▶ 계속하기"]');if(mode==='defense'){await page.click('[data-action="sheet.open"][data-sheet="defense"]');await page.waitForSelector('.defense-grid');}
   await page.evaluate(probe);await page.evaluate(()=>new Promise(r=>setTimeout(r,500)));
   const res=await page.evaluate(()=>window.__perfMeasure(7600));if(!res.focus||res.changes.length||res.view[0]!==390||(mode==='stage'&&!res.stage)||(mode==='defense'&&res.sheet!=='defense'))throw Error('invalid scene or focus: '+JSON.stringify([mode,res.focus,res.sheet,res.changes]));
   await fs.writeFile(out,JSON.stringify(res));console.log(round,version,mode,res.rows.length,Math.max(...res.intervals.map(x=>x[1])).toFixed(1)); 
  }
 }
}
