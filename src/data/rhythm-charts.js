import {MUSIC_CATALOG} from './music-catalog.js';
import {RHYTHM_GRID} from './rhythm-grid.js';
import {QUARTET_TRACK,quartetChart} from './quartet.js';
import {original,albumChart} from './album.js';

export const DIFFICULTIES = Object.freeze({easy:'쉬움',normal:'보통',hard:'어려움'});
export const CHART_VERSION = 2;
const TRACKS = {
  'dest1nova-20': {palette:'honey', measures:[['첫 선율',0],['첫 보컬',15],['랩',23],['프리코러스',31],['후렴',39]], phrases:'00112233123323314545454566776777'+'45454546677677'},
  'dest1nova-01': {palette:'rose', measures:[['도입',0],['카드의 테마',4],['첫 전개',12],['후렴',30]], phrases:'01012323232345454564236667677767'+'67676677'},
  'yeoni-01': {palette:'violet', measures:[['첫 박자',0],['주선율',6],['전개',16],['후렴',22]], phrases:'10102233232345455454454566777677'},
};
// 8분음표 여덟 칸. a~d는 해당 레인의 한 박 홀드, A/B는 바깥/안쪽 두 음.
const PHRASES = {
  easy:['1.......','....4...','1...3...','2...4...','3...1...','4...2...','1...4...','2...3...'],
  normal:['1...3...','2...4...','1.3.2.4.','2.4.1.3.','a...4.2.','d...1.3.','A...2.3.','3.1.B...'],
  hard:['1..3.2.4','2.41..3.','1.32.4.2','3.1.42.3','a..34.2.','d..21.3.','A..23.B.','B.4.12.A'],
};
const lanes = {A:[0,3],B:[1,2],a:[0],b:[1],c:[2],d:[3]};
export const PERFORMANCE_TRACKS = Object.keys(TRACKS).map(id=>{
  const item=MUSIC_CATALOG.find(song=>song.id===id && song.artist!=='neo');
  if(!item)throw Error('음악실 목록에 없는 공연 곡 '+id);
  const grid=RHYTHM_GRID[id];
  return {...item,...TRACKS[id],duration:grid.sourceDuration,bpm:grid.bpm,sha256:grid.sha256};
});
const cache = new Map();
export function chartFor(songId,difficulty){
  if(original(songId))return albumChart(songId,difficulty);
  if(songId===QUARTET_TRACK.id)return quartetChart(difficulty);
  const track=PERFORMANCE_TRACKS.find(item=>item.id===songId);
  if(!track||!Object.hasOwn(DIFFICULTIES,difficulty))return null;
  const key=songId+'/'+difficulty;
  if(cache.has(key))return cache.get(key);
  const ticks=RHYTHM_GRID[songId].ticks;
  const notes=[];
  for(let bar=0;bar<track.phrases.length;bar++){
    const pattern=PHRASES[difficulty][Number(track.phrases[bar])];
    for(let step=0;step<8;step++){
      const symbol=pattern[step];
      if(symbol==='.')continue;
      const pos=bar*8+step;
      for(const lane of lanes[symbol]||[Number(symbol)-1]){
        notes.push({id:notes.length,lane,at:ticks[pos],end:/^[a-d]$/.test(symbol)?ticks[pos+2]:null,bar:bar+1});
      }
    }
  }
  const sections=track.measures.map(([name,bar])=>({name,at:ticks[bar*8],bar:bar+1}));
  const chart={key,songId,difficulty,version:CHART_VERSION,notes,sections,start:0,end:ticks.at(-1)+400,units:notes.length+notes.filter(n=>n.end!==null).length};
  cache.set(key,chart);return chart;
}
