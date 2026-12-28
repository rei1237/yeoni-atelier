import {episode,fieldOrder} from './episodes.js';
import {assignment,fallen} from './operation.js';
import {chapterOf} from './road.js';

// TEMP · 작전별 수치. 승리와 최고 난이도는 기존 기록을 쓰고 별은 여러 회차에 나눠 모을 수 있다.
function mission(id){
 switch(assignment(id)){
 case 'defend':
  return {label:'확장 전장에서 7명 이상 격파',met:s=>s.prep.front===1&&fallen(s)>=7};
 case 'cargo':
  return {label:'귀환 칸까지 직접 수송',met:s=>s.operation.safe===true};
 case 'rescue':
  return {label:'전원 체력 80% 이상으로 승리',met:s=>Object.values(s.units).every(u=>u.enemy||u.hp*5>=u.maxHp*4)};
 case 'boss':{
  const limit=id==='eclipse'?7:4;
  return {label:limit+'턴 안에 승리',met:s=>s.round<=limit};
 }
 }
}

function card(id,win,objective){
 const difficulty=chapterOf(episode(id).number)===3?2:1;
 const goals=[
  {label:'전장 승리',done:win>0},
  {label:mission(id).label,done:win>0&&objective===true},
  {label:difficulty===2?'고난도 승리':'어려움 이상 승리',done:win>difficulty}
 ];
 return {id,difficulty,goals,count:goals.filter(g=>g.done).length};
}

export function starResult(s){
 const won=s.result==='win';
 const objective=won&&s.operation?.kind===assignment(s.field)&&mission(s.field).met(s);
 return card(s.field,won?s.difficulty+1:0,objective);
}

export function starCard(career,id){
 const row=career.stars?.[id],win=career.wins[id]||0;
 const best=win&&Number.isSafeInteger(row?.best)&&row.best>0?row.best:null;
 return {...card(id,win,row?.objective),best};
}

// 원정 엔진의 승리 처리에서만 호출한다. 최단 턴과 작전 달성 여부 외에는 저장하지 않는다.
export function recordStars(career,s){
 if(s.result!=='win'||!episode(s.field)||!Number.isSafeInteger(s.round)||s.round<1)return;
 const before=starCard(career,s.field);
 (career.stars??={})[s.field]={
  best:Math.min(before.best??s.round,s.round),
  objective:before.goals[1].done||starResult(s).goals[1].done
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
