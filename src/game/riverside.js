import {TEMP} from '../config/balance.temp.js';
import {creditorView,interestDue} from './creditor.js';
import {longStory} from './term.js';

// 강 건너 마을에 돌려주는 수익. TEMP · 매년 봄에 공사 한 단계씩 추가, 놓친 공사는 이월한다.
const costs=[1_500_000,7_000_000,17_000_000,38_000_000];
const plans=[
 {id:'inn',name:'나루 쉼터',icon:'objects/garden_bench',unit:3,request:'막배를 기다리는 동안 쉴 곳이 필요해요.',
  effect:n=>'마감 때 동료 스트레스 '+n+' 추가 회복',
  scenes:['창가에 긴 의자를 놓았어요.','젖은 앞치마를 말릴 난로가 생겼어요.','마지막 배를 기다릴 손님방이 생겼어요.','늦게 끝난 날에도 따뜻한 저녁이 기다려요.']},
 {id:'canal',name:'들꽃 수로',icon:'farm/greenhouse',unit:1,request:'냇물을 끌어오면 이 밭도 살릴 수 있어요.',
  effect:n=>'밭마다 수확량 +'+n+'개',
  scenes:['작은 물길이 첫 밭에 닿았어요.','물레방아가 높은 밭까지 물을 올려요.','비를 모아 두는 연못이 생겼어요.','강 양쪽의 밭에 같은 물이 흘러요.']},
 {id:'beacon',name:'달맞이 등대',icon:'objects/moon_lamp',unit:24,request:'해가 지면 강가에서 길을 잃기 쉬워요.',
  effect:n=>'사냥 출발 체력 +'+n,
  scenes:['밤길에 첫 등불을 걸었어요.','안갯속에서도 나루가 보여요.','새 렌즈에 달빛이 모여요.','저편의 사냥꾼이 불빛으로 답해 왔어요.']}
];
const key=(id,level)=>'riverside:'+id+':'+level;
function rankOf(s,id){
 let rank=0;
 while(rank<costs.length&&s.ledger?.rewards?.[key(id,rank+1)])rank++;
 return rank;
}
export function riverBonus(s,id){
 if(!longStory(s))return 0;
 const plan=plans.find(p=>p.id===id);
 return plan?rankOf(s,id)*plan.unit:0;
}
function unlockedRank(s){
 if(!longStory(s))return 0;
 if(s.calendar.ended)return costs.length;
 for(let i=costs.length;i>0;i--){
  if(s.day>i*36&&s.ledger.story['m'+i*12])return i;
 }
 return 0;
}
export const riverOpen=s=>unlockedRank(s)>0;

// 결산 전 인수 빚과 이자, 미지급 급여, 대출 원금 및 재료비는 공사비에 쓸 수 없다.
export function riverBudget(s){
 const month=Math.floor((s.day-1)/3),pay=s.payroll?.months?.[month];
 const wages=(s.payroll?.arrears||0)+(pay&&!pay.closed?pay.due:0);
 const principal=creditorView(s)?.milestone?.need??s.debt;
 const interest=s.calendar.ended?0:interestDue(s,month);
 const reserve=principal+interest+wages+(s.finance?.balance||0)+TEMP.KEEP_FOR_INGREDIENTS_HINT;
 return {reserve,available:Math.max(0,s.gold-reserve)};
}
export function riverProjects(s){
 const cap=unlockedRank(s);
 if(!cap)return [];
 const {available}=riverBudget(s);
 return plans.map(p=>{
  const rank=rankOf(s,p.id),level=rank+1,cost=costs[rank]||0;
  const reason=!cost?'복원 완료':level>cap?(level+1)+'년차 봄에 계속':
   s.mode!=='prep'||s.paused?'영업 준비 중에 열려요':
   s.interior.draft||s.outdoor?.draft?'꾸미기를 먼저 마쳐 주세요':
   cost>available?(cost-available).toLocaleString('ko-KR')+'G 부족':'';
  return {id:p.id,name:p.name,icon:p.icon,rank,level,cost,max:costs.length,reason,canBuy:!reason,
   effect:rank?p.effect(p.unit*rank):'',next:cost?p.effect(p.unit*level):'',scene:rank?p.scenes[rank-1]:p.request};
 });
}
export function restoreRiver(s,cmd){
 if(!longStory(s)||!Number.isInteger(cmd.level)||cmd.level<1||cmd.level>costs.length||!plans.some(p=>p.id===cmd.id))
  return {ok:false,reason:'복원할 시설과 단계를 확인해 주세요'};
 const k=key(cmd.id,cmd.level);
 if(s.ledger.rewards[k])return {ok:true,duplicate:true};
 const plan=riverProjects(s).find(p=>p.id===cmd.id);
 if(!plan||!plan.canBuy||plan.level!==cmd.level||cmd.confirmed!==true)
  return {ok:false,reason:plan?.reason||'복원 계획과 공사비를 확인해 주세요'};
 s.gold-=plan.cost;
 s.ledger.rewards[k]={day:s.day,cost:plan.cost};
 return {ok:true,cost:plan.cost,scene:plans.find(p=>p.id===cmd.id).scenes[cmd.level-1]};
}
