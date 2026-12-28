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
export function missionText(s){
 const op=s.operation;
 if(!op)return '적 전멸';
 const {kind,site,thing,carrier}=op;
 if(kind==='boss')return s.field==='river'?'수문 열기 · 청토끼 격파':s.field==='hunt'?'검은 호랑이의 시험':'봉인 해제 · 흑월 격파';
 if(op.turns)return (thing==='오븐'?'제과점 입구':thing)+' 방어 · '+Math.min(s.round,op.turns)+'/'+op.turns+'턴 · 격파 '+fallen(s)+'/'+op.required;
 if(kind==='defend')return (thing==='오븐'?'제과점 입구':thing)+' 방어 · '+Math.min(s.round,4)+'/4턴'+(!Object.values(s.units).some(u=>u.enemy&&!u.hp)?' · 1명 격파 필요':'');
 if(carrier)return s.units[carrier].name+' → 귀환 지점';
 return thing+(kind==='rescue'?' 구출':' 수송');
}
export function objectiveTip(s){
 const op=s.operation;
 if(!op)return '적을 모두 물리치세요.';
 if(op.turns)return op.turns+'턴 동안 입구를 지키고 '+op.required+'명 이상 격파하세요. 신호수를 막으면 양쪽 증원을 끊을 수 있어요. 입구를 두 턴 내주면 실패합니다.';
 if(op.kind==='defend')return '4턴 동안 입구를 지키고 적을 한 명 이상 물리치세요. 전멸시키면 바로 승리해요. 적이 입구에서 두 턴을 마치면 실패합니다.';
 if(op.kind==='boss'){
  if(s.field==='river')return s.boardChanges.gate?'수문 개방 완료 · 청토끼를 물리치세요.':'열쇠로 수문을 열고 청토끼를 물리치세요.';
  if(s.field==='hunt')return '검은 호랑이를 이겨 봉인을 함께 지킬 힘을 증명하세요.';
  return (op.unsealed?'봉인 해제 완료':'봉인 칸에 도착해 봉인 해제')+' · 흑월을 물리치세요.';
 }
 return (op.carrier?op.thing+' 동행 중':op.thing+(op.kind==='rescue'?' 구출':' 확보'))+' → 귀환 지점으로 이동. 호위 중 적이 전멸해도 성공합니다.';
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
export function prepareOperation(s){
 const kind=assignment(s.field),n=episode(s.field).number;
 const cx=s.width/2-1,cy=s.height/2-1;
 const point=(dx,dy)=>coord(cx+dx,cy+dy);
 const wide=s.prep.front===1;
 if(wide)flanks(s,point);
 const ground=reachableGround(s),side=n%2?1:-1;
 const site=nearest(ground,kind==='defend'?point(0,6):point(-side*(wide&&kind!=='boss'?5:2),0));
 const path=ground.filter(p=>p!==site);
 const bushes=path.filter(p=>'rf'.includes(tile(s,p))&&dist(p,s.setup[0])>2);
 const hide=n===1?null:nearest(bushes.length?bushes:path,n===2&&!wide?'H10':point(side*3,1));
 const waves=(kind==='boss'?[3,5]:wide?[3,4]:[3]).map((round,i)=>{
  const source=i?(wide?'wing'+(side>0?2:3):'hand'):s.units.bell?.role==='sentry'?'bell':'right';
  const target=point((i?-side:side)*(s.width/2-2),i?-2:1);
  const cells=path.filter(p=>p!==hide).sort((a,b)=>dist(a,target)-dist(b,target)||a.localeCompare(b)).slice(0,3);
  return {round,source,cells,status:'waiting'};
 });
 const op=s.operation={version:1,kind,n,site,thing:subject(n,kind)||'',exit:s.setup[3],carrier:null,
  breach:0,unsealed:false,hide,trap:hide?'hidden':'none',waves,spoken:[]};
 if(wide&&kind==='defend'){op.turns=6;op.required=3+s.difficulty}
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
  events.push({kind:'incident',text:o.thing+' 확보 · '+o.exit+' 귀환',p});banter(s,events,o.kind);
 }
 if(o.carrier===u.id&&p===o.exit)o.safe=true;
}
export function onFall(s,u,events){
 const o=s.operation;
 if(o?.carrier===u.id){
  o.carrier=null;o.site=pos(u);events.push({kind:'incident',text:o.thing+' 인계 필요 · '+o.site,p:o.site});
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
 if(o.kind!=='defend')return o.safe||o.carrier&&clear?'win':null;
 if(clear)return 'win';
 if(end){
  o.breach=at(s,o.site)?.enemy?o.breach+1:0;
  if(o.breach>=2)return 'breach';
  if(o.breach){events.push({kind:'incident',text:o.site+' 점령 중 · 다음 적 차례 전에 막으세요.'});banter(s,events,'danger')}
  if(s.round>=(o.turns||4))return fallen(s)>=(o.required||1)?'win':'unopposed';
 }
 return null;
}
