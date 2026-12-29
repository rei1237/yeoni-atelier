// 카페 방어전에서 불러온 편성만 적용한다. 원정 v4의 이전 명령에는 이 표식이 없다.
import {guardDamage} from './oath-phases.js';
const kinds={
 signal:{name:'피리 청토끼',trait:'피리 신호',weak:'aim'},
 lurker:{name:'매복 청토끼',trait:'가벼운 위장',weak:'aim'},
 cheongtokki:{trait:'겹겹이 두른 장부',weak:'smash'},
 seohanbi_tiger:{trait:'빠른 도약',weak:'aim'},
 heukwol_fragment:{name:'흑월의 파편',trait:'단단한 달 껍질',weak:'smash'},
 runner:{name:'날쌘발 청토끼',color:'#c83c44',trait:'날쌘 발',weak:'aim'},
 porter:{name:'짐꾼 청토끼',color:'#995a16',trait:'두꺼운 짐',weak:'smash'},
 guard:{name:'방패 청토끼',color:'#23447f',trait:'단단한 방패',weak:'smash'},
 bat:{name:'그늘박쥐',trait:'빠른 비행',weak:'aim'},
 clock:{name:'시계탑 종지기',trait:'금속 외피',weak:'smash'}
};
export const tactics={aim:'조준',smash:'강타'};
export const raider=u=>kinds[u?.raid];
export const raidName=id=>kinds[id].name;
export function deployRaid(u,traits=false){
 assignKind(u,traits);
 u.name=raider(u)?.name||u.name;
}
function assignKind(u,traits){
 if(traits&&u.form==='shade_bat'){u.raid='bat';return}
 if(Object.hasOwn(kinds,u.form)){u.raid=u.form;return}
 if(u.role==='boss')return;
 if(u.id==='bell'){u.raid='clock';return}
 if(u.id==='bat'){u.raid='bat';return}
 u.raid=u.form==='shade_hand'?'guard':u.id==='right'?'porter':'runner';
 u.form='blue_rabbit';
}
export function weakness(u){
 const k=raider(u);
 return k?k.trait+' · '+tactics[k.weak]+' +2':'';
}
// 특화 공격은 필살을 포기하고 확정 피해를 택한다. 수풀 등으로 공격 자체가 불가하면 선택지도 없다.
export function attackStyle(base,target,style){
 if(!base||base.action!=='attack'||!raider(target)||!Object.hasOwn(tactics,style))return;
 const raw=base.chance.base??base.chance.amount[0];
 const hit=Math.max(1,raw+(raider(target).weak===style?2:-1));
 const amount=Math.min(base.chance.cap??Infinity,guardDamage(hit,base.chance.guarded));
 return {...base,action:style,chance:{F:0,N:100,amount:[amount,amount]}};
}
