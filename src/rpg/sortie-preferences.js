// 선택한 난이도와 편성은 진행 기록과 분리한다. 설정을 저장할 수 없어도 출전은 가능하다.
function read(store,key){
 try{return store.getItem(key)}catch{return null}
}
function write(store,key,value){
 try{store.setItem(key,value)}catch{/* 저장 공간이 없으면 이번 준비 화면에만 반영한다. */}
}
const difficulty=value=>['0','1','2'].includes(value)?Number(value):null;
export const lastDifficulty=(store,key)=>difficulty(read(store,key+'.difficulty'))??0;
// 지도·이야기·정찰·신규 출전이 같은 난이도와 전장 크기에서 시작한다.
export const sortieDefaults=(store,key)=>({front:1,difficulty:lastDifficulty(store,key)});
export function chooseDifficulty(store,key,value){
 const selected=difficulty(value);
 if(selected!==null)write(store,key+'.difficulty',value);
 return selected;
}

// 전장 크기가 바뀌어도 같은 자리에 서도록 절대 좌표 대신 출발 칸의 순번을 남긴다.
const trio=list=>Array.isArray(list)&&list.length===3&&new Set(list).size===3;
export function formationSnapshot({team,starts},setup){
 if(!trio(team)||!trio(starts))return null;
 const slots=starts.map(p=>setup.indexOf(p));
 return slots.includes(-1)?null:{team:[...team],slots};
}
export function restoreFormation(saved,setup,members){
 const {team,slots}=saved||{};
 if(!trio(team)||!team.every(k=>members.includes(k))||!trio(slots)||
  !slots.every(i=>Number.isInteger(i)&&i>=0&&i<setup.length))return null;
 const starts=slots.map(i=>setup[i]);
 return trio(starts)&&starts.every(Boolean)?{team:[...team],starts}:null;
}
export function rememberFormation(store,key,s){
 const saved=formationSnapshot(s.prep,s.setup);
 if(saved)write(store,key+'.formation',JSON.stringify(saved));
}
export function lastFormation(store,key,setup,members){
 try{return restoreFormation(JSON.parse(read(store,key+'.formation')),setup,members)}catch{return null}
}
export const sameFormation=(a,b)=>a.team.every((id,i)=>id===b.team[i]&&a.starts[i]===b.starts[i]);
