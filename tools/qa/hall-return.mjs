// 격리된 체험 영업에서 한 명씩 배치해 실제 조리와 서빙, 귀환을 추적한다.
import {createHostDemo} from '../../src/game/host-demo.js';
import {dispatch,tick} from '../../src/game/engine.js';
import {spawnCustomer} from '../../src/game/cafe.js';
import {RECRUITABLE} from '../../src/data/companions.js';
export const servers=['neo','luna',...RECRUITABLE.map(c=>c.id),'neo_cat_cafe'];
export function trace(key,tableIndex=0,dt=20,observe=()=>{}){
 const s=createHostDemo(),cat=key==='neo_cat_cafe',id=cat?'neo':key;
 const cmd=c=>{const r=dispatch(s,c);if(!r.ok)throw Error(key+' '+c.type+' '+r.reason)};
 if(id!=='luna'){
  s.roster[id]={id,usableFrom:1};
  s.people[id]={activity:'idle',form:'human',visitId:null,tableNo:null,endAt:null};
  s.staffing={selected:[id]};s.dayOff.luna=true;
  if(cat){s.bondRank.neo=8;cmd({type:'neo.cafeForm',on:true})}
 }else s.staffing={selected:[]};
 s.automation.hall=false;
 cmd({type:'shift.start'});s.shift.nextSpawnAt=Number.MAX_SAFE_INTEGER;s.shift.scriptIndex=99;
 const table=s.tables[tableIndex];
 if(!table)return null;
 const rest=s.tables.filter(t=>t!==table);
 for(const t of rest)t.state='dirty';
 const c=spawnCustomer(s,{kind:'regular'});
 for(const t of rest)t.state='empty';
 if(!c||c.tableNo!==table.no)throw Error('배치 '+table.no+' '+c?.tableNo);
 for(let n=0;n<600&&c.state==='entering';n++)tick(s,100);
 tick(s,5000);
 const o=Object.values(s.orders).find(x=>x.visitId===c.visitId);
 if(!o)throw Error('주문');
 if(!s.tray.some(x=>x?.menuId===o.menuId))cmd({type:'cook',menuId:o.menuId});
 for(let n=0;n<400&&!s.tray.some(x=>x?.menuId===o.menuId);n++)tick(s,100);
 const item=s.tray.find(x=>x?.menuId===o.menuId);
 cmd({type:'serve',itemId:item.id,tableNo:c.tableNo});
 const worker=s.staff[id],log=[];
 let served=false,returned=false;
 for(let n=0;n<30000/dt;n++){
  tick(s,dt);
  const b=worker,phase=b.servicePose?'place':b.job?.kind==='home'?'home':b.carry?'tray':b.job?'pickup':'rest';
  const row={phase,at:s.shift.elapsedMs,x:b.x,y:b.y,f:b.facing,a:b.action,dist:b.walkDistance||0,wait:b.trafficWait||0,path:b.path.length};
  log.push(row);observe(s,b,row);
  served||=phase==='place';
  if(served&&phase==='rest'&&!b.path.length){returned=true;break}
 }
 if(!returned||o.status!=='served'||!s.ledger.sales[o.id])throw Error(key+' '+table.no+' 미복귀 '+JSON.stringify(log.slice(-1)));
 return {key,no:table.no,home:worker.home,log};
}
export function metrics({log}){
 const home=log.filter(x=>x.phase==='home'),maxWait=Math.max(0,...home.map(x=>x.wait));
 const turns=home.filter((x,i)=>i>0&&x.f!==home[i-1].f).length;
 const flips=home.filter((x,i)=>i>0&&x.f!==home[i-1].f&&home[i-1].f===home[i+1]?.f).length;
 const duration=home.length?home.at(-1).at-home[0].at:0;
 return {maxWait,turns,flips,duration};
}
