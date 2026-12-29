import {relative,side} from './pointer.js';
import {artImage} from './reels.js';
import {district} from './road.js';
import {phaseInfo,eclipseGuard} from './oath-phases.js';
import {allies,at,dist,pos,reachable} from './board.js';
import {blockade,objectiveTip,outcome,sealProgress} from './operation.js';
import {exposure} from './exposure.js';

// 인계 뒤의 배치에서만 판정한다. 열쇠 전달과 이미 행동한 동료에게는 표시하지 않는다.
export function relayOrder(after,id){
 const o=after.operation,u=after.units[id];
 if(after.prep?.relay!==1||o?.carrier!==id||!['cargo','rescue'].includes(o.kind)||!u?.hp||u.acted||u.enemy||!o.exit)return null;
 if(outcome(after,[])==='win')return {title:'인계 즉시 승리',hint:pos(u)===o.exit?'이미 귀환 지점에 있어요.':'적을 모두 쓰러뜨렸어요.',win:true};
 const blocked=blockade(after)==='closed',occupant=at(after,o.exit);
 if(occupant&&occupant!==u)return {title:(blocked?'봉쇄 · ':'')+'귀환 칸 점유 중',
  hint:occupant.enemy?'귀환 지점의 적을 먼저 물리치세요.':occupant.name+'의 자리를 먼저 비워 주세요.'};
 const {stops}=reachable(after,u),arrive=stops[o.exit];
 if(blocked)return {title:!arrive?'귀환 봉쇄':arrive.cost?'도착 가능 · 귀환 봉쇄':'귀환 지점 · 봉쇄 중',
  hint:'지휘관 한 명 격파 또는 '+(o.pairedSeal?'두 지휘관에게 한 번씩 대응':'같은 지휘관에게 서약으로 두 번 대응')};
 if(arrive)return {title:'이번 턴 귀환 가능',hint:'귀환까지 '+arrive.path.length+'칸 · 이동 비용 '+arrive.cost+'/'+u.move};
 // 거리 추정용 복사본만 끝까지 탐색한다. 무한 비용 지형은 통과하지 못하고 아군 칸에서는 멈출 수 없다.
 const route=reachable(after,{...u,move:Number.MAX_SAFE_INTEGER}).stops[o.exit];
 if(!route)return {title:'귀환로 막힘',hint:'지금은 귀환 지점까지 이어지는 길이 없어요.'};
 const left=route.path.length-1-route.path.findLastIndex(p=>stops[p]);
 return {title:(after.round===after.limit?'마지막 턴 · ':'')+'귀환까지 '+left+'칸 부족',
  hint:'최소 비용 경로 · 이동력 '+route.cost+' 필요 / 보유 '+u.move};
}

// 도착 후 대기를 택했을 때의 미리보기만 읽는다. 귀환이 확정되면 적 차례가 오지 않는다.
export function escortOrder(before,after,id){
 const o=after.operation,u=after.units[id];
 if(!o||o.carrier!==id||!['cargo','rescue'].includes(o.kind)||!u?.hp)return null;
 const p=pos(u),arrived=p===o.exit,acquired=before.operation?.carrier!==id;
 const take=o.kind==='cargo'?'확보':'구출';
 if(outcome(after,[])==='win'){
  const label=arrived?'귀환':take;
  return {label,note:'승리 확정',title:o.thing+' · '+(arrived?'귀환 가능':'적 전멸'),hint:label+' 버튼을 누르면 바로 승리해요.',win:true};
 }
 const blocked=blockade(after)==='closed',party=allies(after);
 const alone=o.exposed&&!party.some(w=>w.id!==id&&dist(pos(w),p)<=2);
 const {loss,remaining,lethal}=exposure(after,p,u);
 const danger=lethal?'방어 후에도 이탈 위험':loss?'방어 후 피해 '+loss+' · HP '+remaining:'방어 후 예고 피해 없음';
 const final=after.round===after.limit&&party.every(w=>w.acted);
 const task=acquired?take:o.kind==='cargo'?'수송':'호위';
 const title=blocked?'귀환 봉쇄 · 지휘관 격파 또는 '+(o.pairedSeal?'각각':'같은 대상')+' 대응 '+sealProgress(after)+'/2':
  o.thing+' '+task+' · 귀환 '+relative(p,o.exit);
 const covered=o.cover&&party.some(w=>w.id!==id&&dist(pos(w),p)===1);
 const hint=final?'마지막 행동 · 지금 확정하면 시간 초과예요.':danger+(alone?' · 고립 시 피격 +'+o.exposed:covered?' · 옆 칸 호위 −'+o.cover:'');
 return {label:acquired?take:'대기',note:final?'시간 초과':arrived&&blocked?'귀환 봉쇄':'방어 +2',title,hint,win:false};
}

