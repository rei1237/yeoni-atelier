import {MUSIC_CATALOG} from './music-catalog.js';
import {QUARTET_TRACK} from './quartet.js';
import {arrange} from './album-analysis.js';
import {albumGrid} from './album-grid.js';

// 짧은 기존 편곡과 원곡은 난이도별 기록을 독립적으로 남긴다.
export const albums=['1집','2집','Destiny War'];
export const albumTracks=MUSIC_CATALOG.filter(t=>t.artist==='dest1nova').map(song=>({
 ...song,id:'full-'+song.id,catalogId:song.id,members:QUARTET_TRACK.members,
 album:song.source.startsWith('DestinyWar/')?2:song.source.includes('2집/')?1:0
}));
const tracks=new Map(albumTracks.map(t=>[t.id,t]));
export const original=id=>tracks.get(id);
export const bandSong=id=>id===QUARTET_TRACK.id||tracks.has(id);
const prepared=new Map();
export const recording=id=>prepared.get(id)?.analysis;
export function prepareAlbum(id,analysis,digest){
 if(!tracks.has(id)||!Number.isFinite(analysis?.bpm)||analysis.bpm<=0||
  !Number.isFinite(analysis.duration)||!analysis.beats?.length||!/^[a-f0-9]{64}$/.test(digest))throw Error('음원의 박자를 확인할 수 없어요.');
 const charts=new Map();
 for(const difficulty of ['easy','normal','hard']){
  const notes=arrange(analysis,difficulty);
  if(!notes.length||notes.some((n,i)=>n.at<0||!Number.isFinite(n.at)||n.at<notes[i-1]?.at||
   (n.end??n.at)>analysis.duration-400||n.id!==i||!(n.lane>=0&&n.lane<4)))throw Error('이 음원에서는 연주할 음표를 찾지 못했어요.');
  charts.set(difficulty,{songId:id,key:id+'/'+difficulty,version:'1-'+digest.slice(0,16),difficulty,
   notes,beats:analysis.beats,sections:analysis.sections,start:0,end:analysis.duration-250,
   units:notes.reduce((sum,n)=>sum+(n.end===null?1:2),0)});
 }
 prepared.set(id,{analysis,charts});
}
export function albumChart(id,difficulty){
 const fixed=albumGrid[id];
 if(!prepared.has(id)&&fixed)prepareAlbum(id,fixed.analysis,fixed.sha256);
 return prepared.get(id)?.charts.get(difficulty)||null;
}
