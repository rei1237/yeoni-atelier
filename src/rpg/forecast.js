import {eclipseGuard} from './oath-phases.js';
import {vitality} from './vitals.js';
import {names} from './actions.js';
import {pos,tile} from './board.js';
import {support} from './bonds.js';
import {exposure} from './exposure.js';
import {raider,attackStyle,tactics} from './raiders.js';
import {splash} from './techniques.js';
import {terrainNames} from './terrain-guide.js';
import {glyph} from './glyph.js';

// 확정 전에는 회심이 일어나지 않은 결과를 쓴다. 적의 예고는 즉시 반격과 구분한다.
function wing(u,hp,terrain,note,face,risk=false,afterCost=u.hp){
 const side=u.enemy?'foe-side':'ally-side';
 return '<div class="combatant '+side+(risk?' in-danger':'')+'">'+
  '<div class="battle-bust" aria-hidden="true">'+face(u)+'</div>'+
  '<div class="silk"><strong>'+u.name+'</strong><span>'+terrain+'</span></div>'+
  '<div class="vital"><span>HP</span> '+u.hp+' <i>→</i> <b>'+hp+'</b></div>'+
  vitality(u,'remaining',hp,afterCost)+
  '<div class="battle-note">'+note+'</div></div>';
}
function strikePicker(a,pv,target){
 if(!['attack','secret'].includes(a.action)&&!Object.hasOwn(tactics,a.action))return '';
 const find=kind=>pv.actions.find(x=>x.target===target.id&&x.action===kind);
 const base=find('attack'),secret=find('secret'),weak=raider(target)?.weak;
 const options=base?[base]:[];
 if(base&&weak)for(const key of Object.keys(tactics))options.push(attackStyle(base,target,key));
 if(secret)options.push(secret);
 if(options.length<2)return '';
 return '<div class="strike-picker" role="group" aria-label="공격 방식">'+options.map(v=>{
  const hot=weak===v.action;
  const label=v.secret?'필살기':v.action==='attack'?'일반':names[v.action];
  return '<button data-op="strike:'+v.action+'" aria-pressed="'+(v.action===a.action)+'" class="'+(hot?'weakness':v.secret?'sacred':'')+'">'+
   label+' <b>'+(v.secret?'HP −'+v.secret.cost:v.chance.amount[0])+'</b>'+(hot?'<em>약점</em>':'')+'</button>';
 }).join('')+'</div>';
}
function specialEffect(art,right){
 if(art.job==='yeoni')return art.hits.length+'명 타격 · 총 피해 '+art.hits.reduce((sum,h)=>sum+h.amount,0);
 if(art.job==='neo')return right.hp?'피해 3배 · 이동 봉쇄':'피해 3배 · 격파';
 if(art.job==='yun')return '아군 '+art.shields.length+'명 · 보호막 +6';
 return art.heals.length?'동료 '+art.heals.length+'명 · 총 회복 '+art.heals.reduce((sum,h)=>sum+h.amount,0):'동료 모두 최대 HP';
}
export function combatForecast(id,a,pv,after,face){
 const st=pv.state,actor=st.units[id],target=st.units[a.target],left=after.units[id],right=after.units[a.target];
 const {loss,remaining,lethal}=exposure(after,pos(left),left);
 const intent=after.intents.find(i=>i.id===target.id),threat=intent?.hits.find(h=>h.p===pos(left));
 const art=a.secret;
 const [damage,crit]=a.chance.amount;
 const bonus=support(st,actor),adjacent=splash(st,a.action,target);
 const note=lethal?'이탈 위험':art?'소모 HP −'+art.cost: a.chance.F?'회심 '+a.chance.F+'% · 피해 '+crit:'명중 100%';
 const enemy=!right.hp?'격파':threat?(intent.retargeted?'재조준':'공격 예고')+' · '+(threat.loss??threat.amount):
  intent?.hits.length?'다른 칸 조준':right.bound?'이동 봉쇄':intent?.route.length?'이동 '+intent.route.length+'칸':'대기';
 const middle='<div class="combat-flow"><strong>'+(art?art.name:names[a.action])+'</strong>'+
  '<div class="outgoing">피해 <b>'+Math.min(target.hp,damage)+'</b> →</div>'+
  (st.prep?.counter===1?'<div class="riposte">← 반격 <b>'+(after.counter?after.counter.amount:'없음')+'</b></div>':'')+
  '<div class="incoming">← 적 턴 <b>'+loss+'</b></div></div>';
 const wings=wing(actor,remaining,terrainNames[tile(st,pos(actor))],note,face,lethal,left.hp)+middle+
  wing(target,right.hp,terrainNames[tile(st,pos(target))],enemy,face);
 const splashTotal=adjacent.reduce((sum,u)=>sum+u.hp-after.units[u.id].hp,0);
 const areaNote=st.prep?.deck?.version===1?'주변 총 피해 '+splashTotal:'주변 '+adjacent.length+'명 · 각 −'+Math.max(1,Math.floor(damage/2));
 const info=[threat?.counter?'적 턴에 '+actor.name+' 반격 '+threat.counter.amount:'',target.id==='eclipse'&&eclipseGuard(st)?'호위 · 피해 절반':'',art?specialEffect(art,right):'',adjacent.length?areaNote:'',
  !art&&bonus?'인연 '+bonus:'',after.pendingLink?'연계 이동 가능':'',left.shield&&!art?'보호막 '+left.shield:'',
  !art&&!bonus&&!adjacent.length?'이동 비용 '+pv.cost:''].filter(Boolean);
 const hint=strikePicker(a,pv,target)+'<div class="effect-caption">'+(art?glyph('secret'):'')+info.join(' · ')+'</div>';
 return {wings,hint};
}
