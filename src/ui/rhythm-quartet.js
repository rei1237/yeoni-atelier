import {QUARTET_TRACK as song} from '../data/quartet.js';
import {DIFFICULTIES} from '../data/rhythm-charts.js';
import {members} from '../render/quartet-stage.js';
import {albumTracks} from '../data/album.js';
import {esc} from './dom.js';

export function stageModes(quartet){
 return '<nav class="rh-modes" aria-label="공연 선택">'+
  '<button type="button" data-rhythm="classic" aria-pressed="'+!quartet+'">달빛 무대</button>'+
  '<button type="button" data-rhythm="quartet" aria-pressed="'+quartet+'">데스티노바 4인 무대</button></nav>';
}

export function groupPoster(){
 return '<figure class="qt-cast" aria-label="데스티노바">'+song.members.map(id=>{
  const m=members[id];
  const crop=m.crop?' style="width:'+384/m.crop[2]*100+'%;margin-left:'+(-m.crop[0]/m.crop[2]*100)+'%;margin-top:'+(-m.crop[1]/m.crop[2]*100)+'%"':'';
  return '<div style="--beam:'+m.color+'"><span><img alt="" src="'+m.art+'"'+crop+'></span><figcaption>'+m.name+'</figcaption></div>';
 }).join('')+'</figure>';
}

export function quartetSelector({track=song,chart,practice,difficulty,duration,last,settings,button,ready=true}){
 const notice=practice?'네 멤버가 모두 합류하기 전에는 연습 무대예요. 수입과 도장, 최고 기록은 정식 공연에서만 남아요.':'네 멤버가 모두 모였어요. 완주하면 공연 수입과 기록이 남아요.';
 return '<section class="qt-selector"><div class="rh-cover"></div><div class="qt-program">'+
  '<button type="button" class="album-open" data-rhythm="album"><span>원곡 '+albumTracks.length+'곡 · 카페 합주 1곡</span><b>곡 고르기　›</b></button>'+
  '<div class="qt-song"><b>'+esc(track.name)+'</b><span>'+(ready?duration+' · '+chart.notes.length+'노트':'원곡 전체')+'</span></div>'+
  '<p class="qt-notice">'+notice+'</p><div class="rh-difficulties" role="group" aria-label="난이도">'+
  Object.entries(DIFFICULTIES).map(([id,label])=>'<button type="button" data-level="'+id+'" aria-pressed="'+(id===difficulty)+'">'+label+'</button>').join('')+
  '</div><p class="rh-meta">'+(practice||!ready?'':last?'최고 '+last.score.toLocaleString()+'점':'첫 도전')+'</p>'+
  '<p class="qt-keys">음표가 빛나는 선에 닿으면 아래 건반을 터치하거나 D · F · J · K를 눌러요.</p>'+
  (ready?button('start',practice?'연습 시작':'공연 시작','rh-primary'):button('prepare','원곡 채보 준비','rh-primary'))+
  '<p class="rh-message" role="status"></p>'+settings+'</div></section>';
}

export function quartetResult(r,button){
 const line=r.counts.Miss===0?'루네　마지막 음까지 반짝였어. 우리, 한 번 더 맞춰 볼까?':
  r.accuracy>=80?'밤비　맨 뒷줄까지 응원봉이 춤추는 거 봤어?':r.maxCombo>=5?
  '레이븐　방금 그 연속 박자, 다음 무대에서도 부탁해.':'솔브　내가 첫 박자를 짚어 줄게. 넷을 세고 같이 들어오자.';
 const summary=r.practice?'연습 완주':r.record?'새 최고 기록':'공연 완주';
 return '<section class="rh-result qt-result">'+groupPoster()+
  '<div class="qt-score"><div class="rh-rank">'+r.rank+'</div><h3>'+summary+'</h3></div>'+
  '<strong>'+r.score.toLocaleString()+'점</strong><p>'+DIFFICULTIES[r.difficulty]+' · 정확도 '+r.accuracy.toFixed(2)+'% · 최대 '+r.maxCombo+' 콤보</p>'+
  '<dl>'+Object.entries(r.counts).map(([judge,count])=>'<div><dt>'+judge+'</dt><dd>'+count+'</dd></div>').join('')+'</dl>'+
  '<p class="qt-quote">'+line+'</p><p>'+(r.practice?'연습 결과는 정식 공연 기록에 포함되지 않아요.':'공연 수입 +'+r.gold.toLocaleString()+'G · 최고 '+r.bestScore.toLocaleString()+'점')+'</p>'+
  '<div>'+button('again',r.practice?'다시 연습':'다시 연주','rh-primary')+button('select','다른 곡 선택')+button('exit','카페로')+'</div></section>';
}