const regions=['garden','hill','river','marsh','mine','hunt','keep','eclipse'];
export function vista(id){
 const i=regions.indexOf(district(id));
 return 'background-position:'+i%4*100/3+'% '+Math.floor(i/4)*100+'%';
}
export function fieldArt(field){
 const region=regions.indexOf(district(field));
 const index=region===0&&field!=='garden'?8:region;
 const final=region===7;
 const name=final?'../salon/observatory':!index?'garden':index<=4?'riverside':'moonrise';
 const cell=final?0:Math.max(0,index-1)%4,cols=final?1:index?2:1;
 return {name,cell,cols,margin:!index?.15:final?.12:.135};
}
const images=new Map();
export function scenery(c,s,r,left,top,size,refresh){
 if(typeof Image==='undefined')return false;
 const {name,cell,cols,margin}=fieldArt(s.field);
 if(!images.has(name))images.set(name,artImage(name+'.png'));
 const img=images.get(name);
 if(!img.naturalWidth){
  if(refresh&&!img.complete)img.addEventListener('load',refresh,{once:true});
  return false;
 }
 const sw=img.width/cols,sh=img.height/cols;
 // 길과 건물은 전장 좌표에 고정한다. 축소했을 때만 판 바깥의 그림을 늘려 여백을 채운다.
 const W=s.width*100,H=s.height*100;
 function slices(span,start,length,trim,offset,viewport){
  const edge=length*trim,pad=span*trim/(1-2*trim);
  const bands=[[start+edge,length-2*edge,0,span]];
  if(offset>0){
   const outer=Math.max(pad,(viewport*100/size-span)/2+6);
   bands.push([start,edge,-outer,outer],[start+length-edge,edge,span,outer]);
  }
  return bands;
 }
 const colsX=slices(W,cell%2*sw+2,sw-4,margin,left,r.width);
 const rowsY=slices(H,Math.floor(cell/2)*sh+2,sh-4,.055,top,r.height);
 for(const [sx,w,x,dw] of colsX)for(const [sy,h,y,dh] of rowsY){
  c.drawImage(img,sx,sy,w,h,x,y,dw,dh);
  if(x||y){
   c.fillStyle='#0e203858';c.fillRect(x,y,dw,dh);
  }
 }
 return true;
}
export function guide(s){
 const o=s.operation;
 if(!o)return '';
 const w=o.waves.find(w=>w.status==='waiting'),u=w&&s.units[w.source];
 const line=o.breach?'점령 중 · 입구 탈환':w?w.round+'턴 증원 · '+side(s,w.cells[0]):o.waves.some(w=>w.status==='joined')?'적 증원 도착':'증원 차단';
 const phase=o.kind==='boss'?phaseInfo(s,s.units[s.oath?.target]):null;
 const status=blockade(s)==='closed'?'귀환로 봉쇄 · 지휘관 저지':phase?phase.number+'단계 · '+phase.name:o.cover&&o.carrier?'옆 칸 호위 시 피해 −'+o.cover:o.exposed?(o.carrier?'두 칸 안에서 호위':'고립 시 피격 +'+o.exposed):'';
 const note=w?'신호 · '+u.name:'';
 const trap=o.trap==='hidden'?side(s,o.hide)+' 발자국 · 3칸 내 정찰':'';
 return '<b>'+line+'</b>'+[status,eclipseGuard(s)?'호위 중 · 전장 피해 절반':'',phase?.locked?(phase.threshold?'서약으로 HP '+phase.threshold+' 돌파':'서약 대응 후 처치'):note,trap].filter(Boolean).map(t=>'<span>'+t+'</span>').join('');
}
export function briefing(s){
 const o=s.operation;
 const phase=o.kind==='boss'?phaseInfo(s,s.units[s.oath?.target]):null;
 const cue=phase?'<p><b>'+phase.number+'단계 · '+phase.name+'</b>　'+phase.rule+'<br>월정서약의 예고에 맞춰야 이번 턴에 '+(phase.threshold?'HP '+phase.threshold+' 경계를 넘을 수 있어요. 다음은 '+phase.next:'마지막 일격을 가할 수 있어요.')+'</p>':'';
 return '<h2>작전 수첩</h2><p>'+objectiveTip(s)+'</p>'+cue+o.waves.map(w=>'<p><b>'+w.round+'턴 · '+side(s,w.cells[0])+' 진입로'+'</b><br>'+s.units[w.source].name+' · '+({waiting:'신호 전에 쓰러뜨리거나 기동 직군의 끊기로 막으세요. 세 칸을 모두 막아도 증원은 오지 않아요.',joined:'증원 도착',blocked:'진입로 차단',stopped:'신호 차단'})[w.status]+'</p>').join('')+(o.trap==='hidden'?'<p>'+side(s,o.hide)+'에 발자국이 있어요. 세 칸 안에서 정찰하면 방어하면서 복병을 쫓아냅니다. 바로 옆에서 행동을 마치면 복병이 나와요.</p>':'');
}
export function marker(s,p){
 const o=s.operation;
 if(!o)return;
 if(o.site===p&&o.kind!=='boss'&&!o.carrier)return [o.kind==='defend'?'방어':o.kind==='cargo'?'수송':'구출','#12615e'];
 if(p===o.site&&s.field==='eclipse'&&!o.unsealed)return ['봉인','#713d77'];
 if(o.oathBridge&&p===o.oathBridge&&!s.boardChanges.oathBridge)return ['다리 예정','#514375'];
 if(p===o.exit&&o.carrier&&blockade(s)==='closed')return ['봉쇄','#992347'];
 if(p===o.exit&&o.carrier)return ['귀환','#17645a'];
 if(p===o.hide&&o.trap==='hidden')return ['발자국','#85401e'];
 for(const w of o.waves)if(w.status==='waiting'&&w.round<=s.round+1){
  if(pos(s.units[w.source])===p)return ['신호','#aa2843'];
  if(w.cells.includes(p))return ['+'+w.round+'턴','#8b2441'];
 }
}
