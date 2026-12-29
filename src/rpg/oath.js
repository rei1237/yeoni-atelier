// 월정서약은 새로 출전한 전장의 지휘관을 상대한다. 손패를 보는 동안 전장 난수와 행동은 그대로 둔다.
import {eclipseGuard} from './oath-phases.js';
import {blockade} from './operation.js';
import {cardFor,deckBonus} from './oath-deck.js';
import {weave,pattern,readArts,performArts} from './oath-patterns.js';
import {allies,coord,pos,dist} from './board.js';
import {activity} from './growth.js';
import {jobOf} from './crew.js';
import {charmEffect} from '../game/fortune-charm.js';

export const signs={
 flame:{name:'홍련',text:'타격',power:4},
 tide:{name:'달물',text:'전원 보호',power:1},
 leaf:{name:'잎새',text:'달빛 충전',power:2}
};
const strengths={yeoni:'flame',luna:'tide',neo:'leaf',yun:'flame'};
const cycles={river:['tide','leaf','flame'],hunt:['leaf','flame','tide'],eclipse:['flame','tide','leaf']};
// 공세·수비·증원 경로는 유지하고 지휘관 두 명이 각각 다른 대응을 요구한다.
const ranks={
 left:['선봉대장','rush'],right:['수송대장','porter'],hand:['방패대장','guard'],
 bat:['밤날개 대장','bat'],bell:['종탑 감찰관','bell']
};
export function openOath(s){
 if(![1,2].includes(s.prep.oath)||!s.operation)return;
 const main=s.operation.kind==='boss',court=s.prep.oath===2&&s.prep.court===1;
 if(!main&&!court)return;
 const targets=[];
 if(main){
  const boss=s.units.eclipse||s.units.bell;
  // TEMP · 권장 레벨의 부대에 맞춘 수문장 체력.
  const extra=s.prep.oath===2?{river:28,hunt:86,eclipse:105}:{river:12,hunt:24,eclipse:40};
  if(!s.prep.practice)boss.hp=boss.maxHp+=extra[s.field];
  targets.push(boss.id);
 }
 if(court){
  const n=s.operation.n;
  const rear=s.units.bell&&!main&&n%3?'bell':n%2?'bat':'hand';
  if(!main)targets.push(n%2?'left':'right');
  targets.push(rear);
  for(const id of targets.slice(Number(main))){
   const u=s.units[id],[title,rank]=ranks[id];
   u.commander=rank;u.name=title;
   u.hp=u.maxHp+=4+Math.floor(n/5);
  }
 }
 s.oath={target:targets[0],...(court?{targets}:{}),round:0,light:charmEffect(s.prep.charm)?.bright?2:0};
 if(s.prep.pairedSeal===1&&s.operation.blockade&&s.difficulty===2&&[40,43,46,49].includes(s.operation.n)&&
    targets.length===2&&targets[0]!==targets[1])s.operation.pairedSeal=true;
 // TEMP · 마지막 구출전은 봉쇄 해제가 실제 퇴로까지 바꾼다.
 if(s.prep.oathBridge===1&&s.operation.pairedSeal&&s.operation.n===49&&s.prep.front===1&&!s.prep.practice){
  const p=coord(s.width/2-5,s.height/2-1);
  if(s.board[p]==='~')s.operation.oathBridge=p;
 }
}
export function oathTargets(s){
 if(!s.oath)return [];
 return (s.oath.targets||[s.oath.target]).filter(id=>s.units[id]?.hp>0);
}
export function dealOath(s,target){
 if(!s.oath||s.phase!=='player'||s.oath.round===s.round)return null;
 const targets=oathTargets(s);
 if(target!==undefined&&!targets.includes(target))return null;
 const boss=s.units[target??targets[0]],team=allies(s);
 if(!boss||!team.length)return null;
 const cycle=cycles[s.field]||[cycles.river,cycles.hunt,cycles.eclipse][s.operation.n%3],turn=s.round-1;
 const weak=cycle[(targets.indexOf(boss.id)+turn+Number(boss.hp*2<=boss.maxHp))%3];
 const style=(Math.abs(s.seed%3)+turn+s.operation.n)%3;
 // 세 속성은 항상 한 장 이상. 동료가 쓰러지면 살아남은 동료가 그 자리를 이어받는다.
 const hand=[],v2=s.prep.oath===2;
 if(v2)for(const {id,kind} of weave(s,team,cycle)){
  const close=dist(pos(s.units[id]),pos(boss))<=3,affinity=strengths[jobOf(id)]===kind;
  hand.push({id,kind,power:signs[kind].power+Number(close)+Number(affinity),close,affinity});
 }
 else for(let i=0;i<5;i++){
  const kind=i<3?cycle[(i+style)%3]:i===3?weak:cycle[(style+turn+1)%3];
  const order=team.map((_,j)=>team[(i+turn+j)%team.length]);
  const fresh=order.filter(u=>!hand.some(c=>c.id===u.id&&c.kind===kind));
  const u=fresh.find(u=>hand.filter(c=>c.id===u.id).length<2)||fresh[0]||order[0];
  const close=dist(pos(u),pos(boss))<=3,affinity=strengths[jobOf(u.id)]===kind;
  hand.push({id:u.id,kind,power:signs[kind].power+Number(close)+Number(affinity),close,affinity});
 }
 const locked=boss.commander?'전장 공격':s.field==='river'&&!s.boardChanges.gate?'수문 개방':s.field==='eclipse'&&!s.operation.unsealed?'봉인 해제':'';
 const intent=s.intents.find(i=>i.id===boss.id);
 const distant=!hand.some(c=>c.close);
 const rules=v2?{pattern:pattern(s,team,boss,weak,cycle,signs,hand),rest:team.length>1&&s.oath.round===turn?s.oath.rest:null}:{};
 return {...rules,targets,boss,hand,weak,light:s.oath.light,locked,distant,reason:intent?.reason||'공격 준비 중'};
}
export function readChain(s,picks,target){
 if(!Array.isArray(picks)||picks.length!==3||new Set(picks).size!==3||
  !picks.every(k=>Number.isInteger(k)&&k>=0&&k<5))return null;
 const deal=dealOath(s,target);
 if(!deal)return null;
 const {boss,weak,hand,locked}=deal,cards=picks.map(k=>hand[k]);
 const first=cards[0].kind,broken=first===weak;
 const count=kind=>cards.filter(c=>c.kind===kind).length;
 const types=new Set(cards.map(c=>c.kind)).size;
 const triple=types===1,rainbow=types===3;
 const light=deal.light+count('leaf')+Number(first==='leaf')+Number(rainbow)+1;
 const burst=light>=6;
 const shield=count('tide')*2+Number(first==='tide')*2;
 let hit=cards.reduce((n,c)=>n+c.power,0)+(first==='flame'?2:0)+(broken?4:0)+(triple?6:0);
 if(deal.pattern){
  const base={light,shield,hit,broken,rainbow};
  const imprint=s.prep.deck?.version===1?deckBonus(s,deal,cards,base):null;
  if(imprint){
   base.hit+=imprint.damage;base.shield+=imprint.shield;base.light+=imprint.light;
  }
  return {target:boss.id,cards,broken,triple,rainbow,...(imprint?{imprint}:{}),...readArts(s,deal,cards,base)};
 }
 if(burst)hit+=10;
 const amount=Math.min(deal.distant?Math.ceil(hit/2):hit,Math.max(0,boss.hp-Number(!!locked)));
 return {cards,broken,triple,rainbow,burst,light:light%6,shield,amount,after:boss.hp-amount};
}
export function playOath(s,picks,events,target){
 const chain=readChain(s,picks,target);
 if(!chain)return false;
 const {cards,amount,shield,light,burst}=chain;
 const u=s.units[cards[2].id],boss=s.units[chain.target||s.oath.target];
 s.oath.round=s.round;s.oath.light=light;
 const extra=chain.artist?{artist:chain.artist,art:chain.art?.name||'',countered:chain.countered,predicted:chain.predicted}:{};
 events.push({kind:'oath',id:u.id,target:boss.id,cards,amount,burst,shield,...(chain.imprint?.note?{imprint:cardFor(s.prep.deck,cards[0].kind).name}:{}),...extra});
 if(amount){
  boss.hp-=amount;
  events.push({kind:'hit',id:u.id,target:boss.id,amount,p:pos(boss),oath:true});
 }
 if(shield)for(const v of allies(s)){
  v.shield=(v.shield||0)+shield;
  events.push({kind:'shield',id:u.id,target:v.id,p:pos(v),amount:v.shield});
 }
 if(chain.artist)performArts(s,chain,events);
 if(chain.countered&&boss.id==='hand'&&eclipseGuard(s)){
  s.operation.guardBroken=true;
  events.push({kind:'incident',text:'방패대장 호위 해제 · 흑월의 결계는 별도로 풀어 주세요.',p:pos(boss)});
 }
 if(chain.countered&&blockade(s)==='closed'){
  const answers=s.operation.answers;
  const paired=s.operation.pairedSeal,repeat=paired&&answers[boss.id];
  answers[boss.id]=paired?1:(answers[boss.id]||0)+1;
  const next=paired&&s.oath.targets.find(id=>!answers[id]);
  const text=blockade(s)==='open'?'귀환로 개방 · '+s.operation.exit+' 귀환':next?
   (repeat?'이미 대응':'대응 1/2')+' · '+s.units[next].name+'에게 대응하세요.':boss.name+' 대응 1/2 · 같은 지휘관에게 한 번 더';
  events.push({kind:'incident',text,p:pos(boss)});
 }
 if(amount&&!boss.commander)activity(s,u,4,!boss.hp,events);
 return true;
}
