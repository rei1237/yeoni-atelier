// 게임 오리지널 방어전. 전투 수치와 기물 가격은 임시값이다.
import {emit} from './state.js';

export const DEFENSE = Object.freeze({rows:6, count:9, integrity:5, stepMs:1500, startMs:120000, supportMs:2000, supportPower:3, reward:300});
export const LANE_NAMES = ['왼쪽','가운데','오른쪽'];
export const DEFENSE_ITEMS = Object.freeze({
  barrier:{name:'달빛 방책',price:900,width:1,height:1,art:'bamboo',power:2,range:1},
  lantern:{name:'수호 등불',price:1500,width:1,height:1,art:'moon_lamp',power:2,range:2},
  bell:{name:'경계 종',price:2200,width:1,height:1,art:'silver_bell',power:3,range:2},
});
export const laneOf = x => x<4 ? 0 : x<8 ? 1 : 2;
// 증축된 정원도 실제 대문에서 입구까지의 거리를 여섯 줄에 대응시킨다.
export function defenseRow(y, level=0){
  const gate = 7 + 2*level;
  return Math.max(0,Math.min(DEFENSE.rows-1,Math.round((gate-y)*(DEFENSE.rows-1)/(gate-2))));
}
export function defenseTowers(state,items=state.outdoor?.items||[]){
  return items.filter(i=>i.x!=null && i.y!=null && DEFENSE_ITEMS[i.id]).map(i=>({
    id:i.id, lane:laneOf(i.x), row:defenseRow(i.y,state.outdoor?.level||0), ...DEFENSE_ITEMS[i.id],
  }));
}
export const inDefenseRange = (tower, lane, row) => Math.abs(lane-tower.lane)+Math.abs(row-tower.row)<=tower.range;
export function defensePower(state,lane){
  return defenseTowers(state).filter(i=>i.lane===lane).reduce((n,i)=>n+i.power,0);
}
export const defenseEligible = state => state.calendar?.freePlay || (state.hostbar?.open && state.debt>0 && state.repaidTotal>0);

// 카페를 열 때 선택한 한 차례만 진행한다. 연습으로는 금화나 완수 기록이 생기지 않는다.
export function watchPlan(state){
 const practice=!(state.day%3===0&&defenseEligible(state));
 return {practice,startMs:practice?15000:DEFENSE.startMs};
}
function finish(state, d, won){
  d.done=true;
  d.won=won;
  const key=`defense:${state.shift.id}`;
  if(won && !state.shift.gardenWatch?.practice && !state.ledger.rewards[key]){
    state.ledger.rewards[key]={gold:DEFENSE.reward};
    state.gold+=DEFENSE.reward;
    d.reward=DEFENSE.reward;
  }
  emit('defenseEnd',{won});
}
function frontEnemy(enemies, canReach){
  let target=null;
  for(const enemy of enemies){
    if(enemy.hp>0 && canReach(enemy) && (!target || enemy.row>target.row)) target=enemy;
  }
  return target;
}
export const incomingLane=(day,n)=>(n+Math.floor(day/3))%LANE_NAMES.length;
export function stepDefense(state){
  const sh=state.shift;
  if(!sh)return;
  if(!sh.defense && sh.gardenWatch && sh.elapsedMs>=sh.gardenWatch.startMs){
    sh.defense={version:2,integrity:DEFENSE.integrity,enemies:[],spawned:0,defeated:0,nextAt:sh.elapsedMs+DEFENSE.stepMs,done:false};
    emit('defenseStart');
  }
  const d=sh.defense;
  if(!d || d.done)return;
  if(d.version!==2){d.done=true;d.won=false;return;}
  if(sh.elapsedMs<d.nextAt)return;
  const towers=defenseTowers(state);
  while(!d.done && sh.elapsedMs>=d.nextAt){
    d.step=(d.step||0)+1;
    if(d.spawned<DEFENSE.count && d.step%3===1){
      const n=d.spawned++;
      d.enemies.push({id:n,lane:incomingLane(sh.day,n),row:0,hp:6+Math.floor(n/3)*2});
    }
    for(const tower of towers){
      const target=frontEnemy(d.enemies,e=>inDefenseRange(tower,e.lane,e.row));
      if(target)target.hp-=tower.power;
    }
    for(let i=d.enemies.length-1;i>=0;i--){
      const e=d.enemies[i];
      if(e.hp<=0){d.enemies.splice(i,1);d.defeated++;continue;}
      e.row++;
      if(e.row>=DEFENSE.rows){d.enemies.splice(i,1);d.integrity--;}
    }
    if(d.integrity<=0)finish(state,d,false);
    else if(d.spawned===DEFENSE.count && !d.enemies.length)finish(state,d,true);
    d.nextAt+=DEFENSE.stepMs;
  }
}
export function repel(state,lane){
  const d=state.shift?.defense;
  if(state.mode!=='shift'||!d||d.done||d.version!==2)return {ok:false,reason:'진행 중인 방어전이 없어요'};
  if(!Number.isInteger(lane)||lane<0||lane>=LANE_NAMES.length)return {ok:false,reason:'지원할 길을 골라 주세요'};
  if(state.shift.elapsedMs<(d.tapAt||0))return {ok:false,reason:'지원 준비 중이에요'};
  const target=frontEnemy(d.enemies,e=>e.lane===lane);
  if(!target)return {ok:false,reason:'이 길에는 용역이 없어요'};
  d.tapAt=state.shift.elapsedMs+DEFENSE.supportMs;
  target.hp-=DEFENSE.supportPower;
  if(target.hp<=0){
    d.enemies.splice(d.enemies.indexOf(target),1);
    d.defeated++;
    if(d.spawned===DEFENSE.count && !d.enemies.length)finish(state,d,true);
  }
  return {ok:true};
}
