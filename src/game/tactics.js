import {nextId} from './state.js';
import {claimVillageBonus} from './village-bonus.js';
import {hunterUnlocked} from './hunt-cast.js';
import {nextRandom} from '../core/rng.js';
import {invasion,CLOCK,DIRECTIONS,ENEMIES,MAPS,PIECES,MAX_RANK,stats,isHero,distance,terrain,scheduleFor,upgradeCost,rewardBase,firstBonus} from '../data/tactics.js';

const ok={ok:true};
const no=reason=>({ok:false,reason});
const own=(obj,id)=>Object.hasOwn(obj,id);
export function available(state,id,practice=false){
  if(!own(PIECES,id))return false;
  if(practice&&state.meta.devData)return true;
  if(['yun','museong','moka'].includes(id))return !!state.roster[id]&&(state.roster[id].usableFrom??1)<=state.day;
  if(id==='yeoni')return hunterUnlocked(state,'yeoni_pig');
  if(id==='seohanbi')return hunterUnlocked(state,'seohanbi')&&(state.roster[id].usableFrom??1)<=state.day;
  return true;
}
export function createBattle(state,level,map,practice=false){
  const training=structuredClone(state.defenseProgress?.training||{});
  const seed=(nextRandom(state.rng)*4294967296)|0, rng={seed};
  return {relief:level>=16,chapter:invasion(state),runId:nextId(state,'tactic'),map,level,practice,seed,training,phase:'ready',speed:1,paused:false,dp:CLOCK.dp,gate:6,
    turn:0,clock:0,serial:0,nextSpawn:0,wave:1,units:[],enemies:[],shots:[],summons:[],effects:[],
    costUses:{},returnAt:{},roster:Object.keys(PIECES).filter(id=>available(state,id,practice)),schedule:scheduleFor(level,map,()=>nextRandom(rng)),
    metrics:{kills:0,leaks:0,healed:0,absorbed:0,blockTicks:0,overflows:0},settings:{intensity:1,volume:.25,shake:true,flash:true,...state.defenseProgress?.settings}};
}
export const deployCost=(b,id)=>PIECES[id].cost+(isHero(id)?Math.min(CLOCK.surchargeCap,(b.costUses[id]||0)*CLOCK.surcharge):0);
export function canDeploy(b,id,x,y){
  if(!b||!['ready','fighting'].includes(b.phase)||b.paused)return no('전투를 재개한 뒤 배치해 주세요.');
  if(!b.roster.includes(id))return no('아직 편성할 수 없어요.');
  if(terrain(b.map,x,y)!==PIECES[id].tile)return no(PIECES[id].tile==='high'?'금빛 고지에 배치해 주세요.':'길 위에 배치해 주세요.');
  if(b.units.some(u=>u.x===x&&u.y===y)||b.enemies.some(e=>e.x===x&&e.y===y))return no('이미 점유한 칸이에요.');
  if(isHero(id)&&b.units.some(u=>u.id===id))return no('이미 배치한 동료예요.');
  if((b.returnAt[id]||0)>b.turn)return no('재배치 준비 중이에요.');
  return b.dp>=deployCost(b,id)?ok:no('배치 포인트가 부족해요.');
}
export function covers(from,to,r,dir,omni=false){
  if(distance(from,to)>r)return false;
  const [dx,dy]=DIRECTIONS[dir]||DIRECTIONS.north;
  return omni||(to.x-from.x)*dx+(to.y-from.y)*dy>=0;
}
const point=o=>({x:o.x,y:o.y});
function fx(b,kind,at,from=at){b.effects.push({kind,turn:b.turn,at:point(at),from:point(from)});if(b.effects.length>CLOCK.effectCap)b.effects.shift();}
function release(b,u){
  for(const e of b.enemies)if(e.blockedBy===u.uid)e.blockedBy=null;
  b.units=b.units.filter(a=>a.uid!==u.uid);
  if(isHero(u.id))b.returnAt[u.id]=b.turn+CLOCK.cooldown;
}
function unitDamage(b,u,amount){
  if(u.guardUntil>b.turn){const before=amount;amount=Math.ceil(amount*.5);b.metrics.absorbed+=before-amount;}
  const shield=Math.min(u.shield||0,amount);u.shield-=shield;amount-=shield;
  b.metrics.absorbed+=shield+Math.min(u.hp,amount)*(u.block?1:0);
  u.hp-=amount;u.hitAt=b.turn;
  if(u.hp<=0){
    if(isHero(u.id)&&b.settings.intensity){
      fx(b,'defeated',u);Object.assign(b.effects.at(-1),{id:u.id,dir:u.dir});
    }
    release(b,u);
  }
}
function restore(b,u,amount){
  const healed=Math.min(u.maxHp-u.hp,amount);u.hp+=healed;b.metrics.healed+=healed;
  if(healed)fx(b,'heal',u);
}
function spawn(b,s){
  const p=ENEMIES[s.id],route=MAPS[b.map].routes[s.lane],index=s.index||0;
  // 기존 저장은 전투 도중 적 성장 곡선이 달라지지 않는다.
  const depth=b.relief?15+(b.level-16)*.76:b.level-1;
  const hp=Math.ceil(p.hp*(1+depth*.078)*(s.elite?1.45:1));
  b.enemies.push({uid:++b.serial,id:s.id,lane:s.lane,index,...point(route[index]),hp,maxHp:hp,elite:!!s.elite,
    nextMove:b.turn+p.move,nextAttack:b.turn+14,slowUntil:0,stunUntil:0,nextPattern:b.turn+40,dir:1});
}
function targets(b,u,range){
  const ordered=b.enemies.filter(e=>e.hp>0&&(e.blockedBy===u.uid||covers(u,e,range,u.dir,!isHero(u.id))));
  const left=e=>MAPS[b.map].routes[e.lane].length-e.index;
  const danger=e=>!!(ENEMIES[e.id].reach||ENEMIES[e.id].boss||e.elite);
  return ordered.sort((a,c)=>(u.id==='luna'?Number(danger(c))-Number(danger(a)):0)||left(a)-left(c)||a.uid-c.uid);
}
function shoot(b,u,e,p,skill=false){
  const vortex=u.id==='museong'&&skill,splash=u.id==='neo'||vortex,melee=u.id==='seohanbi'||u.id==='yun',power=p.power*(skill?2:1);
  const flight=melee?0:Math.max(1,Math.ceil(distance(u,e)*.9));
  const shot={source:u.uid,kind:u.id==='museong'?'feather':splash?'moon':melee?'slash':u.id==='bell'?'bell':'bolt',target:e.uid,
    from:point(u),to:point(e),start:b.turn,at:b.turn+flight,power,radius:splash?(p.radius||1):0,
    slow:Math.min(24,(p.slow||0)+(u.id==='bell'?9:0)),stun:vortex?10:splash&&skill?5:0};
  u.attackAt=b.turn;
  if(flight)b.shots.push(shot);else impact(b,shot);
}
function impact(b,s){
  const targets=s.radius?b.enemies.filter(e=>distance(e,s.to)<=s.radius):b.enemies.filter(e=>e.uid===s.target);
  for(const e of targets){
    if(e.hp<=0)continue;
    e.hp-=s.power;e.hitAt=b.turn;
    const boss=ENEMIES[e.id].boss;
    if(s.slow)e.slowUntil=Math.max(e.slowUntil,b.turn+(boss?Math.ceil(s.slow/2):s.slow));
    if(s.stun&&!boss)e.stunUntil=Math.max(e.stunUntil,b.turn+s.stun);
  }
  if(s.radius||targets.length)fx(b,s.kind,s.to,s.from);
}
function skill(b,u){
  if(b.phase!=='fighting'||b.paused||!u?.stats.skill||u.skillAt>b.turn)return no('기술이 준비되지 않았어요.');
  const p=u.stats,foes=targets(b,u,p.range+1);
  if(u.id==='seohanbi'){u.shield=Math.min(22,u.shield+16);u.guardUntil=b.turn+22;fx(b,'guard',u);}
  else if(u.id==='yun'){
    for(const ally of b.units)if(distance(ally,u)<=1){
      ally.shield=Math.min(24,(ally.shield||0)+12);
      fx(b,'guard',ally);
    }
  }else if(u.id==='moka'){
    const group=b.units.filter(a=>a.uid!==u.uid&&a.stats.skill&&a.skillAt>b.turn&&covers(u,a,p.range,u.dir));
    if(!group.length)return no('범위 안에 기술을 준비 중인 동료가 없어요.');
    for(const ally of group){
      ally.skillAt=Math.max(b.turn,ally.skillAt-30);
      fx(b,'beat',ally,u);
    }
  }else if(u.id==='yeoni'){
    const allies=b.units.filter(a=>covers(u,a,p.range,u.dir)&&a.hp<a.maxHp);
    if(!allies.length&&!foes.length)return no('기술 범위에 대상이 없어요.');
    for(const a of allies)restore(b,a,p.heal*2);
    for(const e of foes)e.slowUntil=Math.max(e.slowUntil,b.turn+(ENEMIES[e.id].boss?10:20));
    fx(b,'heal',u);
  }else {if(!foes.length)return no('기술 범위에 적이 없어요.');shoot(b,u,foes[0],p,true);}
  u.castAt=b.turn;u.skillAt=b.turn+80;
  return ok;
}
function act(b,u){
  if(u.auto&&u.skillAt<=b.turn)skill(b,u);
  if(b.turn<u.nextAttack)return;
  const p=u.stats;
  if(p.heal){
    const wounded=b.units.filter(a=>a.hp<a.maxHp&&covers(u,a,p.range,u.dir)).sort((a,c)=>a.hp/a.maxHp-c.hp/c.maxHp||a.uid-c.uid)[0];
    if(wounded){restore(b,wounded,p.heal);u.attackAt=b.turn;u.nextAttack=b.turn+p.every;return;}
  }
  if(!p.power)return;
  const e=targets(b,u,p.range)[0];if(!e)return;
  shoot(b,u,e,p);u.nextAttack=b.turn+p.every;
}
function retireEnemies(b){
  for(const e of b.enemies.filter(e=>e.hp<=0)){
    if(b.settings.intensity){
      fx(b,'fall',e);
      Object.assign(b.effects.at(-1),{id:e.id,dir:e.dir});
    }
    b.metrics.kills++;
    if(e.id==='splitter')for(let n=0;n<3;n++)b.summons.push({at:b.turn+2+n*3,id:'runner',lane:e.lane,index:e.index});
  }
  b.enemies=b.enemies.filter(e=>e.hp>0);
}
function enemyAttack(b,e,u){
  const p=ENEMIES[e.id];
  if(b.turn<e.nextAttack)return;
  e.nextAttack=b.turn+(p.reach?24:13);e.attackAt=b.turn;e.attackDir=Math.sign(u.x-e.x)||e.dir;
  const power=Math.ceil(p.power*(1+.035*(b.level-1)));
  if(p.reach){
    for(let i=0;i<(e.id==='gunner'?3:1);i++)b.shots.push({hostile:true,kind:'acid',burst:e.id==='gunner',from:point(e),to:point(u),start:b.turn,at:b.turn+3+i,target:u.uid,power});
  }else {unitDamage(b,u,power);fx(b,'hit',u,e);}
}
export function chargeArea(b,e){
  const path=MAPS[b.map].routes[e.lane].slice(e.index,e.index+3);
  return cell=>path.some(c=>distance(cell,c)<=1);
}
function stepEnemy(b,e){
  const spec=ENEMIES[e.id],route=MAPS[b.map].routes[e.lane];
  if(e.stunUntil>b.turn)return;
  if(spec.boss&&e.nextPattern<=b.turn){
    e.windup=b.turn+15;fx(b,'warn',e);e.nextPattern=b.turn+85;return;
  }
  if(e.windup>b.turn)return;
  if(e.windup===b.turn){
    const danger=chargeArea(b,e);
    for(const u of [...b.units])if(danger(u))unitDamage(b,u,10+Math.floor(b.level/2));
    e.nextMove=b.turn+18;e.attackAt=b.turn-4;e.attackDir=e.dir;e.windup=0;fx(b,'shock',e);return;
  }
  const block=b.units.find(u=>u.uid===e.blockedBy);
  if(block){b.metrics.blockTicks++;enemyAttack(b,e,block);return;}
  if(spec.reach){
    const target=b.units.filter(u=>distance(e,u)<=spec.reach).sort((a,c)=>Number(isHero(c.id))-Number(isHero(a.id))||a.hp-c.hp||a.uid-c.uid)[0];
    if(target)enemyAttack(b,e,target);
  }
  if(e.nextMove>b.turn)return;
  e.nextMove=b.turn+spec.move+(e.slowUntil>b.turn?5:0);
  const next=route[e.index+1];
  if(!next){e.leaked=true;b.metrics.leaks++;b.metrics.lastLeak={lane:e.lane,id:e.id};b.gate=Math.max(0,b.gate-(spec.boss?3:1));fx(b,'leak',e);return;}
  const guard=b.units.find(u=>u.block&&distance(u,next)===0);
  if(guard){
    if(b.enemies.filter(a=>a.blockedBy===guard.uid).length<guard.block){e.blockedBy=guard.uid;enemyAttack(b,e,guard);return;}
    b.metrics.overflows++;fx(b,'overflow',e);
  }
  e.from=point(e);e.moved=b.turn;e.dir=Math.sign(next.x-e.x)||e.dir;
  Object.assign(e,next);e.index++;
}
export function stepBattle(b){
  b.turn++;b.effects=b.effects.filter(f=>b.turn-f.turn<6);
  if(b.turn%CLOCK.recover===0)b.dp=Math.min(CLOCK.maxDp,b.dp+1);
  while(b.nextSpawn<b.schedule.length&&b.schedule[b.nextSpawn].at<=b.turn&&b.enemies.length<CLOCK.enemyCap){
    const s=b.schedule[b.nextSpawn++];spawn(b,s);b.wave=s.wave;
  }
  while(b.summons.length&&b.summons[0].at<=b.turn&&b.enemies.length<CLOCK.enemyCap)spawn(b,b.summons.shift());
  for(const s of b.shots.filter(s=>s.at<=b.turn)){
    if(!s.hostile)impact(b,s);
    else {const u=b.units.find(u=>u.uid===s.target);if(u){unitDamage(b,u,s.power);fx(b,'hit',u);}}
  }
  b.shots=b.shots.filter(s=>s.at>b.turn);
  for(const u of b.units)act(b,u);
  retireEnemies(b);
  for(const e of b.enemies)stepEnemy(b,e);
  b.enemies=b.enemies.filter(e=>!e.leaked);
  if(!b.gate||(!b.enemies.length&&!b.summons.length&&b.nextSpawn===b.schedule.length)){b.phase='result';b.won=b.gate>0;}
}
export function advanceBattle(b,ms){
  if(b.phase!=='fighting'||b.paused||!Number.isFinite(ms)||ms<0)return;
  b.clock+=Math.round(ms*b.speed);
  while(b.clock>=CLOCK.step&&b.phase==='fighting'){b.clock-=CLOCK.step;stepBattle(b);}
}
function settle(state,b){
  const key='tactics:'+b.runId;
  if(state.ledger.rewards[key])return {ok:true,receipt:state.ledger.rewards[key],duplicate:true};
  if(b.phase!=='result')return no('전투가 끝난 뒤 정산해요.');
  const progress=state.defenseProgress,pay=b.won&&!b.practice;
  const base=pay?rewardBase(b.level):0,first=pay&&!progress.clears[b.level]?firstBonus(b.level):0;
  const village=pay?claimVillageBonus(state,'defense',b):null;
  const merit=Math.floor(base*.15*b.gate/6),gold=base+first+merit+(village?.amount||0);
  const receipt={sessionId:state.activity.id,runId:b.runId,level:b.level,map:b.map,won:b.won,practice:b.practice,base,first,merit,gold,gate:b.gate,turn:b.turn,metrics:{...b.metrics}};
  if(village)receipt.village=village;
  if(pay){progress.clears[b.level]=true;progress.highest=Math.max(progress.highest,b.level);state.gold+=gold;}
  if(!b.practice)state.ledger.rewards[key]=receipt;
  b.receipt=receipt;return {ok:true,receipt};
}
export function tacticsCommand(state,c){
  const a=state.activity;
  if(!a||a.kind!=='defense'||c.sessionId!==a.id)return no('현재 방어전을 다시 열어 주세요.');
  const progress=state.defenseProgress??={};
  progress.highest??=0;progress.clears??={};progress.training??={};
  const b=a.battle;
  const op=c.type.slice(8);
  if(op==='prepare'){
    if(b&&b.phase!=='result')return no('이미 준비 중인 방어전이에요.');
    if(!own(MAPS,c.map)||!Number.isInteger(c.level)||c.level<1||c.level>20)return no('전장과 레벨을 확인해 주세요.');
    const practice=c.practice===true&&state.meta.devData;
    if(!practice&&c.level>progress.highest+1)return no('이전 방어 레벨을 먼저 클리어해 주세요.');
    a.battle=createBattle(state,c.level,c.map,practice);return ok;
  }
  if(op==='settle'&&c.runId){
    const prior=state.ledger.rewards['tactics:'+c.runId];
    if(prior?.sessionId===a.id)return {ok:true,duplicate:true,receipt:prior};
  }
  if(!b||c.runId!==b.runId)return no('현재 전투를 다시 확인해 주세요.');
  if(op==='settings'){
    const s=c.settings||{};
    if(![0,.5,1].includes(s.intensity)||!Number.isFinite(s.volume)||s.volume<0||s.volume>1)return no('연출 설정을 확인해 주세요.');
    progress.settings=b.settings={intensity:s.intensity,volume:s.volume,shake:!!s.shake,flash:!!s.flash};return ok;
  }
  if(op==='upgrade'||op==='specialize'){
    if(!isHero(c.id)||!b.roster.includes(c.id)||b.phase!=='ready'||b.units.length||b.practice)return no('배치하기 전 편성 화면에서 훈련해 주세요.');
    const row=progress.training[c.id]||{rank:0,branch:0};
    if(op==='specialize'){
      if(![0,1].includes(c.branch))return no('훈련 방향을 골라 주세요.');
      row.branch=c.branch;
    }else{
      const key='tactics-upgrade:'+c.id+':'+c.rank;
      if(state.ledger.consumes[key])return {ok:true,duplicate:true};
      if(!Number.isInteger(c.rank)||c.rank!==row.rank+1||row.rank>=MAX_RANK)return no('훈련 단계를 확인해 주세요.');
      const cost=upgradeCost(row.rank);if(state.gold<cost)return no('훈련 비용이 부족해요.');
      state.gold-=cost;row.rank++;state.ledger.consumes[key]={cost,rank:row.rank};
    }
    progress.training[c.id]=row;b.training[c.id]={...row};return ok;
  }
  if(op==='settle')return settle(state,b);
  if(op==='tick'){
    if(b.phase==='fighting'&&!b.paused){advanceBattle(b,Math.min(300,Math.max(0,c.ms)));if(b.phase==='result')return settle(state,b);}
    return ok;
  }
  if(op==='launch'&&b.phase==='ready'){b.phase='fighting';b.paused=false;return ok;}
  if(op==='pause'&&b.phase!=='result'){b.paused=!!c.on;return ok;}
  if(op==='speed'&&[1,2].includes(c.speed)){b.speed=c.speed;return ok;}
  if(b.paused||b.phase==='result')return no('현재 조작할 수 없어요.');
  if(op==='order'){
    if(b.phase!=='fighting'||b.orderWave===b.wave)return no('다음 무리가 올 때 다시 쓸 수 있어요.');
    if(c.order==='bell'){
      if(!b.enemies.length)return no('적이 나타난 뒤 종을 울리세요.');
      for(const e of b.enemies){
        const span=ENEMIES[e.id].boss?10:25;
        e.stunUntil=Math.max(e.stunUntil,b.turn+span);
        if(e.windup>b.turn)e.windup+=span;
        if(ENEMIES[e.id].boss)e.nextPattern+=span;
        fx(b,'bell',e);
      }
    }else if(c.order==='supply'){
      if(b.dp>=CLOCK.maxDp)return no('배치 포인트가 가득 찼어요.');
      b.dp=Math.min(CLOCK.maxDp,b.dp+5);
    }else return no('지휘 방법을 선택하세요.');
    b.orderWave=b.wave;b.order=c.order;return ok;
  }
  if(op==='place'){
    const check=canDeploy(b,c.id,c.x,c.y);if(!check.ok)return check;
    if(!own(DIRECTIONS,c.dir))return no('배치 방향을 골라 주세요.');
    const p=stats(c.id,b.training[c.id]),paid=deployCost(b,c.id);
    b.dp-=paid;b.costUses[c.id]=(b.costUses[c.id]||0)+1;
    b.units.push({uid:++b.serial,id:c.id,x:c.x,y:c.y,dir:c.dir,paid,hp:p.hp,maxHp:p.hp,shield:0,block:p.block,stats:p,nextAttack:b.turn+1,skillAt:b.turn+20,auto:false});
    fx(b,'place',c);return ok;
  }
  const u=b.units.find(a=>a.uid===c.uid);if(!u)return no('배치한 동료나 시설을 골라 주세요.');
  if(op==='rotate'){
    if(!isHero(u.id)||!own(DIRECTIONS,c.dir)||u.dir===c.dir)return no('다른 방향을 선택하세요.');
    const cost=b.phase==='ready'?0:1;
    if(b.dp<cost)return no('방향 전환에는 1 DP가 필요해요.');
    b.dp-=cost;u.dir=c.dir;fx(b,'place',u);return ok;
  }
  if(op==='retreat'){b.dp=Math.min(CLOCK.maxDp,b.dp+Math.floor(u.paid*CLOCK.refund));release(b,u);return ok;}
  if(op==='skill')return skill(b,u);
  if(op==='auto'&&u.stats.skill){u.auto=!!c.on;return ok;}
  return no('지원하지 않는 전투 명령이에요.');
}
