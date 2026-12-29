import {episode,fieldOrder} from './episodes.js';
import {assignment,fallen,holdLine} from './operation.js';
import {chapterOf} from './road.js';

// TEMP · 작전별 수치. 승리와 최고 난이도는 기존 기록을 쓰고 별은 여러 회차에 나눠 모을 수 있다.
function mission(id,prep={holdLine:1}){
 switch(assignment(id)){
 case 'defend':{
  const count=holdLine(episode(id).number,prep)?9:7;
  return {label:'확장 전장에서 '+count+'명 이상 격파',met:s=>s.prep.front===1&&fallen(s)>=count};
 }
 case 'cargo':
  return {label:'짐을 귀환 칸에 전달',met:s=>s.operation.safe===true};
 case 'rescue':
  return {label:'전원 체력 80% 이상으로 승리',met:s=>Object.values(s.units).every(u=>u.enemy||u.hp*5>=u.maxHp*4)};
 case 'boss':{
  const limit=id==='eclipse'?7:4;
  return {label:limit+'턴 안에 승리',met:s=>s.round<=limit};
 }
 }
}

function card(id,win,objective,task){
 const difficulty=chapterOf(episode(id).number)===3?2:1;
 const goals=[
  {label:'전장 승리',done:win>0},
  {label:task.label,done:win>0&&objective===true},
  {label:difficulty===2?'고난도 승리':'어려움 이상 승리',done:win>difficulty}
 ];
 return {id,difficulty,goals,count:goals.filter(g=>g.done).length};
}

export function starResult(s){
 const won=s.result==='win',task=mission(s.field,s.prep);
 const objective=won&&s.operation?.kind===assignment(s.field)&&task.met(s);
 return card(s.field,won?s.difficulty+1:0,objective,task);
}

export function starCard(career,id){
 const row=career.stars?.[id],win=career.wins[id]||0;
 const best=win&&Number.isSafeInteger(row?.best)&&row.best>0?row.best:null;
 // 이미 딴 별에는 당시의 조건을 표시하고, 남은 도전은 최신 조건으로 안내한다.
 return {...card(id,win,row?.objective,mission(id,win&&row?.objective?row:undefined)),best};
}

// 원정 엔진의 승리 처리에서만 호출한다. 후반 방어는 아홉 명을 격파한 별에만 판본을 남긴다.
export function recordStars(career,s){
 if(s.result!=='win'||!episode(s.field)||!Number.isSafeInteger(s.round)||s.round<1)return;
 const before=starCard(career,s.field),earned=starResult(s).goals[1].done;
 const revised=career.stars?.[s.field]?.holdLine===1||
  earned&&s.operation.kind==='defend'&&holdLine(s.operation.n,s.prep);
 (career.stars??={})[s.field]={
  best:Math.min(before.best??s.round,s.round),
  objective:before.goals[1].done||earned,
  ...(revised?{holdLine:1}:{})
 };
}

export function starBook(career){
 const empty=()=>({count:0,total:0,complete:0,next:null});
 const book={...empty(),regions:[]};
 for(const id of fieldOrder){
  const region=chapterOf(episode(id).number);
  const {count,goals}=starCard(career,id);
  for(const row of [book,book.regions[region]??=empty()]){
   row.count+=count;
   row.total+=goals.length;
   if(count===goals.length)row.complete++;
   else if(count&&!row.next)row.next=id;
  }
 }
 return book;
}
