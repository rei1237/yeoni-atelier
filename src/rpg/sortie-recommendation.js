import {availableHeroes,jobOf} from './crew.js';
import {heroName,trialFor,trialTeam} from './companion-trials.js';
import {episode} from './episodes.js';
import {fieldLevel} from './growth.js';
import {assignment} from './operation.js';

// 편성 화면에서만 쓰는 제안. 새 동료의 이름과 임무는 실제 출전 명단에서 확인한 뒤에만 표시한다.
const plans={
 cargo:['neo','yun','yeoni','기동 동료가 짐을 옮겨요. 귀환길에 옆 동료에게 넘길 수 있어요.'],
 rescue:['luna','yeoni','yun','지원 동료가 귀환 쪽에서 호위자를 당겨요.'],
 defend:['yun','yeoni','luna','전열이 입구를 막고 적의 갑옷을 깨요.'],
 river:['yeoni','neo','luna','원거리 동료가 덩굴길을 열고 열쇠를 찾아요.'],
 hunt:['neo','yun','luna','첫 단계 포효는 두 칸까지 닿아요. 예고를 보고 기동 동료가 접근할 때를 골라요.'],
 eclipse:['yeoni','luna','neo','원거리 동료가 호위병을 묶는 동안 봉인을 풀어요.']
};
function trios(members){
 const groups=[];
 for(let i=0;i<members.length;i++)for(let j=i+1;j<members.length;j++)for(let k=j+1;k<members.length;k++){
  const team=[members[i],members[j],members[k]];
  if(new Set(team.map(jobOf)).size===3)groups.push(team);
 }
 return groups;
}

export function recommendSortie(base,field,difficulty,career,profile,last=[]){
 const n=episode(field).number;
 if(difficulty!==2||n<7)return {team:trialTeam(base,field,career),reason:''};
 const members=availableHeroes(career),trial=trialFor(field);
 const guest=trial&&members.includes(trial.id)&&!career.trials?.[trial.id]?trial.id:null;
 const task=assignment(field);
 const [lead,second,third,reason]=plans[field]||plans[task];
 const level=id=>profile?.[id]?.level||1;
 // TEMP · 합동 훈련 이전의 실제 성장으로 중심을 잡는다. 후반에는 숙련자 한 명과 교대가 가능하다.
 const ready=Math.max(2,Math.min(fieldLevel(n)-2,Math.max(...members.map(level))-1));
 const experienced=team=>team.filter(id=>level(id)>=ready).length;
 let groups=trios(members);
 const prefer=test=>{
  const matched=groups.filter(test);
  if(matched.length)groups=matched;
 };
 const role=job=>team=>team.some(id=>jobOf(id)===job);
 const repeats=team=>team.filter(id=>last.includes(id)).length;
 prefer(team=>experienced(team)>0);
 if(guest)prefer(team=>team.includes(guest));
 prefer(role(lead));
 // 장비를 먼저 강화하면 첫 출전 전에도 1레벨 빈 기록이 생긴다.
 const debut=career.recruits?.findLast(id=>!profile?.[id]?.rewardIds?.length&&!last.includes(id)&&groups.some(team=>team.includes(id)));
 if(debut)prefer(team=>team.includes(debut));
 if(n>=26)prefer(team=>repeats(team)<=1);
 if(n>=36&&task==='rescue')prefer(role('yun'));
 prefer(team=>experienced(team)>=2);
 prefer(team=>team.some(id=>!last.includes(id)));
 prefer(role(second));
 prefer(role(third));
 // 직전과 다른 동료를 우선하고 같은 조건이면 첫 승리 기록이 적은 쪽을 번갈아 추천한다.
 const wins=team=>team.reduce((sum,id)=>sum+(profile?.[id]?.rewardIds?.length||0),0);
 groups.sort((a,b)=>repeats(a)-repeats(b)||wins(a)-wins(b));
 const positions=['neo','yun','yeoni','luna'];
 const team=groups[0].sort((a,b)=>positions.indexOf(jobOf(a))-positions.indexOf(jobOf(b)));
 const priority=guest&&team.includes(guest)?heroName(guest)+' 인연 임무':debut?heroName(debut)+' 첫 출전 추천':'';
 return {team,priority,reason:role(lead)(team)?reason:'세 직군을 나눠 맡아 함께 움직여요.'};
}
