import {defenseOpen} from '../game/interference.js';
import {PERFORMANCE_TRACKS,DIFFICULTIES} from '../data/rhythm-charts.js';
import {QUARTET_TRACK,quartetReady} from '../data/quartet.js';
import {albumTracks} from '../data/album.js';
import {honors} from '../game/encore.js';
import {foundCount} from '../game/garden-life.js';

// 외출 수첩은 기존 활동 영수증도 함께 읽는다. 새 보상 지급이나 임의 진행은 없다.
export function milestones(s){
 const earned=s.ledger.rewards;
 const quartet=quartetReady(s)||Object.keys(s.encores||{}).some(key=>key.startsWith(QUARTET_TRACK.id+'/'));
 const rows=[
  ['pantry/yeoni_moon_latte','카페','약속 세 종류 달성',Object.keys(s.guestStamps||{}).length,3],
  ['objects/flower_cart','산책','사계절 풍경',foundCount(s),12],
  ['objects/harvest_basket','간식','손님 엽서',Object.keys(s.farm?.journal?.cards||{}).length,8],
  ['objects/fire_lantern','축제','계절의 추억',Object.keys(earned).filter(k=>k.startsWith('festival:')).length,4],
  ['objects/record_player','공연','곡과 난이도별 도장',Object.entries(s.encores||{}).reduce((n,[k,a])=>n+(k.startsWith('full-')?0:a.marks.filter(Boolean).length),0),(PERFORMANCE_TRACKS.length+Number(quartet))*Object.keys(DIFFICULTIES).length*honors.length],
  ['objects/moon_lamp','사냥','체력 70% 이상으로 단계 완료',Object.keys(earned).filter(k=>k.startsWith('moonwalk:')).length,3]
 ];
 if(defenseOpen(s))rows.push(['objects/silver_bell','거점 방어','돌파 없이 승리한 레벨',new Set(Object.entries(earned).filter(([k,v])=>k.startsWith('tactics:')&&v.won&&!v.practice&&v.metrics?.leaks===0).map(([,v])=>v.level)).size,20]);
 const album=new Map();
 for(const [key,{marks}] of Object.entries(s.encores||{})){
  if(!key.startsWith('full-'))continue;
  const song=key.split('@')[0],prior=album.get(song)||[];
  album.set(song,marks.map((m,i)=>m||prior[i]));
 }
 if(quartet||album.size)rows.push(['objects/record_player','데스티노바','원곡 난이도별 도장',[...album.values()].reduce((n,a)=>n+a.filter(Boolean).length,0),albumTracks.length*Object.keys(DIFFICULTIES).length*honors.length]);
 return rows;
}
export function outingBook(s){
 const rows=milestones(s),done=rows.filter(a=>a[3]>=a[4]).length;
 return '<details class="outing-book"><summary>마을 도장 수첩　'+done+' / '+rows.length+'</summary><div>'+rows.map(([img,name,title,n,max])=>
  '<article><img alt="" src="assets/illustrated/'+img+'.webp"><div><b>'+name+'　'+(n>=max?'✓':n+' / '+max)+'</b><small>'+title+'</small><progress value="'+n+'" max="'+max+'"></progress></div></article>').join('')+'</div></details>';
}
