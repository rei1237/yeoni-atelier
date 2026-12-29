import {dist,reach,pos,tile,units} from './board.js';
import {jobOf} from './crew.js';
import {secretCells,secretRadius} from './secret-art.js';

// TEMP · 직군마다 2레벨 단일 기술과 5레벨 범위 기술. 새 출전에서만 사용한다.
const jobs={
 neo:['달그림자','월영난무'],
 yeoni:['꽃불','연꽃 소나기'],
 yun:['철산격','지면 강타'],
 luna:['별빛 화살','달무리']
};
export const techniqueNames={},levels=[2,5];
for(const [job,names] of Object.entries(jobs))names.forEach((name,i)=>techniqueNames[job+levels[i]]=name);
export const skillsFor=u=>levels.map(level=>jobOf(u.id)+level);
export const areaSkill=k=>!!techniqueNames[k]&&k.endsWith('5');
export const skillLevel=k=>areaSkill(k)?5:2;
export const describeSkill=k=>areaSkill(k)?'상하좌우 적에게 절반 피해 · 다음 턴 기술 휴식':'공격 피해 +2 · 다음 턴 기술 휴식';
export function radius(s,u,k){
 if(k==='secret')return s.prep?.secret===1?secretRadius(u):0;
 if(techniqueNames[k])return reach(s,u);
 return ({bind:3,bridge:3,heal:2,pull:2,cut:1,break:1,pass:1,swap:1,scout:3,attack:reach(s,u),aim:reach(s,u),smash:reach(s,u)})[k]??0;
}
export function effectCells(s,k,p,u){
 if(!p)return [];
 if(k==='secret')return secretCells(s,p,u);
 return areaSkill(k)?Object.keys(s.board).filter(q=>dist(p,q)<=1):[p];
}
export function splash(s,k,target){
 if(!areaSkill(k))return [];
 const cells=effectCells(s,k,pos(target));
 return units(s).filter(v=>v.enemy&&v!==target&&cells.includes(pos(v)));
}
export function skillRange(s,u,k){
 const n=radius(s,u,k),cells={};
 for(const p of Object.keys(s.board)){
  const d=dist(pos(u),p);
  if(k==='bridge'){if(p===s.bridge&&!s.boardChanges.bridge&&d<=n)cells[p]=true;continue}
  if(k==='scout'){if(p===s.operation?.hide&&d<=n)cells[p]=true;continue}
  if((techniqueNames[k]||['attack','aim','smash','secret'].includes(k))&&d>=2&&tile(s,p)==='f')continue;
  if(k==='pull'?d===2:d<=n&&(d||k==='heal'))cells[p]=true;
 }
 return cells;
}
// 일반 적은 제자리와 실제 예고 경로의 끝에서 닿는 칸을 구분한다.
// 고정형의 파동은 해당 턴에 지정된 모양만 위험하다.
export function threatZones(s,u){
 const i=s.intents.find(a=>a.id===u.id),now={},later={};
 if(!i)return {now,later};
 if(!u.move){
  // 수문장의 파동은 아직 비어 있는 위험 칸까지 표시한다.
  for(const p of i.phase?i.cells:i.hits.map(h=>h.p))if(!(tile(s,p)==='f'&&dist(pos(u),p)>=2))now[p]=true;
  return {now,later};
 }
 const from=pos(u),end=i.route.at(-1)||from;
 for(const p of Object.keys(s.board)){
  const valid=a=>p!==a&&dist(a,p)<=reach(s,u,a)&&!(tile(s,p)==='f'&&dist(a,p)>=2);
  if(valid(from))now[p]=true;
  else if(valid(end))later[p]=true;
 }
 return {now,later};
}
