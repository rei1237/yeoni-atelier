import {cost,dist,pos,reach,tile} from './board.js';

export const terrainNames={'.':'평지',h:'고지',r:'덤불',f:'수풀',w:'늪',m:'회복진',v:'덩굴길',x:'끊긴 다리',b:'돌다리','~':'강',g:'수문','#':'울타리',key:'열쇠'};
const topic=(s,p)=>p===s.objective.ground?'key':tile(s,p);
export function explain(s,p,u,route){
 const kind=topic(s,p),next=()=>cost({...s,round:s.round+1},p);
 const price=route&&u?'이동 '+route.cost+' · 잔여 '+(u.move-route.cost):'칸 비용 '+cost(s,p);
 switch(kind){
 case 'm':return '여기서 다음 턴을 맞으면 HP 최대 +3. '+(!u?'지나치면 회복되지 않는다.':u.hp===u.maxHp?'지금은 만피다.':'지금 HP 기준 +'+Math.min(3,u.maxHp-u.hp)+'.');
 case 'h':return !u?'기본 사거리 2 이상만 한 칸 더 닿는다.':u.range<2?'근접 공격의 사거리는 늘지 않는다.':'사거리 '+u.range+' → '+reach(s,u,p)+'. 점선은 늘어난 거리다.';
 case 'r':return '두 칸 이상 거리의 피해 −2, 최소 1. 수풀에선 같은 공격을 피한다.';
 case 'f':return '두 칸 이상 떨어진 공격은 피한다. 바로 옆은 위험하다.';
 case 'w':return '칸 비용 '+cost(s,p)+(route?' · '+price:'')+' · 받는 피해 +1.';
 case 'b':return p===s.gate?'수문이 열렸다. '+price:price+' · 이 돌의 비용은 지금 '+cost(s,p)+', 다음 턴 '+next()+'.';
 case 'key':return '멈추면 '+s.gate+' 수문이 열린다. 돌다리로 돌아가도 된다.';
 case 'g':return s.objective.ground+' 열쇠로 연다. 목표는 적 전멸이다.';
 case 'x':return '지금은 건널 수 없다. 돌다리나 수문을 살펴라.';
 case 'v':return '덩굴이 강을 이었다. '+price;
 }
}
export function terrainLesson(s,ui,read){
 const u=s.units[ui.id],pv=ui.preview;
 if(!u||u.acted||s.result||s.pendingLink||ui.inspect||ui.action||ui.choice||ui.note)return;
 const bridge=pv?.actions.find(a=>a.action==='bridge');
 const stops=ui.stops||{};
 const pointed=pv?.p||ui.hover||ui.cursor;
 let p=pointed;
 if(bridge&&(ui.skills||!explain(s,p,u)))return {kind:'x',p:bridge.to,line:'기술에서 덩굴길을 고르면 강을 건넌다. 돌다리도 열려 있다.'};
 if(ui.skills)return;
 if(!pv&&!stops[p]){
  const list=Object.keys(stops);
  p=['key','m','h','r','f','w','b','v'].filter(k=>!read.includes(k)&&!(k==='h'&&u.range<2))
   .map(k=>list.find(q=>topic(s,q)===k)).find(Boolean);
 }
 if(!p)return;
 const line=explain(s,p,u,pv||stops[p]);
 if(line)return {kind:topic(s,p),p,line};
}
export function extraRange(s,u,p){
 if(!p||!u||reach(s,u,p)===u.range)return;
 return Object.fromEntries(Object.keys(s.board).filter(q=>dist(p,q)===u.range+1).map(q=>[q,true]));
}
// 기록에 남은 실제 효과만 읽는다. 되감기·재도전은 엔진이 복원한 history를 따른다.
export function terrainEffects(s,events){
 const rows=[];
 for(const e of events){
  const u=s.units[e.id];
  if(e.terrain&&e.kind==='heal')rows.push([e.p,u.name+' HP +'+e.amount]);
  if(e.kind==='gate')rows.push([s.gate,'열쇠로 수문 개방 · 통행 가능']);
  if(e.kind==='action'&&e.action==='bridge')rows.push([s.bridge,'덩굴길 완성 · 통행 가능']);
  if(e.kind==='miss'&&e.dodge&&u?.enemy)rows.push([e.p,'수풀에서 원거리 공격 회피']);
 }
 return rows;
}
