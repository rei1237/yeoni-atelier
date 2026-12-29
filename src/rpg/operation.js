import {eclipseGuard} from './oath-phases.js';
import {raidName} from './raiders.js';
import {strengthen} from './growth.js';
// 새로 출전한 주민 의뢰만 사용하는 시나리오 규칙 1. 위치와 대사는 명령 재생으로 재구성한다.
import {pos,xy,coord,neighbors,dist,at,allies,cost,tile,spawnUnits} from './board.js';
import {episode} from './episodes.js';
import {banter} from './partners.js';

const rescues=[7,9,10,11,13,15,20,21,23,25,29,30,34,38,39,42,43,47,48,49];
const cargo=[3,5,8,12,14,16,17,19,22,24,27,28,33,35,37,40,41,45,46,50,51];
const bosses=['river','hunt','eclipse'];
export function assignment(id){
 const n=episode(id).number;
 if(bosses.includes(id))return 'boss';
 if(rescues.includes(n))return 'rescue';
 if(cargo.includes(n))return 'cargo';
 return 'defend';
}
const goods=['밀가루','복숭아','배달 지도','종추','수레','창가 의자','계약서','외상 장부','악보','광산 빵','악보집','가사 노트','푸른 찻잔','꽃씨','식탁 의자','간판 글자','시곗바늘','첫 찻잔','분실물','빵 바구니','예약표'];
const guests=['배달부','구두 수선공','뒤처진 아이','막차 손님','배에서 내린 손님','합창단원','극장 관객','리본 주인','예약 손님','광부','우물지기','길 잃은 아이','안내인','막차 승객','검표원','여관 손님','파수꾼','공연 관객','연주자','야간 근무자'];
const places=['가게 앞','오븐','방앗간','시식대','교대실','마지막 매듭','유리 온실','우물가'];
export function subject(n,kind){
 return kind==='cargo'?goods[cargo.indexOf(n)]:kind==='rescue'?guests[rescues.indexOf(n)]:places[[1,2,4,6,26,31,36,44].indexOf(n)];
}
// TEMP · 고난도 네 전장은 출전한 두 지휘관에게 각각 한 번 대응한다. 한 명을 쓰러뜨려도 열린다.
export function sealProgress(s,target){
 const o=s.operation,targets=s.oath?.targets||[];
 if(o.pairedSeal)return targets.filter(id=>o.answers[id]||id===target).length;
 return Math.max(0,...targets.map(id=>(o.answers[id]||0)+Number(id===target)));
}
export function sealPreview(s,id){
 if(blockade(s)!=='closed')return '';
 if(s.operation.pairedSeal&&s.operation.answers[id])return '이미 대응 · 봉쇄 유지';
 return sealProgress(s,id)>=2?'귀환로 개방':'봉쇄 해제 1/2';
}
export function blockade(s){
 const op=s.operation;
 if(!op?.blockade)return null;
 const targets=s.oath?.targets||[];
 return targets.some(id=>s.units[id]?.hp===0)||sealProgress(s)>=2?'open':'closed';
}
export function missionText(s){
 const op=s.operation;
 if(!op)return '적 전멸';
 const {kind,site,thing,carrier}=op;
 if(kind==='boss')return s.field==='river'?'수문 열기 · 청토끼 격파':s.field==='hunt'?'검은 호랑이의 시험':'봉인 해제 · 흑월 격파';
 if(op.turns)return (thing==='오븐'?'제과점 입구':thing)+' 방어 · '+Math.min(s.round,op.turns)+'/'+op.turns+'턴 · 격파 '+fallen(s)+'/'+op.required;
 if(kind==='defend')return (thing==='오븐'?'제과점 입구':thing)+' 방어 · '+Math.min(s.round,4)+'/4턴'+(!Object.values(s.units).some(u=>u.enemy&&!u.hp)?' · 1명 격파 필요':'');
 const goal=carrier?s.units[carrier].name+' → 귀환 지점':thing+(kind==='rescue'?' 구출':' 수송');
 const route=blockade(s);
 if(route==='closed')return goal+' · 지휘관 격파 또는 '+(op.pairedSeal?'각각':'서약')+' 대응 '+sealProgress(s)+'/2';
 return goal+(route==='open'?' · 귀환로 개방':'');
}
export function objectiveTip(s){
 const op=s.operation;
 if(!op)return '적을 모두 물리치세요.';
 if(op.turns)return op.turns+'턴 동안 입구를 지키고 '+op.required+'명 이상 격파하세요. 신호수를 막으면 양쪽 증원을 끊을 수 있어요. 입구를 두 턴 내주면 실패합니다.';
 if(op.kind==='defend')return '4턴 동안 입구를 지키고 적을 한 명 이상 물리치세요. 전멸시키면 바로 승리해요. 적이 입구에서 두 턴을 마치면 실패합니다.';
 if(op.kind==='boss'){
  if(s.field==='river')return s.boardChanges.gate?'수문 개방 완료 · 청토끼를 물리치세요.':'열쇠로 수문을 열고 청토끼를 물리치세요.';
  if(s.field==='hunt')return '검은 호랑이를 이겨 봉인을 함께 지킬 힘을 증명하세요.';
  const objective=(op.unsealed?'봉인 해제 완료':'봉인 칸에 도착해 봉인 해제')+' · 흑월을 물리치세요.';
  if(!eclipseGuard(s,true))return objective;
  return objective+' 2단계부터 흑월이 받는 전장 피해가 절반이 돼요. 방패대장을 쓰러뜨리거나 호위 중일 때 방패대장의 예고에 한 번 대응하세요.';
 }
 const route=blockade(s);
 const progress=(s.oath?.targets||[]).map(id=>s.units[id].name+' '+(op.answers?.[id]||0)+(op.pairedSeal?'/1':'/2')).join(' · ');
 const rule=op.pairedSeal?'두 지휘관에게 월정서약으로 한 번씩 대응하세요. ':'같은 지휘관에게 월정서약으로 두 번 대응하세요. ';
 const guide=route==='closed'?'귀환로가 막혔어요. 지휘관 한 명을 쓰러뜨리거나 '+rule+progress+'　':
  route==='open'?'귀환로가 열렸어요. ':'';
 const escort=op.cover?'운반자 피격 피해는 옆에 동료가 있으면 −'+op.cover+', 두 칸 안에 아무도 없으면 +'+op.exposed+'예요. ':
  op.exposed?'운반자 주변 두 칸 안에 동료가 없으면 공격받을 때마다 피해가 '+op.exposed+' 늘어요. ':'';
 const cargo=op.kind==='cargo';
 const task=op.carrier?(cargo?' 수송 중':' 동행 중'):(cargo?' 확보':' 구출');
 const relay=s.prep?.relay===1?'옆 칸의 미행동 동료에게 턴당 한 번 인계할 수 있어요. ':'';
 const crossing=op.oathBridge?(route==='closed'?'봉쇄를 풀면 '+op.oathBridge+'에 덩굴다리가 놓여요. ':op.oathBridge+' 덩굴다리를 건널 수 있어요. '):
  op.bypass?'바깥쪽 '+op.bypass+' 다리로 돌아갈 수 있어요. ':'';
 return guide+crossing+escort+op.thing+task+' → 귀환 지점으로 이동. '+relay+(cargo?'수송':'호위')+' 중 적을 모두 쓰러뜨려도 성공해요.';
}
function reachableGround(s){
 const seen=new Set(s.setup);
 for(const p of seen)for(const q of neighbors(p))if(Number.isFinite(cost(s,q)))seen.add(q);
 return [...seen].filter(p=>!at(s,p)&&p!==s.key&&!s.setup.includes(p)&&!['b','m','v'].includes(tile(s,p)));
}
function nearest(cells,p){
 return cells.slice().sort((a,b)=>dist(a,p)-dist(b,p)||a.localeCompare(b))[0];
}
// 확장판은 저장에 남은 편성으로 재구성한다. 열린 길 중 가까운 빈칸만 배치 후보로 쓴다.
function flanks(s,point){
 const cells=reachableGround(s);
 const outposts=[[-7,2,'rush'],[7,2,'rush'],[-6,-3,'guard'],[6,-3,'guard']];
 if(s.difficulty>=1)outposts.push([-6,5,'flank']);
 if(s.difficulty>=2)outposts.push([6,5,'flank']);
 for(const [i,[dx,dy,role]] of outposts.entries()){
  const p=nearest(cells,point(dx,dy));
  cells.splice(cells.indexOf(p),1);
  const id='wing'+i,shield=role==='guard',raid=shield?'guard':'runner',hp=(shield?10:7)+s.difficulty;
  s.units[id]={...spawnUnits(true).left,...xy(p),id,actorId:id,form:'blue_rabbit',
   raid,name:raidName(raid),role,
   move:shield?2:3,range:role==='flank'?2:1,hp,maxHp:hp,def:shield?2:0,atk:4+s.difficulty+(s.difficulty===2?1:0)};
 }
}
export const fallen=s=>Object.values(s.units).filter(v=>v.enemy&&!v.hp).length;
// TEMP · 후반 방어전의 승리와 별 도전은 같은 편성 판본을 따른다.
export const holdLine=(n,prep)=>n>=26&&prep.holdLine===1&&!prep.practice;
export function prepareOperation(s){
 const kind=assignment(s.field),n=episode(s.field).number;
 const cx=s.width/2-1,cy=s.height/2-1;
 const point=(dx,dy)=>coord(cx+dx,cy+dy);
 const wide=s.prep.front===1;
 if(wide)flanks(s,point);
 const ground=reachableGround(s),side=n%2?1:-1;
 const site=nearest(ground,kind==='defend'?point(0,6):point(-side*(wide&&kind!=='boss'?5:2),0));
 // TEMP · 구출은 매복 경계, 수송은 귀로 차단을 중심에 둔다. 옛 명령의 좌표는 보존한다.
 const escort=s.prep.deck?.version===1&&wide&&['rescue','cargo'].includes(kind);
 const path=ground.filter(p=>p!==site);
 const bushes=path.filter(p=>'rf'.includes(tile(s,p))&&dist(p,s.setup[0])>2);
 const hide=escort?nearest(path,point(-side*(kind==='rescue'?5:3),1)):n===1?null:nearest(bushes.length?bushes:path,n===2&&!wide?'H10':point(side*3,1));
 const bypass=escort&&s.prep.passage===1&&s.board[point(0,0)]==='~'&&s.board[point(-6*side,0)]==='b';
 // TEMP · 후반 고난도는 첫 인계 직후까지 나란히 호위할 공간을 남긴다.
 const closeGuard=escort&&s.difficulty===2&&n>=37&&!s.prep.practice&&s.prep.closeGuard===1;
 const waves=(kind==='boss'?[3,5]:bypass||closeGuard?[4,5]:wide?[3,4]:[3]).map((round,i)=>{
  const source=i?(wide?'wing'+(side>0?2:3):'hand'):s.units.bell?.role==='sentry'?'bell':'right';
  const target=escort?point(-side*(i?2:7),i?5:1):point((i?-side:side)*(s.width/2-2),i?-2:1);
  const cells=path.filter(p=>p!==hide).sort((a,b)=>dist(a,target)-dist(b,target)||a.localeCompare(b)).slice(0,3);
  return {round,source,cells,status:'waiting'};
 });
 const op=s.operation={version:1,kind,n,site,thing:subject(n,kind)||'',exit:s.setup[3],carrier:null,
  breach:0,unsealed:false,hide,trap:hide?'hidden':'none',waves,spoken:[]};
 // TEMP · 호위와 보스전을 끝없이 미루지 못하게 한다. 마지막 턴에도 아군 전원이 행동할 수 있다.
 if(s.prep.deck?.version===1&&!s.prep.practice&&kind!=='defend'){
  const base=kind==='boss'?{river:8,hunt:9,eclipse:10}[s.field]:n<=12?10:9;
  s.limit=base-s.difficulty;
 }
 if(bypass)op.bypass=point(-6*side,0);
 if(escort)op.exposed=3+Math.floor(n/13);
 if(closeGuard)op.cover=3;
 if(escort&&!s.prep.practice&&n>=19&&n<=51&&(n<=32?n%2===0:n%3!==0)){
  op.blockade=true;op.answers={};
 }
 if(wide&&kind==='defend'){
  op.turns=6;
  const cap=holdLine(n,s.prep)?2:4;
  op.required=3+s.difficulty+(s.prep.deck?.version===1?Math.min(cap,Math.floor(n/6)):0);
 }
 for(const {source} of waves){
  const u=s.units[source];if(!u)throw Error('의뢰 신호수 누락');
  const recruit=s.prep.traits===1&&['bat','guard'].includes(u.raid);
  if(recruit||u.raid==='porter'||u.raid==='runner'||wide&&u.raid==='guard'){
   if(recruit)u.form='blue_rabbit';
   u.raid='signal';u.name=raidName(u.raid);
  }
 }
 return op;
}
export function canScout(s,u){
 const o=s.operation;
 return o?.trap==='hidden'&&dist(pos(u),o.hide)<=3;
}
export function onSite(s,u,events){
 const o=s.operation;if(!o||u.enemy)return;
 const p=pos(u);
 if(o.kind==='boss'&&s.field==='eclipse'&&p===o.site&&!o.unsealed){
  o.unsealed=true;events.push({kind:'incident',text:'봉인이 풀렸어요. 흑월의 빛이 약해집니다.',p});
  s.units.eclipse.def=Math.max(0,s.units.eclipse.def-2);
  banter(s,events,'seal');
 }
 if(!['cargo','rescue'].includes(o.kind))return;
 if(!o.carrier&&p===o.site){
  o.carrier=u.id;
  events.push({kind:'incident',text:o.thing+' 확보 · '+o.exit+' 귀환'+(o.exposed?' · 두 칸 안에서 호위하세요':''),p,
   ...(s.prep?.relay===1?{carrier:u.id}:{})});banter(s,events,o.kind);
 }
 if(o.carrier===u.id){
  if(o.blockade){
   if(p===o.exit&&!o.safe&&blockade(s)==='closed')events.push({kind:'incident',text:'귀환로 봉쇄 · 지휘관 격파 또는 '+(o.pairedSeal?'두 지휘관에게 한 번씩 대응':'같은 대상에게 서약 대응 2회'),p});
   o.safe=p===o.exit;
  }else if(s.prep?.relay===1||p===o.exit)o.safe=p===o.exit;
 }
}
// 열쇠의 소유자와 원정의 운반자는 분리한다. 운반자는 실제 귀환 칸에서만 귀환한다.
export function canRelay(s,u,v){
 const o=s.operation;
 return s.prep?.relay===1&&o?.carrier===u.id&&['cargo','rescue'].includes(o.kind)&&
  o.relayRound!==s.round&&!u.enemy&&u.hp>0&&!v.enemy&&v.hp>0&&!v.acted&&
  dist(pos(u),pos(v))===1&&(!o.safe||blockade(s)==='closed');
}
export function relayCarrier(s,u,v,events){
 if(!canRelay(s,u,v))return;
 const o=s.operation;
 o.relayRound=s.round;
 o.carrier=v.id;
 events.push({kind:'incident',text:v.name+'에게 '+o.thing+' 인계 · '+o.exit+' 귀환',p:pos(v)});
 onSite(s,v,events);
}
export function onFall(s,u,events){
 const o=s.operation;
 if(o?.carrier===u.id){
  if(o.blockade||s.prep?.relay===1)o.safe=false;
  o.carrier=null;o.site=pos(u);events.push({kind:'incident',text:o.thing+' 인계 필요 · '+o.site,p:o.site,
   ...(s.prep?.relay===1?{carrier:null}:{})});
 }
}
function enter(s,events,id,cells,raid){
 const p=cells.find(p=>!at(s,p)&&Number.isFinite(cost(s,p)));
 if(!p)return false;
 const ambush=raid==='lurker';
 const u=s.units[id]={...spawnUnits(true).left,...xy(p),id,actorId:id,form:'blue_rabbit',raid,
  role:ambush?'flank':'rush',name:raidName(raid),move:3,range:1,
  hp:7+s.difficulty*2,maxHp:7+s.difficulty*2,atk:4+s.difficulty,joins:s.round};
 strengthen(s,u);
 events.push({kind:'arrival',id,p,unit:{...u}});
 return true;
}
export function scout(s,events){
 const o=s.operation;o.trap='cleared';
 events.push({kind:'incident',text:o.hide+' 매복 해제 · 복병이 달아났어요.',p:o.hide});
 banter(s,events,'scout');
}
export function checkIncidents(s,events){
 const o=s.operation;if(!o)return;
 if(o.oathBridge&&!s.boardChanges.oathBridge&&blockade(s)==='open'){
  s.boardChanges.oathBridge=o.oathBridge;
  events.push({kind:'incident',text:o.oathBridge+' 덩굴다리 개방',oathBridge:o.oathBridge,p:o.oathBridge});
 }
 for(const w of o.waves){
  if(w.status!=='waiting')continue;
  if(!s.units[w.source].hp||events.some(e=>e.kind==='action'&&e.action==='cut'&&e.target===w.source)){
   w.status='stopped';events.push({kind:'incident',text:w.round+'턴 증원 차단 · '+s.units[w.source].name});
   banter(s,events,'stop');
  }
 }
 if(o.trap==='hidden'&&allies(s).some(u=>dist(pos(u),o.hide)<=1)){
  o.trap=enter(s,events,'lurker',[o.hide,...neighbors(o.hide).filter(p=>p!==o.site&&p!==s.key)],'lurker')?'sprung':'cleared';
  banter(s,events,o.trap==='sprung'?'trap':'scout');
 }
}
export function nextWaves(s,events){
 const o=s.operation;if(!o)return;
 for(const w of o.waves){
  if(w.status!=='waiting')continue;
  if(w.round===s.round+1){
   events.push({kind:'incident',text:w.round+'턴 '+(xy(w.cells[0]).x<s.width/2?'서쪽':'동쪽')+' 증원 · '+s.units[w.source].name+' 저지',p:w.cells[0]});
   banter(s,events,'signal');
  }
  if(w.round===s.round){
   const joined=enter(s,events,'relief'+w.round,w.cells,'runner');
   w.status=joined?'joined':'blocked';
   if(!joined)events.push({kind:'incident',text:'골목 봉쇄 · 지원군이 돌아갑니다.'});
   banter(s,events,joined?'wave':'block');
  }
 }
}
export function outcome(s,events,end=false){
 const o=s.operation;
 const clear=!Object.values(s.units).some(v=>v.enemy&&v.hp);
 if(!o)return clear?'win':null;
 if(o.kind==='boss'){
  const boss=s.units.eclipse||s.units.bell;
  return !boss.hp&&(s.field==='hunt'||(s.field==='river'?s.boardChanges.gate:o.unsealed))?'win':null;
 }
 if(o.kind!=='defend'){
  const carrier=s.units[o.carrier];
  if(s.prep?.relay===1&&(!carrier?.hp||o.safe&&pos(carrier)!==o.exit))return null;
  return o.safe&&blockade(s)!=='closed'||o.carrier&&clear?'win':null;
 }
 if(clear)return 'win';
 if(end){
  o.breach=at(s,o.site)?.enemy?o.breach+1:0;
  if(o.breach>=2)return 'breach';
  if(o.breach){events.push({kind:'incident',text:o.site+' 점령 중 · 다음 적 차례 전에 막으세요.'});banter(s,events,'danger')}
  if(s.round>=(o.turns||4))return fallen(s)>=(o.required||1)?'win':'unopposed';
 }
 return null;
}
