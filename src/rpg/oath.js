// 월정서약은 새 보스전에서만 열린다. 손패를 보는 동안 전장 난수와 행동은 그대로 둔다.
import {allies,pos,dist} from './board.js';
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
export function openOath(s){
 if(s.prep.oath!==1||s.operation?.kind!=='boss')return;
 const boss=s.units.eclipse||s.units.bell;
 // TEMP · 권장 레벨의 부대가 두 번째 연계 전에 수문장을 쓰러뜨리지 않도록 한다.
 if(!s.prep.practice)boss.hp=boss.maxHp+=({river:12,hunt:24,eclipse:40})[s.field];
 s.oath={target:boss.id,round:0,light:charmEffect(s.prep.charm)?.bright?2:0};
}
export function dealOath(s){
 if(!s.oath||s.phase!=='player'||s.oath.round===s.round)return null;
 const boss=s.units[s.oath.target],team=allies(s);
 if(!boss.hp||!team.length)return null;
 const cycle=cycles[s.field],turn=s.round-1;
 const weak=cycle[(turn+Number(boss.hp*2<=boss.maxHp))%3];
 const style=(Math.abs(s.seed%3)+turn+s.operation.n)%3;
 // 세 속성은 항상 한 장 이상. 동료가 쓰러지면 살아남은 동료가 그 자리를 이어받는다.
 const hand=[];
 for(let i=0;i<5;i++){
  const kind=i<3?cycle[(i+style)%3]:i===3?weak:cycle[(style+turn+1)%3];
  const order=team.map((_,j)=>team[(i+turn+j)%team.length]);
  const fresh=order.filter(u=>!hand.some(c=>c.id===u.id&&c.kind===kind));
  const u=fresh.find(u=>hand.filter(c=>c.id===u.id).length<2)||fresh[0]||order[0];
  const close=dist(pos(u),pos(boss))<=3,affinity=strengths[jobOf(u.id)]===kind;
  hand.push({id:u.id,kind,power:signs[kind].power+Number(close)+Number(affinity),close,affinity});
 }
 const locked=s.field==='river'&&!s.boardChanges.gate?'수문 개방':s.field==='eclipse'&&!s.operation.unsealed?'봉인 해제':'';
 const intent=s.intents.find(i=>i.id===boss.id);
 const distant=!hand.some(c=>c.close);
 return {boss,hand,weak,light:s.oath.light,locked,distant,reason:intent?.reason||'공격 준비 중'};
}
export function readChain(s,picks){
 if(!Array.isArray(picks)||picks.length!==3||new Set(picks).size!==3||
  !picks.every(k=>Number.isInteger(k)&&k>=0&&k<5))return null;
 const deal=dealOath(s);
 if(!deal)return null;
 const {boss,weak,hand,locked}=deal,cards=picks.map(k=>hand[k]);
 const first=cards[0].kind,broken=first===weak;
 const count=kind=>cards.filter(c=>c.kind===kind).length;
 const types=new Set(cards.map(c=>c.kind)).size;
 const triple=types===1,rainbow=types===3;
 const light=deal.light+count('leaf')+Number(first==='leaf')+Number(rainbow)+1;
 const burst=light>=6;
 const shield=count('tide')*2+Number(first==='tide')*2;
 const hit=cards.reduce((n,c)=>n+c.power,0)+(first==='flame'?2:0)+(broken?4:0)+(triple?6:0)+(burst?10:0);
 const amount=Math.min(deal.distant?Math.ceil(hit/2):hit,Math.max(0,boss.hp-Number(!!locked)));
 return {cards,broken,triple,rainbow,burst,light:light%6,shield,amount,after:boss.hp-amount};
}
export function playOath(s,picks,events){
 const chain=readChain(s,picks);
 if(!chain)return false;
 const {cards,amount,shield,light,burst}=chain;
 const u=s.units[cards[2].id],boss=s.units[s.oath.target];
 s.oath.round=s.round;s.oath.light=light;
 events.push({kind:'oath',id:u.id,target:boss.id,cards,amount,burst,shield});
 if(amount){
  boss.hp-=amount;
  events.push({kind:'hit',id:u.id,target:boss.id,amount,p:pos(boss),oath:true});
 }
 if(shield)for(const v of allies(s)){
  v.shield=(v.shield||0)+shield;
  events.push({kind:'shield',id:u.id,target:v.id,p:pos(v),amount:v.shield});
 }
 if(amount)activity(s,u,4,!boss.hp,events);
 return true;
}
