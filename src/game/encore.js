// TEMP · 공연 판정 원본을 그대로 읽는다. 최고 점수와 별도로 곡·난이도별 도장을 누적한다.
export const honors=['12 콤보','정확도 85%','실수 없이'];
export const achievements=r=>[r.maxCombo>=12,r.accuracy>=85,r.counts.Miss===0];
export function encoreRecord(s,key,result){
 const record=s.encores??={};
 const old=record[key]||{marks:[],combo:0};
 const marks=achievements(result);
 record[key]={marks:marks.map((yes,i)=>yes||!!old.marks[i]),combo:Math.max(result.maxCombo,old.combo)};
 return {marks,newMarks:marks.map((yes,i)=>yes&&!old.marks[i]),bestCombo:record[key].combo};
}
// 합주 연습은 채보의 첫 음, 중간, 후렴에서 손 순서를 따온다. 두 음은 왼쪽부터 나누어 연습한다.
export function phrase(chart,n){
 const start=Math.floor(chart.notes.length*[0,.43,.76][n]);
 return chart.notes.slice(start,start+4+n*2).map(note=>note.lane);
}
