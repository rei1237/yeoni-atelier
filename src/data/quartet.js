import {DEST1NOVA_MEMBERS} from './dest1nova-profiles.js';

// 카페 외전 오리지널 합주. 네오는 카운트인을 맡고, 네 사람의 솔로 뒤에 두 번 합창한다.
const members=['solv','bambi','lune','raven'];
export const QUARTET_TRACK=Object.freeze({
 id:'dest1nova-payday',name:'장부를 넘겨',artist:'dest1nova',artistName:'데스티노바',
 bpm:120,duration:52000,palette:'rose',members:Object.freeze(members)
});
export const quartetReady=state=>members.every(id=>state.roster?.[id]&&state.roster[id].usableFrom<=state.day);
export const EIGHTH=30000/QUARTET_TRACK.bpm;
export const quartetTime=(bar,step=0)=>(8+bar*8+step)*EIGHTH;
// 각 줄에 코드, 선율, 쉬움·보통·어려움 손 순서. 여덟 칸이 한 마디다.
// 숫자는 단타, 소문자는 한 박 홀드, A~D는 왼손·오른손 동시 입력이다.
export const scoreBars=[
 ['F','5.678.5.','1...3...','1.3.2.4.','1.324.1.'],
 ['G','4.5.7.64','2...4...','2.4.1.3.','2.4.1.32'],
 ['E','3.457.3.','1...3...','a...3.1.','a.342.3.'],
 ['A','6..53.21','4...2...','4..12.3.','4.312.43'],
 ['D','2..43.2.','b...4...','b...4.3.','b.143.2.'],
 ['G','5..72.1.','3...1...','3..21.4.','c.124.1.'],
 ['C','3.2.1..2','2...4...','2.4.a...','2.4.a..3'],
 ['C','3...5.34','3...2...','c...2.4.','c...2.41'],
 ['F','5.689.8.','3...1...','3.1.4.2.','3.124.2.'],
 ['G','7..65.45','1...4...','1..34.2.','1.234.21'],
 ['E','7.89a.7.','d...1...','d...1.3.','d.21B.3.'],
 ['A','8..76.5.','2...3...','2.4.3.1.','2.413.1.'],
 ['D','2.22.432','4...1...','4.1..32.','4.12.314'],
 ['E','3..33.54','2...4...','2..14.3.','2.314.32'],
 ['F','4.644.21','1...3...','1.32c...','1.32c.12'],
 ['G','2.457.65','3...4...','3.2.4.1.','3.214.32'],
 ['F','8.659.8.','A...2...','A.3.2.4.','A.342.13'],
 ['G','7.547..5','2...4...','2.4.B...','2.41B..3'],
 ['E','7.538.7.','B...1...','B.2.1.4.','B.214.32'],
 ['A','6..58.65','4...2...','d...2.3.','d..12.34'],
 ['D','6.45a.9.','1...4...','1.3.D.1.','1.32D.41'],
 ['G','7.657..5','2...3...','2.4.c...','2.43c..1'],
 ['F','8.659.78','3...1...','3.1.C.4.','3.12C.43'],
 ['C','8...3.1.','A...1...','A...1.3.','A...1.B.']
];
const parts=[...members.map(id=>DEST1NOVA_MEMBERS.find(m=>m.id===id).name),'후렴','마지막 합창'];
const symbols={a:[0],b:[1],c:[2],d:[3],A:[0,3],B:[1,2],C:[0,2],D:[1,3]};
const charts=new Map();
export function quartetChart(difficulty){
 const column=['easy','normal','hard'].indexOf(difficulty);
 if(column<0)return null;
 if(charts.has(difficulty))return charts.get(difficulty);
 const songId=QUARTET_TRACK.id,notes=[];
 for(const [bar,row] of scoreBars.entries()){
  for(const [step,key] of [...row[column+2]].entries()){
   if(key==='.')continue;
   const at=quartetTime(bar,step),end=/[a-d]/.test(key)?at+2*EIGHTH:null;
   for(const lane of symbols[key]||[Number(key)-1])notes.push({id:notes.length,lane,at,end,bar:bar+1});
  }
 }
 const sections=parts.map((name,i)=>({name,member:members[i]||null,at:quartetTime(i*4),bar:i*4+1}));
 const chart={key:songId+'/'+difficulty,songId,difficulty,version:1,notes,sections,start:0,
  end:QUARTET_TRACK.duration-500,units:notes.length+notes.filter(n=>n.end!==null).length};
 charts.set(difficulty,chart);return chart;
}
