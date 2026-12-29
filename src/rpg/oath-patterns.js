// 월정서약 2판 · 고유 기술과 수문장의 대응은 미리보기와 실제 명령이 같은 계산을 쓴다.
// TEMP · 피해, 보호, 회복, 달빛 및 반격 수치.
import {randInt} from '../core/rng.js';
import {allies,pos,dist} from './board.js';
import {phaseInfo,limitHit} from './oath-phases.js';

export const yunWard=close=>close?5:2;
export const commanderShield=total=>Math.ceil(total/2);
export const oathArts={
 yeoni:{name:'꽃등 합창',text:'서로 다른 동료 한 명당 피해 +2'},
 neo:{name:'월영 간파',text:'첫 장이 약점이면 피해 +7'},
 luna:{name:'은방울 한 잔',text:'HP 비율이 가장 낮은 동료 회복 10'},
 yun:{name:'비취 성벽',text:`윤달이 표적과 3칸 이내면 전원 보호 +${yunWard(true)}, 멀면 +${yunWard(false)}`},
 luna_sis:{name:'백합 다과회',text:'전원 HP 회복 4'},
 moka:{name:'물길 급행',text:'아직 행동하지 않은 동료 이동 +2'},
 solv:{name:'쌍성 박자',text:'같은 문양이 두 장 이상이면 피해 +6'},
 bambi:{name:'은하 소절',text:'달빛 +2'},
 lune:{name:'달빛 조명',text:'원거리 피해 감소 무시, 근거리라면 피해 +3'},
 museong:{name:'정적의 현',text:'이번 턴 모든 호위병의 이동 봉쇄'},
 raven:{name:'까마귀 일식',text:'이번 턴 보스의 전장 공격 취소'},
 seohanbi:{name:'흑호 추격',text:'보스 HP가 절반 이하면 피해 +9, 아니면 +2'}
};
// 기존 전투는 당시의 전원 이동·전장 전체 봉쇄를 그대로 재생한다.
const relay=s=>s.prep?.relay===1&&s.difficulty===2&&!s.prep.practice;
// 이미 시작한 고난도 원정에는 출전 당시의 모카 이동 규칙이 남는다.
export const usesLeafStep=s=>relay(s)&&s.prep.leafStep===1;
const leafMoka={...oathArts.moka,text:'미행동 동료 이동 +1 · 잎새 발걸음과 함께라면 총 +2'};
const marchBonus=countered=>countered?2:1;
const bindRange=countered=>countered?3:1;
const relayArts={
 moka:{...oathArts.moka,text:`미행동 동료 이동 +${marchBonus(true)} · 대응 실패 시 +${marchBonus(false)}`},
 museong:{...oathArts.museong,text:`표적 주변 ${bindRange(true)}칸 내 호위병 이동 봉쇄 · 대응 실패 시 ${bindRange(false)}칸`}
};
export const oathArt=(s,id)=>id==='moka'&&usesLeafStep(s)?leafMoka:relay(s)&&relayArts[id]||oathArts[id];
const positions=['첫째','둘째','셋째'];
// 손패 전용 시드. 이동·전투 판정이나 창을 다시 여는 횟수가 손패를 바꾸지 않는다.
export function weave(s,team,cycle){
 const rng={seed:s.seed+s.operation.n*193+s.round*71};
 const kinds=[...cycle,cycle[randInt(rng,0,2)],cycle[randInt(rng,0,2)]];
 const offset=randInt(rng,0,team.length-1);
 const hand=[];
 for(const kind of kinds){
  const order=team.map((_,j)=>team[(offset+j)%team.length]);
  const fresh=order.filter(u=>!hand.some(c=>c.id===u.id&&c.kind===kind));
  const count=u=>hand.filter(c=>c.id===u.id).length;
  const [u]=(fresh.length?fresh:order).sort((a,b)=>count(a)-count(b));
  hand.splice(randInt(rng,0,hand.length),0,{id:u.id,kind});
 }
 return hand;
}
function shape(mirror){
 return {mirror,rule:mirror?'첫 장과 끝 장을 같은 문양으로':'서로 다른 세 문양으로'};
}
function twin(lead){
 return {twin:lead?0:1,rule:lead?'앞 두 장만 같은 문양으로':'뒤 두 장만 같은 문양으로'};
}
export function pattern(s,team,boss,weak,cycle,signs,hand){
 const odd=s.round%2===1;
 const phase=phaseInfo(s,boss);
 if(boss.commander){
  const kind=cycle[(cycle.indexOf(weak)+1)%3];
  const cues=phase?.number===2?{
   rush:{slot:0,kind:weak,rule:'첫 장에 '+signs[weak].name,effect:'이동 봉쇄'},
   porter:{...shape(false),effect:'전원 보호 +4'},
   guard:{...twin(false),effect:'방어력 −2'},
   bat:{...shape(true),effect:'공격 취소'},
   bell:{...twin(true),effect:'달빛 +2, 공격 취소'}
  }:{
   rush:{slot:2,kind,name:'돌진',rule:'셋째 장에 '+signs[kind].name,effect:'이동 봉쇄'},
   porter:{pair:true,name:'겹짐',rule:'같은 문양 두 장 이상',effect:'전원 보호 +2'},
   guard:{mirror:true,name:'방패벽',rule:'첫 장과 끝 장을 같은 문양으로',effect:'방어력 −2'},
   bat:{mirror:false,name:'밤울림',rule:'서로 다른 세 문양으로',effect:'공격 취소'},
   bell:{slot:1,kind,name:'종소리',rule:'둘째 장에 '+signs[kind].name,effect:'달빛 +2'}
  };
  const cue=cues[boss.commander];
  return {...cue,...(phase?{name:phase.name,stage:phase.number}:{}),rank:boss.commander,effect:'성공 시 '+cue.effect+' · 마무리는 전장에서'};
 }
 if(s.field==='river'){
  if(phase?.number>1)return {...shape(phase.number===2),name:phase.name,effect:'성공 시 피해 +4 · 실패 시 피해 −10'};
  const slot=s.round%3;
  const kind=slot?cycle[(cycle.indexOf(weak)+slot)%3]:weak;
  return {slot,kind,name:'장부 봉인',rule:positions[slot]+' 장에 '+signs[kind].name,effect:'성공 시 피해 +4 · 실패 시 피해 −10'};
 }
 if(s.field==='hunt'){
  const range=u=>dist(pos(boss),pos(u));
  if(phase){
   // 쓰러진 동료와 손패에 없는 동료는 낙인 후보에서 제외한다.
   const eligible=team.filter(u=>!hand||hand.some(c=>c.id===u.id));
   const track=s.intents.find(i=>i.id===boss.id&&i.phase===2)?.mark;
   const byDistance=(a,b)=>range(a)-range(b);
   const byHp=(a,b)=>a.hp/a.maxHp-b.hp/b.maxHp||byDistance(a,b);
   const [mark]=eligible.sort(phase.number===1?byDistance:phase.number===3?byHp:
    (a,b)=>Number(b.id===track)-Number(a.id===track)||range(b)-range(a));
   const slot=[2,0,1][phase.number-1],claw=[9,12,14][phase.number-1];
   return {slot,id:mark.id,claw,name:phase.name,rule:positions[slot]+' 장에 '+mark.name,effect:'실패 시 '+mark.name+'에게 반격 '+claw};
  }
  const [mark]=[...team].sort((a,b)=>range(a)-range(b));
  const slot=odd?2:0,claw=boss.hp*2<=boss.maxHp?14:9;
  return {slot,id:mark.id,claw,name:'흑호의 낙인',rule:positions[slot]+' 장에 '+mark.name,effect:'실패 시 '+mark.name+'에게 반격 '+claw};
 }
 return {...(phase?.number===3?twin(odd):shape(phase?phase.number===1:odd)),name:phase?.name||(odd?'보름 · 거울':'그믐 · 분광'),effect:'성공 시 달빛 +1 · 실패 시 달빛 −2, 피해 절반'};
}
export function response(pattern,cards){
 const {slot,kind,id,mirror}=pattern;
 if(pattern.pair)return new Set(cards.map(c=>c.kind)).size<3;
 if(pattern.twin!==undefined){
  const i=pattern.twin;
  return cards[i].kind===cards[i+1].kind&&cards[i].kind!==cards[i?0:2].kind;
 }
 if(kind)return cards[slot].kind===kind;
 if(id)return cards[slot].id===id;
 return mirror?cards[0].kind===cards[2].kind:new Set(cards.map(c=>c.kind)).size===3;
}
export function readArts(s,deal,cards,base){
 const {boss,pattern,locked,distant}=deal,team=allies(s);
 // 수문장은 바로 앞에 본 손과 문양 순서를 기억한다. 보호와 회복은 간파되어도 남는다.
 const echo={order:cards.map(c=>deal.hand.indexOf(c)).join(''),signs:cards.map(c=>c.kind).join('/')};
 const memory=s.oath.round===s.round-1&&!pattern.rank&&s.oath.echo;
 const predicted=!!memory&&(echo.order===memory.order||echo.signs===memory.signs);
 const countered=!predicted&&response(pattern,cards);
 const channel=cards[1],artist=channel.id;
 const art=deal.rest===artist?null:oathArt(s,artist);
 const people=new Set(cards.map(c=>c.id)).size;
 const coordinated=usesLeafStep(s)&&!!art&&countered&&people===3;
 const last=cards[2],leafStep=coordinated&&last.kind==='leaf';
 // 잎새는 전원, 홍련·달물은 마지막 장의 동료만 한 칸 더 이동한다.
 const finalStep=coordinated&&!leafStep&&s.prep.finalStep===1&&!s.units[last.id].acted?last.id:null;
 let {hit,shield,light}=base;
 const heals=[];
 const heal=(u,n)=>{
  const amount=Math.min(n,u.maxHp-u.hp);
  if(amount)heals.push({target:u.id,amount});
 };
 let reach=false,march=Number(leafStep),bind=false,silence=false;
 const boundTargets=[];
 if(art)switch(artist){
  case 'yeoni':hit+=2*people;break;
  case 'neo':if(base.broken)hit+=7;break;
  case 'luna':heal([...team].sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0],10);break;
  case 'yun':shield+=yunWard(channel.close);break;
  case 'luna_sis':team.forEach(u=>heal(u,4));break;
  case 'moka':march+=usesLeafStep(s)?1:marchBonus(!relay(s)||countered);break;
  case 'solv':if(!base.rainbow)hit+=6;break;
  case 'bambi':light+=2;break;
  case 'lune':reach=true;if(!distant)hit+=3;break;
  case 'museong':{
   bind=true;
   const radius=relay(s)?bindRange(countered):Infinity;
   for(const u of Object.values(s.units))if(u.enemy&&u.hp&&u.role!=='boss'&&u.id!==boss.id&&dist(pos(u),pos(boss))<=radius)
    boundTargets.push(u.id);
   break;
  }
  case 'raven':silence=s.intents.some(i=>i.id===boss.id);break;
  case 'seohanbi':hit+=boss.hp*2<=boss.maxHp?9:2;break;
 }
 const artHit=hit-base.hit,artLight=light-base.light;
 if(pattern.rank){
  shield=commanderShield(shield);
  if(countered&&pattern.rank==='porter')shield+=pattern.stage===2?4:2;
  if(countered&&pattern.rank==='bell')light+=2;
  if(countered&&(pattern.rank==='bat'||pattern.rank==='bell'&&pattern.stage===2))silence=true;
 }else if(s.field==='eclipse')light=Math.max(0,light+(countered?1:-2));
 const burst=light>=6;
 if(burst)hit+=10;
 if(pattern.rank)hit=Math.ceil(hit*(countered ? .6 : .35));
 else if(s.field==='river')hit=Math.max(0,hit+(countered?4:-10));
 if(distant&&!reach)hit=Math.ceil(hit/2);
 if(!pattern.rank&&s.field==='eclipse'&&!countered)hit=Math.ceil(hit/2);
 if(predicted)hit=0;
 const phase=phaseInfo(s,boss);
 const amount=Math.min(limitHit(s,boss,hit,countered),Math.max(0,boss.hp-Number(!!locked)));
 const after=boss.hp-amount;
 let recoil=null;
 if(pattern.claw&&!countered&&after){
  const target=pattern.id,v=s.units[target];
  const hp=v.hp+(heals.find(h=>h.target===target)?.amount||0);
  const absorbed=Math.min(pattern.claw,v.shield+shield);
  // 낙인은 마지막 HP를 가져가지 않는다. 이어질 적의 공격은 그대로 받는다.
  recoil={target,absorbed,amount:Math.min(hp-1,pattern.claw-absorbed)};
 }
 return {art,artist,artHit,artLight,reach,echo,predicted,countered,burst,light:light%6,shield,amount,after,heals,recoil,march,leafStep,...(finalStep?{finalStep}:{}),bind,boundTargets,silence,
  ...(phase&&!boss.commander?{answeredPhase:phase.number}:{})};
}
export function performArts(s,chain,events){
 const {artist:id,heals,bind,march,silence,recoil}=chain;
 const boss=s.units[chain.target];
 if(chain.countered&&boss.commander==='rush')boss.bound=s.round;
 if(chain.countered&&boss.commander==='guard')boss.def=Math.max(0,boss.def-2);
 for(const {target,amount} of heals){
  const u=s.units[target];
  u.hp+=amount;events.push({kind:'heal',id,target,p:pos(u),amount});
 }
 if(march||chain.finalStep)for(const u of allies(s))if(!u.acted){
  const bonus=march+Number(chain.finalStep===u.id);
  if(!bonus)continue;
  u.move+=bonus;u.extraMove=(u.extraMove||0)+bonus;
 }
 if(bind)for(const target of chain.boundTargets)s.units[target].bound=s.round;
 if(silence)s.intents=s.intents.filter(i=>i.id!==chain.target);
 if(recoil){
  const v=s.units[recoil.target];
  v.shield-=recoil.absorbed;v.hp-=recoil.amount;
  events.push({kind:'hit',id:s.oath.target,...recoil,p:pos(v),counter:true,splash:true});
 }
 s.oath.rest=chain.art?id:null;
 s.oath.echo=boss.commander?null:chain.echo;
 if(chain.countered&&!boss.commander){
  s.oath.broken=s.round;
  if(chain.answeredPhase)s.oath.brokenPhase=chain.answeredPhase;
 }
}
